import { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary caught error]', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/dashboard';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-md w-full border border-status-lost/20 bg-status-lost/5 rounded-2xl p-8 text-center space-y-5 shadow-xl">
            <ShieldAlert size={48} className="text-status-lost mx-auto animate-bounce" />
            <div className="space-y-2">
              <h2 className="text-xl font-bold font-brand tracking-tight">Unexpected System Error</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                An unhandled client-side runtime exception occurred. The details have been logged to the console.
              </p>
              {this.state.error && (
                <pre className="p-3 bg-card border border-card-border rounded-lg text-[10px] text-status-lost/80 font-mono text-left overflow-x-auto max-h-32 leading-relaxed">
                  {this.state.error.toString()}
                </pre>
              )}
            </div>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow transition-colors cursor-pointer"
            >
              <RefreshCw size={12} /> Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
