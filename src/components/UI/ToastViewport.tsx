import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X, ArrowRight } from 'lucide-react';
import { useToast, type ToastItem } from '../../contexts/ToastContext';

interface ToastViewportProps {
  onNavigate?: (to: string) => void;
}

const VARIANT_STYLES: Record<
  ToastItem['variant'],
  { border: string; iconBg: string; iconColor: string; Icon: React.FC<{ className?: string }> }
> = {
  error: {
    border: 'border-danger/30',
    iconBg: 'bg-danger-soft',
    iconColor: 'text-danger',
    Icon: AlertCircle,
  },
  warning: {
    border: 'border-warning/35',
    iconBg: 'bg-warning-soft',
    iconColor: 'text-warning',
    Icon: AlertTriangle,
  },
  success: {
    border: 'border-success/30',
    iconBg: 'bg-success-soft',
    iconColor: 'text-success',
    Icon: CheckCircle2,
  },
  info: {
    border: 'border-accent/30',
    iconBg: 'bg-accent-soft',
    iconColor: 'text-accent',
    Icon: Info,
  },
};

export const ToastViewport: React.FC<ToastViewportProps> = ({ onNavigate }) => {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-4 right-4 left-4 sm:left-auto sm:w-[400px] z-[10010] flex flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((item) => {
        const { border, iconBg, iconColor, Icon } = VARIANT_STYLES[item.variant];
        const isAlert = item.variant === 'error' || item.variant === 'warning';

        const handleAction = () => {
          if (item.action?.onClick) {
            item.action.onClick();
          } else if (item.action?.to) {
            if (onNavigate) {
              onNavigate(item.action.to);
            } else {
              window.location.href = item.action.to;
            }
          }
          dismiss(item.id);
        };

        return (
          <div
            key={item.id}
            role={isAlert ? 'alert' : 'status'}
            aria-live={isAlert ? 'assertive' : 'polite'}
            className={`pointer-events-auto rounded-card bg-surface border ${border} shadow-lg px-4 py-3.5 flex items-start gap-3 transition-all`}
          >
            <div
              className={`w-8 h-8 rounded-control ${iconBg} ${iconColor} flex items-center justify-center flex-shrink-0 mt-0.5`}
            >
              <Icon className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1">
              {item.title && (
                <p className="text-[13.5px] font-bold text-ink leading-snug">{item.title}</p>
              )}
              <p className="text-[13px] text-ink-muted leading-snug mt-0.5 break-words">
                {item.message}
              </p>
              {item.action && (
                <button
                  type="button"
                  onClick={handleAction}
                  className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                >
                  <span>{item.action.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="w-8 h-8 -mr-1 -mt-1 rounded-control flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-canvas transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
