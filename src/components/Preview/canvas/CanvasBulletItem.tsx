import React from 'react';
import { Plus, X } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { InlineEditableText } from '../InlineEditableText';

export interface CanvasBulletItemProps {
  /** Bullet text value */
  value: string;
  /** Commit edited text */
  onCommit: (val: string) => void;
  /** Insert a new bullet directly below this bullet */
  onAddBelow: () => void;
  /** Delete this bullet */
  onDelete: () => void;
  /** Auto-focus key (e.g. `exp-bullet:${exp.id}:${idx}`) */
  focusKey?: string;
  /** Placeholder when empty in edit mode */
  placeholder?: string;
  /** HTML tag to render (defaults to 'li'; pass 'div' for Additional Info lines) */
  as?: 'li' | 'div';
  /** Optional custom bullet marker node (e.g. absolute • or - span) */
  marker?: React.ReactNode;
  style?: React.CSSProperties;
  textStyle?: React.CSSProperties;
  className?: string;
}

/**
 * Bullet / line item wrapper with Canva-style hover micro-controls:
 * - `+` adds a new bullet directly below and auto-focuses it
 * - `×` deletes this bullet cleanly
 * - Pressing Enter inserts a new bullet below; Backspace on empty deletes it
 *
 * In read-only / PDF / measurement modes, renders the exact static <li> or <div>.
 */
export const CanvasBulletItem: React.FC<CanvasBulletItemProps> = ({
  value,
  onCommit,
  onAddBelow,
  onDelete,
  focusKey,
  placeholder = 'Add achievement or detail...',
  as = 'li',
  marker,
  style,
  textStyle,
  className = '',
}) => {
  const editCtx = useCanvasEdit();
  const Tag = as;

  if (!editCtx?.enabled) {
    return (
      <Tag style={style} className={className || undefined}>
        {marker}
        <span style={textStyle} data-empty-bullet={value ? undefined : 'true'}>
          {value}
        </span>
      </Tag>
    );
  }

  return (
    <Tag
      style={{ ...style, position: 'relative' }}
      className={`canvas-bullet-row ${className}`.trim()}
      onFocusCapture={() => {
        editCtx.patchSelectedTarget({
          bulletAction: { onAddBelow, onDelete },
          removeBlockAction: undefined,
        });
      }}
    >
      {marker}
      <InlineEditableText
        as="span"
        value={value}
        placeholder={placeholder}
        focusKey={focusKey}
        fieldLabel="Bullet point"
        style={textStyle}
        onCommit={onCommit}
        onEnterSplit={() => onAddBelow()}
        onBackspaceEmpty={onDelete}
      />

      {/* Right-edge floating micro-controls (+ below, × delete) */}
      <span
        data-canvas-ui="true"
        contentEditable={false}
        className="canvas-chrome-reset canvas-bullet-actions print:hidden"
      >
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            onAddBelow();
          }}
          className="canvas-bullet-btn canvas-bullet-btn-add"
          title="Add bullet below (or press Enter)"
          aria-label="Add bullet below"
        >
          <Plus className="w-2.5 h-2.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="canvas-bullet-btn canvas-bullet-btn-del"
          title="Delete bullet"
          aria-label="Delete bullet"
        >
          <X className="w-2.5 h-2.5" />
        </button>
      </span>
    </Tag>
  );
};

export default CanvasBulletItem;
