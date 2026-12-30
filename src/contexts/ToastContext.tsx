import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { presentError } from '../utils/errorMessages';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick?: () => void;
  to?: string;
}

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
  action?: ToastAction;
  durationMs: number;
}

export interface ShowToastInput {
  variant?: ToastVariant;
  title?: string;
  message: string;
  action?: ToastAction;
  durationMs?: number;
}

export interface FromErrorOptions {
  fallbackMessage?: string;
  onRetry?: () => void;
  onUpgrade?: () => void;
  billingEnabled?: boolean;
}

interface ToastContextType {
  toasts: ToastItem[];
  dismiss: (id: string) => void;
  dismissAll: () => void;
  show: (input: ShowToastInput) => string;
  success: (message: string, title?: string) => string;
  error: (message: string, opts?: Omit<ShowToastInput, 'variant' | 'message'>) => string;
  warning: (message: string, opts?: Omit<ShowToastInput, 'variant' | 'message'>) => string;
  info: (message: string, opts?: Omit<ShowToastInput, 'variant' | 'message'>) => string;
  fromError: (err: unknown, opts?: FromErrorOptions) => string;
}

const MAX_TOASTS = 4;
const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  const show = useCallback(
    (input: ShowToastInput): string => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const variant = input.variant ?? 'info';
      const defaultDuration =
        variant === 'error' || variant === 'warning' || input.action ? 6500 : 4000;
      const durationMs = input.durationMs ?? defaultDuration;

      const item: ToastItem = {
        id,
        variant,
        title: input.title,
        message: input.message,
        action: input.action,
        durationMs,
      };

      setToasts((prev) => {
        const next = [...prev, item];
        if (next.length > MAX_TOASTS) {
          const evicted = next.shift();
          if (evicted) {
            const t = timersRef.current.get(evicted.id);
            if (t !== undefined) {
              window.clearTimeout(t);
              timersRef.current.delete(evicted.id);
            }
          }
        }
        return next;
      });

      if (durationMs > 0 && typeof window !== 'undefined') {
        const timer = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    []
  );

  const success = useCallback(
    (message: string, title?: string) => show({ variant: 'success', title, message }),
    [show]
  );

  const error = useCallback(
    (message: string, opts?: Omit<ShowToastInput, 'variant' | 'message'>) =>
      show({ variant: 'error', message, ...opts }),
    [show]
  );

  const warning = useCallback(
    (message: string, opts?: Omit<ShowToastInput, 'variant' | 'message'>) =>
      show({ variant: 'warning', message, ...opts }),
    [show]
  );

  const info = useCallback(
    (message: string, opts?: Omit<ShowToastInput, 'variant' | 'message'>) =>
      show({ variant: 'info', message, ...opts }),
    [show]
  );

  const fromError = useCallback(
    (err: unknown, opts: FromErrorOptions = {}) => {
      const presented = presentError(err, {
        billingEnabled: opts.billingEnabled,
        fallbackMessage: opts.fallbackMessage,
      });

      let action: ToastAction | undefined;
      if (presented.action?.kind === 'upgrade') {
        action = {
          label: presented.action.label,
          to: opts.onUpgrade ? undefined : presented.action.to || '/pricing',
          onClick: opts.onUpgrade,
        };
      } else if (presented.action?.kind === 'retry' && opts.onRetry) {
        action = { label: presented.action.label, onClick: opts.onRetry };
      } else if (presented.action?.to) {
        action = { label: presented.action.label, to: presented.action.to };
      }

      return show({
        variant: presented.severity,
        title: presented.title,
        message: presented.message,
        action,
        durationMs: presented.isUpgradeRequired ? 8000 : 6500,
      });
    },
    [show]
  );

  const value = useMemo<ToastContextType>(
    () => ({ toasts, dismiss, dismissAll, show, success, error, warning, info, fromError }),
    [toasts, dismiss, dismissAll, show, success, error, warning, info, fromError]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
};

export function useToast(): ToastContextType {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
