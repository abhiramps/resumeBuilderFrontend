import React from 'react';
import { X } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';

export interface CanvasRemovableBlockProps {
  /** Called when the user clicks the small × delete button */
  onRemove: () => void;
  /** Accessible label & tooltip, e.g. "Remove role summary" */
  removeLabel: string;
  /** Inline mode for compact inline fields like contact links or GPA spans */
  inline?: boolean;
  style?: React.CSSProperties;
  className?: string;
  children: React.ReactNode;
}

/**
 * Wraps optional sub-blocks (e.g. Role Summary, Project Description, GPA, Project URL,
 * Header title/links) so hovering reveals a clean × remove button.
 * Clearing the field unmounts the block and eliminates all its whitespace cleanly.
 *
 * In read-only / PDF / measurement modes, returns children directly with zero wrapper DOM.
 */
export const CanvasRemovableBlock: React.FC<CanvasRemovableBlockProps> = ({
  onRemove,
  removeLabel,
  inline = false,
  style,
  className = '',
  children,
}) => {
  const editCtx = useCanvasEdit();

  if (!editCtx?.enabled) {
    return <>{children}</>;
  }

  const Tag = inline ? 'span' : 'div';

  return (
    <Tag
      className={`canvas-removable-block ${
        inline ? 'canvas-removable-inline' : ''
      } ${className}`.trim()}
      style={{
        position: 'relative',
        display: inline ? 'inline' : 'block',
        ...style,
      }}
      onFocusCapture={() => {
        editCtx.patchSelectedTarget({
          removeBlockAction: { label: removeLabel, onRemove },
          bulletAction: undefined,
        });
      }}
    >
      {children}
      <button
        type="button"
        data-canvas-ui="true"
        contentEditable={false}
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        title={removeLabel}
        aria-label={removeLabel}
        className="canvas-chrome-reset canvas-removable-btn print:hidden"
      >
        <X className="w-2.5 h-2.5" />
      </button>
    </Tag>
  );
};

export default CanvasRemovableBlock;
