'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorCardProps {
  title: string;
  message: string;
  retry?: () => void;
  compact?: boolean;
}

export function ErrorCard({ title, message, retry, compact }: ErrorCardProps) {
  return (
    <div className={`rounded-lg border border-red-200 bg-red-50 p-4 ${compact ? 'text-sm' : ''}`}>
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
        <div className="flex-1">
          <h3 className="font-semibold text-red-800">{title}</h3>
          <p className="text-red-700 mt-1">{message}</p>
          {retry && (
            <button
              onClick={retry}
              className="mt-3 flex items-center gap-2 text-xs font-semibold text-red-700 border border-red-300 rounded-md px-3 py-1.5 hover:bg-red-100 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
