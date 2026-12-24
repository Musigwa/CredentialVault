'use client';

import { useWallet } from '@/hooks/useWallet';
import { useTheme } from '@/contexts/ThemeContext';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useCallback, useEffect, useState } from 'react';
import { EXPECTED_CHAIN_ID, NETWORK_NAME } from '@/lib/config';

export default function Home() {
  const { address, chainId, contract, loading, connected, connect, disconnect, error } = useWallet();
  const { theme } = useTheme();

  const [credentialName, setCredentialName] = useState('');
  const [credentialType, setCredentialType] = useState('certificate');
  const [credentialFile, setCredentialFile] = useState<File | null>(null);
  const [verifyId, setVerifyId] = useState('');
  const [verifyFile, setVerifyFile] = useState<File | null>(null);
  const [verifyResult, setVerifyResult] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [events, setEvents] = useState<Array<{
    id: string;
    name: string | null;
    type: string | null;
    issuer: string | null;
    kind: 'issued' | 'verified';
    timestamp: number;
  }>>([]);

  const isDark = theme === 'dark';

  const showToast = useCallback((msg: string, type: string) => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const switchNetwork = async () => {
    try {
      const ethereum = (window as unknown as {
        ethereum?: { request: (args: { method: string; params: Array<{ chainId: string }> }) => Promise<unknown> };
      }).ethereum;
      if (!ethereum) return;
      await ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x' + EXPECTED_CHAIN_ID.toString(16) }],
      });
    } catch (err: unknown) {
      const walletError = err as { code?: number };
      if (walletError.code === 4902) {
        showToast('Add Hardhat network to MetaMask first', 'error');
      }
    }
  };

  const getFileHash = async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    return '0x' + hashHex;
  };

  const shortenAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const issueCredential = async () => {
    if (!contract) {
      showToast('Connect wallet first', 'error');
      return;
    }
    if (!credentialName) {
      showToast('Enter a name', 'error');
      return;
    }
    try {
      if (chainId !== EXPECTED_CHAIN_ID) {
        await switchNetwork();
        return;
      }
      setIsSubmitting(true);
      const fileHash = credentialFile
        ? await getFileHash(credentialFile)
        : '0x' + '00'.repeat(32);
      const tx = await contract.issueCredential(credentialName, credentialType, fileHash);
      await tx.wait();
      showToast('Credential issued!', 'success');
      setCredentialName('');
      setCredentialFile(null);
      await loadEvents();
    } catch (err: unknown) {
      const transactionError = err as { code?: string; message?: string };
      if (transactionError.code === 'ACTION_REJECTED') {
        showToast('Transaction rejected', 'error');
      } else if (transactionError.code === '4001') {
        showToast('You rejected the transaction in MetaMask', 'error');
      } else if (transactionError.message?.includes('insufficient funds')) {
        showToast('Insufficient Sepolia ETH for the network fee', 'error');
      } else if (transactionError.message?.includes('nonce')) {
        showToast('Wallet nonce is out of sync. Refresh MetaMask and try again', 'error');
      } else {
        showToast('Transaction could not be completed. Please try again', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const verifyCredential = async () => {
    if (!contract) {
      showToast('Connect wallet first', 'error');
      return;
    }
    if (!verifyId) {
      showToast('Enter a credential ID', 'error');
      return;
    }
    try {
      if (chainId !== EXPECTED_CHAIN_ID) {
        await switchNetwork();
        return;
      }
      setIsSubmitting(true);
      const fileHash = verifyFile ? await getFileHash(verifyFile) : '0x' + '00'.repeat(32);
      const tx = await contract.verifyCredential(BigInt(verifyId), fileHash);
      await tx.wait();
      const verification = await contract.verifications(BigInt(verifyId));
      setVerifyResult(verification.isValid ? 'Verified!' : 'Not verified');
      showToast('Verification complete', 'success');
      await loadEvents();
    } catch (err: unknown) {
      const transactionError = err as { code?: string; message?: string };
      if (transactionError.code === 'ACTION_REJECTED') {
        showToast('Transaction rejected', 'error');
      } else if (transactionError.code === '4001') {
        showToast('You rejected the transaction in MetaMask', 'error');
      } else if (transactionError.message?.includes('insufficient funds')) {
        showToast('Insufficient Sepolia ETH for the network fee', 'error');
      } else if (transactionError.message?.includes('Credential does not exist')) {
        showToast('Credential ID not found', 'error');
      } else {
        showToast('Verification could not be completed. Please try again', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadEvents = useCallback(async () => {
    if (
      !contract ||
      typeof contract.queryFilter !== "function" ||
      typeof contract.filters !== "object"
    ) return;
    try {
      const runner = contract.runner as unknown as {
        provider?: {
          getBlockNumber: () => Promise<number>;
          getBlock: (blockNumber: number) => Promise<{ timestamp: bigint | number } | null>;
        };
      } | undefined;
      const provider = runner?.provider;
      const latestBlock = provider
        ? await provider.getBlockNumber()
        : 0;
      const fromBlock = latestBlock > 2000
        ? latestBlock - 2000
        : 0;

      const [issuedLogs, verifiedLogs] = await Promise.all([
        contract.queryFilter(contract.filters.CredentialIssued(), fromBlock, latestBlock),
        contract.queryFilter(contract.filters.CredentialVerified(), fromBlock, latestBlock),
      ]);

      const issued = await Promise.all(
        issuedLogs.map(async (log) => {
          const eventLog = log as unknown as {
            args: { id: bigint; name: string; credentialType: string; issuer: string };
          };
          const cred = await contract.credentials(eventLog.args.id);
          return {
            id: eventLog.args.id.toString(),
            name: eventLog.args.name,
            type: eventLog.args.credentialType,
            issuer: eventLog.args.issuer,
            kind: 'issued' as const,
            timestamp: Number(cred.timestamp),
          };
        })
      );

      const verified = await Promise.all(
        verifiedLogs.map(async (log) => {
          const eventLog = log as unknown as {
            args: { id: bigint; verifier: string; isValid: boolean };
            blockNumber: number;
          };
          const block = provider
            ? await provider.getBlock(eventLog.blockNumber)
            : null;
          return {
            id: eventLog.args.id.toString(),
            name: null,
            type: eventLog.args.isValid ? 'Valid' : 'Invalid',
            issuer: eventLog.args.verifier,
            kind: 'verified' as const,
            timestamp: block ? Number(block.timestamp) : 0,
          };
        })
      );

      const records = [...issued, ...verified]
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 10);
      setEvents(records);
    } catch (err) {
      console.error(err);
      showToast('Could not load event history', 'error');
    }
  }, [contract, showToast]);

  useEffect(() => {
    if (contract) {
      void loadEvents();
    }
  }, [contract, loadEvents]);

  return (
    <div className="app-shell transition-colors duration-300">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header with Theme Toggle */}
        <div className="flex justify-between items-center mb-8">
          <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-primary' : 'text-primary'}`}>
            CredentialVault
          </h1>
          <ThemeToggle />
        </div>

        {/* Toast */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl border shadow-2xl text-sm font-medium animate-slide-in ${toast.type === 'success'
              ? isDark ? 'bg-emerald-900/90 border-emerald-500 text-emerald-200' : 'bg-emerald-100 border-emerald-300 text-emerald-800'
              : toast.type === 'error'
                ? isDark ? 'bg-red-900/90 border-red-500 text-red-200' : 'bg-red-100 border-red-300 text-red-800'
                : isDark ? 'bg-primary/20 border-primary/40 text-primary-soft' : 'bg-primary-soft border-primary/20 text-primary'
              }`}
          >
            {toast.msg}
          </div>
        )}

        {error && (
          <div className="glass-panel mb-5 rounded-xl px-4 py-3 text-sm text-red-600 border-red-500/20" role="alert">
            {error}
          </div>
        )}

        {/* Loading Overlay */}
        {(loading || isSubmitting) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 border-4 border-slate-300 border-t-primary rounded-full animate-spin" />
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                {loading ? 'Connecting...' : 'Transaction pending...'}
              </span>
            </div>
          </div>
        )}

        {/* Status Bar */}
        <div className="flex flex-wrap gap-3 justify-center mb-6">
          <div className="glass-panel flex flex-col items-center p-4 min-w-[140px] rounded-2xl">
            <span className={`text-xs uppercase tracking-widest font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Wallet</span>
            <span className={`text-sm font-mono mt-1 ${connected ? 'text-emerald-500' : 'text-primary'}`}>
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div className="glass-panel flex flex-col items-center p-4 min-w-[140px] rounded-2xl">
            <span className={`text-xs uppercase tracking-widest font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Network</span>
            <span className={`text-sm font-mono mt-1 ${chainId === EXPECTED_CHAIN_ID ? 'text-emerald-500' : 'text-primary'}`}>
              {chainId === EXPECTED_CHAIN_ID ? NETWORK_NAME : chainId?.toString() || '—'}
            </span>
          </div>
          <div className="glass-panel flex flex-col items-center p-4 min-w-[140px] rounded-2xl">
            <span className={`text-xs uppercase tracking-widest font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Address</span>
            <span className="text-sm font-mono mt-1 text-primary">
              {address ? shortenAddress(address) : '—'}
            </span>
          </div>
        </div>

        {/* Connect Button */}
        <div className="text-center mb-8">
          <button
            onClick={connected ? disconnect : connect}
            disabled={loading}
            className="primary-button px-6 py-3 font-medium"
          >
            {connected ? 'Disconnect' : 'Connect Wallet'}
          </button>
        </div>

        {/* Issue Credential */}
        <div className="glass-panel rounded-[22px] p-5 sm:p-6 mb-5">
          <h2 className="text-lg font-semibold mb-5 text-primary">Issue New Credential</h2>
          <div className="space-y-3">
            <div>
              <label className={`block text-sm mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Name</label>
              <input
                type="text"
                value={credentialName}
                onChange={(e) => setCredentialName(e.target.value)}
                placeholder="Enter name"
                className="paper-input w-full px-4 py-3"
              />
            </div>
            <div>
              <label className={`block text-sm mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Type</label>
              <select
                value={credentialType}
                onChange={(e) => setCredentialType(e.target.value)}
                className="paper-input w-full px-4 py-3 appearance-none cursor-pointer"
              >
                <option value="certificate">Certificate</option>
                <option value="id">ID Card</option>
                <option value="training">Training</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={`block text-sm mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Upload File (optional)</label>
              <input
                type="file"
                onChange={(e) => setCredentialFile(e.target.files?.[0] || null)}
                className="paper-file w-full text-sm"
              />
            </div>
            <button
              onClick={issueCredential}
              disabled={!contract || isSubmitting}
              className="primary-button w-full py-3 font-medium"
            >
              Issue Credential
            </button>
          </div>
        </div>

        {/* Verify Credential */}
        <div className="glass-panel rounded-[22px] p-5 sm:p-6 mb-5">
          <h2 className="text-lg font-semibold mb-5 text-primary">Verify Credential</h2>
          <div className="space-y-3">
            <div className="flex gap-3">
              <div className="flex-1">
                <label className={`block text-sm mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Credential ID</label>
                <input
                  type="text"
                  value={verifyId}
                  onChange={(e) => setVerifyId(e.target.value)}
                  placeholder="e.g., 1"
                  className="paper-input w-full px-4 py-3"
                />
              </div>
              <div className="flex-1">
                <label className={`block text-sm mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Upload File</label>
                <input
                  type="file"
                  onChange={(e) => setVerifyFile(e.target.files?.[0] || null)}
                  className="paper-file w-full text-sm"
                />
              </div>
            </div>
            <button
              onClick={verifyCredential}
              disabled={!contract || isSubmitting}
              className="w-full py-3 rounded-xl border border-primary/20 text-primary bg-primary-soft/70 font-medium transition-colors hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Verify
            </button>
            {verifyResult && (
              <div className="paper-input p-3">
                <span className={verifyResult === 'Verified!' ? 'text-emerald-400' : 'text-red-400'}>
                  {verifyResult}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Event History */}
        <div className="glass-panel rounded-[22px] p-5 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-primary">Event History (Last 10)</h2>
            <button
              onClick={loadEvents}
            disabled={!contract || isSubmitting}
              className="px-3 py-1.5 rounded-lg text-sm transition-colors border border-primary/20 text-primary bg-primary-soft/60 hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Refresh
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {events.length === 0 ? (
              <div className={`text-center py-8 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {contract ? 'No credentials issued yet' : 'Connect wallet to load events'}
              </div>
            ) : (
              events.map((ev, index) => (
                <div key={`${ev.kind}-${ev.id}-${ev.timestamp}-${index}`} className="paper-input rounded-xl p-4 transition-colors">
                  <div className="text-primary">
                    {ev.kind === 'issued' ? 'Issued' : 'Verified'} Credential #{ev.id}
                    {ev.name ? ` — ${ev.name}` : ''}
                  </div>
                  <div className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {ev.kind === 'issued' ? `Type: ${ev.type}` : `Result: ${ev.type}`} |{' '}
                    {ev.kind === 'issued' ? 'Issuer' : 'Verifier'}:{' '}
                    {ev.issuer ? `${ev.issuer.slice(0, 6)}...${ev.issuer.slice(-4)}` : 'Unknown'}
                  </div>
                  <div className={`text-xs mt-1 ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
                    {new Date(ev.timestamp * 1000).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
