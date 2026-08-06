import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * ErrorBoundary
 * React Class Component to catch lifecycle exceptions, log errors,
 * and present a production-quality fallback interface instead of a blank screen.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-4 py-12 font-sans select-none">
          <div className="max-w-md w-full text-center space-y-6 bg-white p-8 rounded-2xl border border-gray-100 shadow-xl">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-gray-900">Something went wrong</h1>
              <p className="text-sm text-gray-500">
                We encountered an unexpected interface crash. You can reload the page or return home.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={this.handleReload}
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-xs font-semibold rounded-[3px] uppercase tracking-wider transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Page</span>
              </button>
              
              <a
                href="/"
                className="flex items-center justify-center px-5 py-2.5 border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-[3px] uppercase tracking-wider transition-colors"
              >
                Go to Homepage
              </a>
            </div>

            {import.meta.env.DEV && this.state.error && (
              <div className="mt-8 text-left bg-gray-100 p-4 rounded text-xs text-red-600 overflow-x-auto max-h-40 border border-gray-200">
                <strong>Error details:</strong>
                <pre className="mt-1 whitespace-pre-wrap">{this.state.error.toString()}</pre>
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
