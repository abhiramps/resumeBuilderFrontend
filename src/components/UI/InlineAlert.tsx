import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  RefreshCw,
  X,
} from 'lucide-react';

export type InlineAlertVariant = 'error' | 'warning' | 'info' | 'success';

export interface InlineAlertAction {
  label: string;
  onClick: () => void;
  icon?: 'arrow' | 'retry';
}

export interface InlineAlertProps {
  variant?: InlineAlertVariant;
  title?: string;
  message: string;
  fieldErrors?: Record<string, string>;
  action?: InlineAlertAction;
  onRetry?: () => void;
  onDismiss?: () => void;
  className?: string;
}

const STYLES: Record<
  InlineAlertVariant,
  { container: string; text: string; icon: React.FC<{ className?: string }> }
> = {
  error: {
    container: 'bg-danger-soft border-danger/25 text-danger',
    text: 'text-danger',
    icon: AlertCircle,
  },
  warning: {
    container: 'bg-warning-soft border-warning/30 text-warning',
    text: 'text-ink',
    icon: AlertTriangle,
  },
  info: {
    container: 'bg-accent-soft border-accent/25 text-accent',
    text: 'text-ink',
    icon: Info,
  },
  success: {
    container: 'bg-success-soft border-success/25 text-success',
    text: 'text-success',
    icon: CheckCircle2,
  },
};

export const InlineAlert: React.FC<InlineAlertProps> = ({
  variant = 'error',
  title,
  message,
  fieldErrors,
  action,
  onRetry,
  onDismiss,
  className = '',
}) => {
  const { container, text, icon: Icon } = STYLES[variant];
  const isAlert = variant === 'error' || variant === 'warning';
  const fieldEntries = fieldErrors ? Object.entries(fieldErrors) : [];

  return (
    <div
      role={isAlert ? 'alert' : 'status'}
      className={`rounded-card border px-4 py-3 text-[13.5px] flex items-start gap-3 ${container} ${className}`}
    >
      <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" />

      <div className="min-w-0 flex-1">
        {title && <p className={`font-bold leading-snug ${text}`}>{title}</p>}
        <p className={`leading-relaxed break-words ${title ? 'mt-0.5' : ''} ${text}`}>{message}</p>

        {fieldEntries.length > 0 && (
          <ul className={`mt-2 space-y-1 text-[12.5px] list-disc list-inside ${text}`}>
            {fieldEntries.map(([field, msg]) => (
              <li key={field}>{msg}</li>
            ))}
          </ul>
        )}

        {(action || onRetry) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            {action && (
              <button
                type="button"
                onClick={action.onClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-accent text-white text-[12.5px] font-semibold hover:bg-accent-hover transition-colors"
              >
                {action.icon === 'retry' && <RefreshCw className="w-3.5 h-3.5" />}
                <span>{action.label}</span>
                {action.icon !== 'retry' && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            )}
            {onRetry && !action && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold underline hover:opacity-80"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try again</span>
              </button>
            )}
          </div>
        )}
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="p-1 rounded-control opacity-70 hover:opacity-100 transition-opacity flex-shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
