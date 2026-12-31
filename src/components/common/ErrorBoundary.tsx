import React from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Button } from '../UI/Button';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    /Loading chunk \d+ failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg)
  );
}

const ErrorFallbackCard: React.FC<{
  title: string;
  message: string;
  detail?: string;
  onReload: () => void;
  onGoHome: () => void;
}> = ({ title, message, detail, onReload, onGoHome }) => (
  <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
    <div className="w-full max-w-md rounded-hero bg-surface border border-border-ui shadow-sm p-6 sm:p-8 text-center">
      <div className="w-12 h-12 rounded-control bg-danger-soft text-danger flex items-center justify-center mx-auto mb-4">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h1 className="text-[20px] font-bold text-ink">{title}</h1>
      <p className="text-[14px] text-ink-muted mt-2 leading-relaxed">{message}</p>

      {import.meta.env.DEV && detail && (
        <pre className="mt-4 text-left text-[11.5px] bg-canvas border border-border-ui rounded-control p-3 overflow-x-auto text-danger max-h-36">
          {detail}
        </pre>
      )}

      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
        <Button
          type="button"
          variant="primary"
          onClick={onReload}
          leftIcon={<RefreshCw className="w-4 h-4" />}
          className="w-full sm:w-auto"
        >
          Reload page
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={onGoHome}
          leftIcon={<Home className="w-4 h-4" />}
          className="w-full sm:w-auto"
        >
          Go to Dashboard
        </Button>
      </div>
    </div>
  </div>
);

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode; resetKey?: unknown },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallback?: React.ReactNode; resetKey?: unknown }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidUpdate(prevProps: { resetKey?: unknown }): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Uncaught application error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }
      const chunkErr = isChunkLoadError(this.state.error);
      return (
        <ErrorFallbackCard
          title={chunkErr ? 'App updated' : 'Something went wrong'}
          message={
            chunkErr
              ? 'A newer version of ResumeBuildr is available. Reload the page to get the latest updates.'
              : 'An unexpected error interrupted this screen. Reloading usually fixes it.'
          }
          detail={this.state.error?.message}
          onReload={() => window.location.reload()}
          onGoHome={() => {
            window.location.href = '/dashboard';
          }}
        />
      );
    }

    return this.props.children;
  }
}

export const RouteErrorFallback: React.FC = () => {
  const error = useRouteError();
  const chunkErr = isChunkLoadError(error);

  let title = chunkErr ? 'App updated' : 'Something went wrong';
  let message = chunkErr
    ? 'A newer version of ResumeBuildr is available. Reload the page to continue.'
    : 'An unexpected error interrupted this page. Try reloading or returning to your dashboard.';
  let detail: string | undefined;

  if (isRouteErrorResponse(error)) {
    title = `${error.status} — ${error.statusText || 'Error'}`;
    message = typeof error.data === 'string' ? error.data : message;
  } else if (error instanceof Error) {
    detail = error.message;
  }

  return (
    <ErrorFallbackCard
      title={title}
      message={message}
      detail={detail}
      onReload={() => window.location.reload()}
      onGoHome={() => {
        window.location.href = '/dashboard';
      }}
    />
  );
};
