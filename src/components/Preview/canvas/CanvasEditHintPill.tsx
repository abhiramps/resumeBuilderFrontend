import React from 'react';
import { PencilLine } from 'lucide-react';

export interface CanvasEditHintPillProps {
  isEditingField: boolean;
  activeFieldLabel: string | null;
}

/**
 * Live blinking-caret status indicator in the preview top bar.
 * Compact on narrow phones (360px) so multi-page controls never wrap.
 */
export const CanvasEditHintPill: React.FC<CanvasEditHintPillProps> = ({
  isEditingField,
  activeFieldLabel,
}) => {
  return (
    <div
      data-tutorial="canvas-edit-status"
      className={`${
        isEditingField ? 'inline-flex' : 'hidden min-[360px]:inline-flex'
      } items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full text-[11.5px] sm:text-[12px] font-medium whitespace-nowrap transition-all duration-200 select-none min-w-0 ${
        isEditingField
          ? 'bg-accent-soft text-accent border border-accent/30 shadow-[0_1px_4px_rgba(87,66,206,0.12)]'
          : 'bg-surface/90 text-ink-muted border border-border-ui'
      }`}
      title="Click any text or date directly on the resume page to edit. Hover any section, item, or bullet to add, reorder, or delete."
    >
      {isEditingField ? (
        <>
          <span className="canvas-live-caret canvas-live-caret-active" aria-hidden="true" />
          <span className="truncate max-w-[76px] min-[360px]:max-w-[110px] sm:max-w-[220px]">
            {activeFieldLabel ? `Editing ${activeFieldLabel}` : 'Editing'}
          </span>
          <span className="hidden sm:inline text-[11px] text-accent/70 font-normal">
            · Esc to done
          </span>
        </>
      ) : (
        <>
          <PencilLine className="hidden sm:inline-block w-3 h-3 text-accent flex-shrink-0" />
          <span className="canvas-live-caret" aria-hidden="true" />
          <span className="hidden sm:inline">Click anywhere on page to edit</span>
          <span className="sm:hidden">Tap to edit</span>
        </>
      )}
    </div>
  );
};

export default CanvasEditHintPill;
