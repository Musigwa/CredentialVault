import { useState, useEffect, useCallback, useRef } from 'react';
import { ethers, BrowserProvider, Contract, JsonRpcSigner } from 'ethers';
import { CONTRACT_ADDRESS, EXPECTED_CHAIN_ID } from '@/lib/config';
import { CREDENTIAL_VAULT_ABI } from '@/lib/abi';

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

    const setupListeners = useCallback((provider: BrowserProvider) => {
        const ethereum = (window as any).ethereum;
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
                // Reconnect with new account
                initProvider(accounts[0]);
            }
        };

        const handleChainChanged = (_chainId: string) => {
            // Chain changed, we'll reconnect in the effect
            if (state.address) {
                initProvider(state.address);
            }
        };

        ethereum.on('accountsChanged', handleAccountsChanged);
        ethereum.on('chainChanged', handleChainChanged);

        // Store listeners for cleanup
        (ethereum as any)._credentialVaultListeners = {
            accountsChanged: handleAccountsChanged,
            chainChanged: handleChainChanged,
        };
    }, [state.address]);

    const initProvider = useCallback(async (account?: string) => {
        const ethereum = (window as any).ethereum;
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
                const ethereum = (window as any).ethereum;
                if (ethereum && (ethereum as any)._credentialVaultListeners) {
                    ethereum.removeListener(
                        'accountsChanged',
                        (ethereum as any)._credentialVaultListeners.accountsChanged
                    );
                    ethereum.removeListener(
                        'chainChanged',
                        (ethereum as any)._credentialVaultListeners.chainChanged
                    );
                }
            }

            const provider = new BrowserProvider(ethereum);
            const signer = await provider.getSigner();
            const network = await provider.getNetwork();
            const address = await signer.getAddress();

            if (signal.aborted) return;

            const contract = new Contract(CONTRACT_ADDRESS, CREDENTIAL_VAULT_ABI, signer);

            setupListeners(provider);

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
        } catch (err: any) {
            if (signal.aborted) return;
            updateState({
                loading: false,
                error: err.message || 'Failed to connect wallet',
            });
        }
    }, [setupListeners, updateState]);

    const connect = useCallback(async () => {
        await initProvider();
    }, [initProvider]);

    const disconnect = useCallback(() => {
        // Clean up listeners
        const ethereum = (window as any).ethereum;
        if (ethereum && (ethereum as any)._credentialVaultListeners) {
            ethereum.removeListener(
                'accountsChanged',
                (ethereum as any)._credentialVaultListeners.accountsChanged
            );
            ethereum.removeListener(
                'chainChanged',
                (ethereum as any)._credentialVaultListeners.chainChanged
            );
            delete (ethereum as any)._credentialVaultListeners;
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
        const ethereum = (window as any).ethereum;
        if (!ethereum) return;

        try {
            await ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: `0x${EXPECTED_CHAIN_ID.toString(16)}` }],
            });
        } catch (err: any) {
            if (err.code === 4902) {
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
            const ethereum = (window as any).ethereum;
            if (ethereum && (ethereum as any)._credentialVaultListeners) {
                ethereum.removeListener(
                    'accountsChanged',
                    (ethereum as any)._credentialVaultListeners.accountsChanged
                );
                ethereum.removeListener(
                    'chainChanged',
                    (ethereum as any)._credentialVaultListeners.chainChanged
                );
                delete (ethereum as any)._credentialVaultListeners;
            }
        };
    }, []);

    // Reconnect on chain change
    useEffect(() => {
        if (state.connected && state.chainId !== EXPECTED_CHAIN_ID) {
            switchNetwork();
        }
    }, [state.connected, state.chainId, switchNetwork]);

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
