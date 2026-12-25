import React from 'react';
import { ArrowLeft, EyeOff } from 'lucide-react';

export interface SectionDetailShellProps {
  /** Section heading displayed in the unified header */
  title: string;
  /** 1-based position of the active section in the outline */
  stepIndex: number;
  /** Total number of sections in the outline (including Personal details) */
  totalSteps: number;
  /** Return to the Resume outline */
  onBackToOutline: () => void;
  /** Whether the section is currently hidden on the resume */
  isHidden?: boolean;
  /** Re-enable a hidden section directly from the detail view */
  onShowSection?: () => void;
  /** Optional right-aligned slot beside the section title */
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export const SectionDetailShell: React.FC<SectionDetailShellProps> = ({
  title,
  stepIndex,
  totalSteps,
  onBackToOutline,
  isHidden = false,
  onShowSection,
  headerRight,
  children,
}) => {
  return (
    <div className="space-y-4">
      {/* Compact Top Navigation Bar: Back to Outline + Step Progress */}
      <div className="flex items-center justify-between gap-2 -mt-1">
        <button
          type="button"
          onClick={onBackToOutline}
          className="inline-flex items-center gap-1.5 min-h-[32px] -ml-1.5 px-1.5 rounded-control text-[13px] font-medium text-ink-muted hover:text-accent hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowLeft className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Resume outline</span>
        </button>

        {stepIndex > 0 && totalSteps > 0 && (
          <span
            className="text-[12px] font-medium text-ink-muted tabular-nums flex-shrink-0"
            aria-label={`Section ${stepIndex} of ${totalSteps}`}
          >
            {stepIndex} of {totalSteps}
          </span>
        )}
      </div>

      {/* Unified Section Title Block */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold tracking-tight text-ink truncate">
          {title}
        </h2>
        {headerRight && <div className="flex-shrink-0">{headerRight}</div>}
      </div>

      {/* Inline Hidden-Section Notice */}
      {isHidden && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-control bg-canvas border border-border-ui">
          <div className="flex items-center gap-2 min-w-0">
            <EyeOff className="w-4 h-4 text-ink-muted flex-shrink-0" />
            <span className="text-[13px] font-medium text-ink-muted truncate">
              Hidden from resume
            </span>
          </div>
          {onShowSection && (
            <button
              type="button"
              onClick={onShowSection}
              className="text-[13px] font-semibold text-accent hover:underline flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              Show section
            </button>
          )}
        </div>
      )}

      {/* Section Body */}
      <div className="space-y-4">{children}</div>
    </div>
  );
};

export default SectionDetailShell;
