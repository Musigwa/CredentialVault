'use client';

interface LoadingOverlayProps {
    visible: boolean;
}

export function LoadingOverlay({ visible }: LoadingOverlayProps) {
    if (!visible) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 border-4 border-slate-600 border-t-blue-400 rounded-full animate-spin" />
                <span className="text-slate-400 text-sm">Processing...</span>
            </div>
        </div>
    );
}
