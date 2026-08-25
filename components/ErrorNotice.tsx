import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorNoticeProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

const ErrorNotice: React.FC<ErrorNoticeProps> = ({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try Again',
  className = ''
}) => (
  <div
    role="alert"
    className={`bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 ${className}`}
  >
    <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
    <div className="flex-grow min-w-0">
      <p className="text-xs font-black text-red-700 uppercase tracking-widest">{title}</p>
      <p className="text-sm text-red-600 font-medium mt-1 break-words">{message}</p>
    </div>
    {onRetry && (
      <button
        onClick={onRetry}
        className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 bg-white border border-red-200 text-red-600 hover:bg-red-100 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors"
      >
        <RefreshCw className="w-3 h-3" /> {retryLabel}
      </button>
    )}
  </div>
);

export default ErrorNotice;
