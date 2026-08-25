import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { getErrorMessage, logError } from '../services/errors';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    logError('ErrorBoundary', error);
    console.error('[ErrorBoundary] component stack', info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="min-h-screen bg-midnight-50 flex items-center justify-center p-6">
        <div className="bg-white border border-midnight-100 rounded-2xl shadow-xl max-w-lg w-full p-8 text-center">
          <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-7 h-7 text-red-500" />
          </div>
          <h1 className="text-lg font-black text-midnight-900 uppercase tracking-widest mb-3">Something Broke</h1>
          <p className="text-sm text-midnight-500 font-medium mb-6 break-words">{getErrorMessage(error)}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-midnight-900 hover:bg-midnight-800 text-white rounded-xl font-black uppercase tracking-widest text-[10px] transition-colors"
          >
            Reload App
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
