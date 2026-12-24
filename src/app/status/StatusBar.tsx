'use client';

import { shortenAddress } from '@/lib/utils';

interface StatusBarProps {
    address: string | null;
    chainId: number | null;
    connected: boolean;
    onConnect: () => void;
    onDisconnect: () => void;
}

export function StatusBar({
    address,
    chainId,
    connected,
    onConnect,
    onDisconnect,
}: StatusBarProps) {
    const isHardhat = chainId === 31337;
    const networkLabel = isHardhat ? 'Hardhat' : chainId?.toString() || '—';

    return (
        <div className="flex flex-col items-center gap-4 mb-8">
            {/* Status Pills */}
            <div className="flex flex-wrap gap-3 justify-center">
                <div className="status-pill">
                    <span className="status-label">Wallet</span>
                    <span className={`status-value ${connected ? 'connected' : ''}`}>
                        {connected ? 'Connected' : 'Disconnected'}
                    </span>
                </div>

                <div className="status-pill">
                    <span className="status-label">Network</span>
                    <span className={`status-value ${isHardhat ? 'connected' : ''}`}>
                        {networkLabel}
                    </span>
                </div>

                <div className="status-pill">
                    <span className="status-label">Address</span>
                    <span className="status-value">
                        {address ? shortenAddress(address) : '—'}
                    </span>
                </div>
            </div>

            {/* Connect / Disconnect Button */}
            <button
                onClick={connected ? onDisconnect : onConnect}
                className="btn btn-primary min-w-[200px]"
            >
                {connected ? 'Disconnect' : 'Connect Wallet'}
            </button>
        </div>
    );
}
