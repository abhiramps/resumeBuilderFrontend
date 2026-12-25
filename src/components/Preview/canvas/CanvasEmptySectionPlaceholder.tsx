import React, { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { CanvasAddSectionPopover } from './CanvasAddSectionPopover';

export interface CanvasEmptySectionPlaceholderProps {
  label: string;
  onAdd: () => void;
}

/**
 * Shown inside an enabled section that currently has 0 items ONLY in canvas edit mode.
 * Marked with data-canvas-ui="true" so it never appears in PDF exports or read-only views.
 */
export const CanvasEmptySectionPlaceholder: React.FC<CanvasEmptySectionPlaceholderProps> = ({
  label,
  onAdd,
}) => {
  const editCtx = useCanvasEdit();
  if (!editCtx?.enabled) return null;

  return (
    <div
      data-canvas-ui="true"
      contentEditable={false}
      className="canvas-chrome-reset canvas-empty-section-box print:hidden"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onAdd();
        }}
        className="canvas-add-item-pill"
      >
        <Plus className="w-3 h-3" />
        <span>{label}</span>
      </button>
    </div>
  );
};

/**
 * Shown when all sections have been removed or hidden, letting the user add a section
 * directly on the resume canvas.
 */
export const CanvasEmptyResumeCTA: React.FC<{ fallbackColor?: string }> = ({
  fallbackColor = '#555555',
}) => {
  const editCtx = useCanvasEdit();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  if (!editCtx?.enabled) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 20px', color: fallbackColor }}>
        <p>No sections enabled. Enable sections from the sidebar to see your resume content.</p>
      </div>
    );
  }

  return (
    <div
      data-canvas-ui="true"
      contentEditable={false}
      className="canvas-chrome-reset text-center py-10 px-6 print:hidden"
    >
      <p className="text-[13px] text-ink-muted mb-3">
        Your resume has no active sections yet.
      </p>
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-accent text-white text-[13px] font-semibold hover:bg-accent-hover shadow-sm transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Add section</span>
      </button>
      <CanvasAddSectionPopover
        anchorEl={btnRef.current}
        isOpen={open}
        onClose={() => setOpen(false)}
        afterSectionId={null}
      />
    </div>
  );
};
