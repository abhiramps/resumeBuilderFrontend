import React, { useEffect, useRef } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '../UI/Button';

export interface SectionNewEntryComposerProps {
  /** Icon rendered inside the accent-soft badge */
  icon: React.ReactNode;
  /** Heading displayed in the composer header (e.g. "New position") */
  title: string;
  /** Primary submit button label (e.g. "Add position") */
  submitLabel: string;
  /** Disable submit when required fields are empty */
  submitDisabled?: boolean;
  /** Discard draft and close composer */
  onCancel: () => void;
  /** Commit draft and append below existing entries */
  onSubmit: () => void;
  children: React.ReactNode;
}

export const SectionNewEntryComposer: React.FC<SectionNewEntryComposerProps> = ({
  icon,
  title,
  submitLabel,
  submitDisabled = false,
  onCancel,
  onSubmit,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const firstInput = el.querySelector<HTMLElement>(
        'input:not([type="checkbox"]):not([disabled]), textarea:not([disabled])'
      );
      firstInput?.focus();
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div
      ref={containerRef}
      className="bg-surface border-2 border-accent/40 ring-4 ring-accent-soft/60 rounded-card p-3.5 sm:p-4 space-y-4"
    >
      {/* Composer Header */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 bg-accent-soft text-accent rounded-control flex items-center justify-center flex-shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <h4 className="text-[14px] font-bold text-ink truncate">{title}</h4>
            <p className="text-[12px] text-ink-muted truncate">
              Will be added below existing items
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label={`Cancel ${title.toLowerCase()}`}
          title="Cancel"
          className="w-8 h-8 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Form Body */}
      <div className="space-y-4 border-t border-border-ui pt-4">{children}</div>

      {/* Composer Footer */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border-ui pt-3">
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onSubmit}
          disabled={submitDisabled}
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};

export default SectionNewEntryComposer;
