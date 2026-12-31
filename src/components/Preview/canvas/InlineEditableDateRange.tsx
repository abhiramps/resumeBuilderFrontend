import React, { useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { CanvasPortalPopover } from './CanvasPortalPopover';
import { DateRangePickerFields } from './DateRangePickerFields';

export interface InlineEditableDateRangeProps {
  startDate?: string;
  endDate?: string;
  current?: boolean;
  /** Show the "Currently work/study here (Present)" checkbox */
  showCurrentToggle?: boolean;
  currentLabel?: string;
  startLabel?: string;
  endLabel?: string;
  /** Formatted string to render on the resume */
  displayText: string;
  /** Optional custom formatted content when non-empty (preserves template multi-line dates) */
  displayNode?: React.ReactNode;
  /** Placeholder shown on hover in edit mode when no dates are set */
  placeholder?: string;
  /** Wrapper HTML element */
  as?: 'div' | 'span';
  /** Commit callback fired live on change */
  onCommit: (next: { startDate: string; endDate: string; current: boolean }) => void;
  style?: React.CSSProperties;
  className?: string;
}

/**
 * Directly editable Start – End Date component for the resume canvas.
 * - Read-only / PDF / measurement: renders exact static text with zero chrome.
 * - Desktop canvas edit: clicking opens an anchored Portal Date Range Popover.
 * - Mobile/Tablet canvas edit: clicking opens a responsive Bottom Sheet with 44px touch targets.
 */
export const InlineEditableDateRange: React.FC<InlineEditableDateRangeProps> = ({
  startDate = '',
  endDate = '',
  current = false,
  showCurrentToggle = false,
  currentLabel = 'Currently here (Present)',
  startLabel = 'Start date',
  endLabel = 'End date',
  displayText,
  displayNode,
  placeholder = 'Add dates',
  as = 'div',
  onCommit,
  style,
  className = '',
}) => {
  const editCtx = useCanvasEdit();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);

  const Tag = as as any;

  if (!editCtx?.enabled) {
    if (!displayText && !displayNode) return null;
    return (
      <Tag style={style} className={className || undefined}>
        {displayNode ?? displayText}
      </Tag>
    );
  }

  const hasDate = Boolean(displayText && displayText.trim());

  return (
    <>
      <Tag
        ref={triggerRef}
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={(e: React.MouseEvent) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }
        }}
        style={style}
        className={`canvas-date-trigger ${isOpen ? 'canvas-date-trigger-open' : ''} ${
          !hasDate ? 'canvas-date-empty' : ''
        } ${className}`.trim()}
        title="Click to edit dates"
      >
        <Calendar
          data-canvas-ui="true"
          className="canvas-date-icon-badge w-3 h-3 print:hidden"
        />
        {hasDate ? displayNode ?? displayText : placeholder}
      </Tag>

      <CanvasPortalPopover
        anchorEl={triggerRef.current}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        align="right"
        width={290}
        label="Edit dates"
      >
        <DateRangePickerFields
          startDate={startDate}
          endDate={endDate}
          current={current}
          showCurrentToggle={showCurrentToggle}
          currentLabel={currentLabel}
          startLabel={startLabel}
          endLabel={endLabel}
          onCommit={onCommit}
          onClose={() => setIsOpen(false)}
        />
      </CanvasPortalPopover>
    </>
  );
};

export default InlineEditableDateRange;
