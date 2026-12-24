'use client';

import { useEffect } from 'react';

interface ToastProps {
    message: string;
    type: 'success' | 'error' | 'info';
    onClose: () => void;
}

const TYPE_STYLES = {
    success: 'bg-emerald-900/90 border-emerald-500 text-emerald-200',
    error: 'bg-red-900/90 border-red-500 text-red-200',
    info: 'bg-blue-900/90 border-blue-500 text-blue-200',
};

export function Toast({ message, type, onClose }: ToastProps) {
    useEffect(() => {
        const timer = setTimeout(onClose, 4000);
        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl border shadow-2xl text-sm font-medium transition-all animate-slide-in ${TYPE_STYLES[type]}`}
        >
            {message}
        </div>
    );
}
