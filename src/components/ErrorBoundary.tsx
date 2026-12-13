import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Something went wrong.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App error boundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-cream text-ink dark:bg-ink dark:text-cream">
          <div className="max-w-md w-full rounded-2xl border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900 p-6 text-center">
            <h2 className="text-xl font-semibold">We hit a small snag</h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
              Your card drafts stay saved on this device. Reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-agaseke-red text-white font-medium text-sm hover:bg-agaseke-red-hover transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
