import React, { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useModalA11y } from '../../utils/modalA11y';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Prevent Escape / backdrop / close-button dismissal while an action is pending */
  disableClose?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  disableClose = false,
}) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalA11y(isOpen, dialogRef, {
    onClose,
    disableEscape: disableClose,
  });

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9990] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity"
        onClick={() => {
          if (!disableClose) onClose();
        }}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-3 sm:p-4">
        <div
          ref={dialogRef}
          tabIndex={-1}
          className={`relative bg-surface border border-border-ui rounded-card shadow-xl w-full ${sizeClasses[size]} max-h-[90dvh] flex flex-col focus:outline-none`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border-ui flex-shrink-0">
            <h2 id={titleId} className="text-[17px] sm:text-[18px] font-bold text-ink min-w-0 break-words">
              {title}
            </h2>
            <button
              type="button"
              onClick={() => {
                if (!disableClose) onClose();
              }}
              disabled={disableClose}
              className="w-10 h-10 -mr-2 flex-shrink-0 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
        </div>
      </div>
    </div>,
    document.body
  );
};
