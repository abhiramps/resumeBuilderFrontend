import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';

/**
 * Floating bottom-center Undo toast inside the preview canvas viewport.
 * Makes every destructive canvas action (delete section, item, role summary, bullet)
 * instantaneously reversible with one click.
 */
export const CanvasUndoToast: React.FC = () => {
  const editCtx = useCanvasEdit();
  if (!editCtx?.enabled || !editCtx.undoNotice) return null;

  const hasMobileDock = Boolean(editCtx.selectedTarget?.sectionId);

  return (
    <div
      data-canvas-ui="true"
      role="status"
      aria-live="polite"
      className={`canvas-chrome-reset fixed lg:absolute ${
        hasMobileDock ? 'bottom-[154px]' : 'bottom-[80px]'
      } lg:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-[12px] bg-ink text-white shadow-[0_12px_32px_rgba(24,33,57,0.28)] border border-white/10 animate-fade-in print:hidden max-w-[92vw]`}
    >
      <span className="text-[13px] font-medium truncate">
        {editCtx.undoNotice.label}
      </span>
      <button
        type="button"
        onClick={editCtx.triggerCanvasUndo}
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-on-dark hover:text-white transition-colors flex-shrink-0"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Undo</span>
      </button>
      <button
        type="button"
        onClick={editCtx.dismissUndoNotice}
        aria-label="Dismiss"
        className="w-5 h-5 rounded flex items-center justify-center text-white/60 hover:text-white transition-colors flex-shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default CanvasUndoToast;
