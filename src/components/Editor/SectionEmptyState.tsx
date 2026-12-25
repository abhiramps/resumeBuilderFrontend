import React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../UI/Button';

export interface SectionEmptyStateProps {
  /** Lucide icon rendered inside the accent-soft badge */
  icon: React.ReactNode;
  /** Empty state heading */
  title: string;
  /** Concise helper description */
  description: string;
  /** Primary action button label */
  actionLabel: string;
  /** Primary action handler */
  onAction: () => void;
  /** Optional secondary action label (e.g. "Use template") */
  secondaryActionLabel?: string;
  /** Optional secondary action handler */
  onSecondaryAction?: () => void;
}

export const SectionEmptyState: React.FC<SectionEmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  return (
    <div className="rounded-card bg-canvas border border-border-ui p-6 text-center space-y-3">
      <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center mx-auto">
        {icon}
      </div>
      <div>
        <h4 className="text-[15px] font-semibold text-ink">{title}</h4>
        <p className="text-[13px] text-ink-muted mt-1">{description}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2 pt-0.5">
        {secondaryActionLabel && onSecondaryAction && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onSecondaryAction}
          >
            {secondaryActionLabel}
          </Button>
        )}
        <Button type="button" variant="primary" size="sm" onClick={onAction}>
          <Plus className="w-4 h-4 mr-1.5" />
          {actionLabel}
        </Button>
      </div>
    </div>
  );
};

export default SectionEmptyState;
