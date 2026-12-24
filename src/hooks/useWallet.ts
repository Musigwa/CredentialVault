import { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserProvider, Contract, JsonRpcSigner } from 'ethers';
import type { Eip1193Provider } from 'ethers';
import { CONTRACT_ADDRESS, EXPECTED_CHAIN_ID } from '@/lib/config';
import { CREDENTIAL_VAULT_ABI } from '@/lib/abi';

interface EthereumProvider extends Eip1193Provider {
    on: {
        (event: 'accountsChanged', listener: (accounts: string[]) => void): void;
        (event: 'chainChanged', listener: (chainId: string) => void): void;
    };
    removeListener: {
        (event: 'accountsChanged', listener: (accounts: string[]) => void): void;
        (event: 'chainChanged', listener: (chainId: string) => void): void;
    };
    _credentialVaultListeners?: {
        accountsChanged: (accounts: string[]) => void;
        chainChanged: (chainId: string) => void;
    };
}

function getEthereum(): EthereumProvider | undefined {
    return (window as unknown as { ethereum?: EthereumProvider }).ethereum;
}

export interface WalletState {
    provider: BrowserProvider | null;
    signer: JsonRpcSigner | null;
    contract: Contract | null;
    address: string | null;
    chainId: number | null;
    connected: boolean;
    loading: boolean;
    error: string | null;
}

export function useWallet() {
    const [state, setState] = useState<WalletState>({
        provider: null,
        signer: null,
        contract: null,
        address: null,
        chainId: null,
        connected: false,
        loading: false,
        error: null,
    });

    const prevStateRef = useRef<WalletState>(state);
    const abortControllerRef = useRef<AbortController | null>(null);

    const updateState = useCallback((partial: Partial<WalletState>) => {
        setState((prev) => ({ ...prev, ...partial }));
    }, []);

    const setupListeners = useCallback(() => {
        const ethereum = getEthereum();
        if (!ethereum) return;

        const handleAccountsChanged = (accounts: string[]) => {
            if (accounts.length === 0) {
                // User disconnected
                setState({
                    provider: null,
                    signer: null,
                    contract: null,
                    address: null,
                    chainId: null,
                    connected: false,
                    loading: false,
                    error: null,
                });
            } else {
                window.location.reload();
            }
        };

        const handleChainChanged = () => {
            window.location.reload();
        };

        ethereum.on('accountsChanged', handleAccountsChanged);
        ethereum.on('chainChanged', handleChainChanged);

        // Store listeners for cleanup
        ethereum._credentialVaultListeners = {
            accountsChanged: handleAccountsChanged,
            chainChanged: handleChainChanged,
        };
    }, []);

    const initProvider = useCallback(async (account?: string) => {
        const ethereum = getEthereum();
        if (!ethereum) {
            updateState({ error: 'MetaMask not found. Please install it.' });
            return;
        }

        // Cancel any pending request
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();
        const { signal } = abortControllerRef.current;

        updateState({ loading: true, error: null });

        try {
            // Check if we need to reconnect (chain changed or initial connect)
            const shouldReconnect = signal.aborted ||
                (prevStateRef.current.connected &&
                    prevStateRef.current.address !== account);

            if (shouldReconnect) {
                // Clean up old listeners
                const ethereum = getEthereum();
                if (ethereum && ethereum._credentialVaultListeners) {
                    ethereum.removeListener(
                        'accountsChanged',
                        ethereum._credentialVaultListeners.accountsChanged
                    );
                    ethereum.removeListener(
                        'chainChanged',
                        ethereum._credentialVaultListeners.chainChanged
                    );
                }
            }

            const provider = new BrowserProvider(ethereum);
            const signer = await provider.getSigner();
            const network = await provider.getNetwork();
            const address = await signer.getAddress();

            if (signal.aborted) return;

            const chainId = Number(network.chainId);
            const validContractAddress =
                /^0x[0-9a-fA-F]{40}$/.test(CONTRACT_ADDRESS);

            if (!validContractAddress) {
                updateState({
                    provider,
                    signer,
                    contract: null,
                    address,
                    chainId,
                    connected: true,
                    loading: false,
                    error: 'Contract address is not configured. Add NEXT_PUBLIC_CONTRACT_ADDRESS to .env.local.',
                });
                return;
            }

            if (chainId !== EXPECTED_CHAIN_ID) {
                updateState({
                    provider,
                    signer,
                    contract: null,
                    address,
                    chainId,
                    connected: true,
                    loading: false,
                    error: `Wrong network. Switch MetaMask to chain ID ${EXPECTED_CHAIN_ID}.`,
                });
                return;
            }

            const contract = new Contract(CONTRACT_ADDRESS, CREDENTIAL_VAULT_ABI, signer);

            setupListeners();

            updateState({
                provider,
                signer,
                contract,
                address,
                chainId: Number(network.chainId),
                connected: true,
                loading: false,
                error: null,
            });
        } catch (err: unknown) {
            if (signal.aborted) return;
            const walletError = err as { message?: string };
            updateState({
                loading: false,
                error: walletError.message || 'Failed to connect wallet',
            });
        }
    }, [setupListeners, updateState]);

    const connect = useCallback(async () => {
        await initProvider();
    }, [initProvider]);

    const disconnect = useCallback(() => {
        // Clean up listeners
        const ethereum = getEthereum();
        if (ethereum && ethereum._credentialVaultListeners) {
            ethereum.removeListener(
                'accountsChanged',
                ethereum._credentialVaultListeners.accountsChanged
            );
            ethereum.removeListener(
                'chainChanged',
                ethereum._credentialVaultListeners.chainChanged
            );
            delete ethereum._credentialVaultListeners;
        }

        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        updateState({
            provider: null,
            signer: null,
            contract: null,
            address: null,
            chainId: null,
            connected: false,
            loading: false,
            error: null,
        });
    }, [updateState]);

    const switchNetwork = useCallback(async () => {
        const ethereum = getEthereum();
        if (!ethereum) return;

        try {
            await ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: `0x${EXPECTED_CHAIN_ID.toString(16)}` }],
            });
        } catch (err: unknown) {
            const walletError = err as { code?: number };
            if (walletError.code === 4902) {
                // Chain not added to MetaMask
                updateState({
                    error: `Please add the ${process.env.NEXT_PUBLIC_NETWORK_NAME || 'Hardhat'} network to MetaMask.`,
                });
            } else {
                updateState({ error: 'Failed to switch network' });
            }
        }
    }, [updateState]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            const ethereum = getEthereum();
            if (ethereum && ethereum._credentialVaultListeners) {
                ethereum.removeListener(
                    'accountsChanged',
                    ethereum._credentialVaultListeners.accountsChanged
                );
                ethereum.removeListener(
                    'chainChanged',
                    ethereum._credentialVaultListeners.chainChanged
                );
                delete ethereum._credentialVaultListeners;
            }
        };
    }, []);

    // Update ref when state changes
    useEffect(() => {
        prevStateRef.current = state;
    }, [state]);

    return {
        ...state,
        connect,
        disconnect,
        switchNetwork,
    };
}
