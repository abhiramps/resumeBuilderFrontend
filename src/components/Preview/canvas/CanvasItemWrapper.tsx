import React, { useRef, useState } from 'react';
import { ArrowUp, ArrowDown, Copy, Plus, Trash2 } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { CanvasPortalPopover } from './CanvasPortalPopover';

export interface OptionalFieldAction {
  key: string;
  label: string;
  onAdd: () => void;
}

export interface CanvasItemWrapperProps {
  sectionId: string;
  itemId: string;
  /** Human label for undo toast (e.g. "work experience", "education", "project") */
  itemLabel: string;
  /** CTA text shown at the bottom of the last item (e.g. "Add work experience") */
  addNextLabel: string;
  /** Optional missing fields that can be re-added right from the item toolbar (e.g. + Role summary, + Location, + Bullet) */
  optionalFields?: OptionalFieldAction[];
  /** Optional HTML tag (defaults to 'div'; use 'li' for AcademicTemplate Projects list) */
  as?: 'div' | 'li';
  style?: React.CSSProperties;
  className?: string;
  children: React.ReactNode;
}

/**
 * Wraps each repeatable entry (Work Experience, Education, Project, Certification, Additional Info).
 * - Hover reveals compact item toolbar (↑ ↓ Duplicate +Field Delete)
 * - On the TRUE last item of the section (even across multi-page breaks), reveals a centered
 *   floating "+ Add <item>" pill right below it (zero layout shift).
 * - In read-only / PDF / measurement modes, renders a plain <div className={className} style={style}>.
 */
export const CanvasItemWrapper: React.FC<CanvasItemWrapperProps> = ({
  sectionId,
  itemId,
  itemLabel,
  addNextLabel,
  optionalFields = [],
  as = 'div',
  style,
  className = 'resume-item',
  children,
}) => {
  const editCtx = useCanvasEdit();
  const [fieldsOpen, setFieldsOpen] = useState(false);
  const addFieldBtnRef = useRef<HTMLButtonElement | null>(null);
  const Tag = as as any;

  if (!editCtx?.enabled) {
    return (
      <Tag className={className || undefined} style={style}>
        {children}
      </Tag>
    );
  }

  const orderInfo = editCtx.getItemOrderInfo(sectionId, itemId);
  const isSelected =
    editCtx.selectedTarget?.sectionId === sectionId &&
    editCtx.selectedTarget?.itemId === itemId;

  const selectThisItem = () => {
    editCtx.setSelectedTarget({
      sectionId,
      itemId,
      itemLabel,
      addNextLabel,
      optionalFields,
    });
  };

  return (
    <Tag
      className={`canvas-item-frame ${
        isSelected || fieldsOpen ? 'is-canvas-selected' : ''
      } ${className}`.trim()}
      style={{ ...style, position: 'relative' }}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        selectThisItem();
      }}
      onFocusCapture={() => {
        // Top-down capture phase: always reset sub-target actions here;
        // child CanvasBulletItem / CanvasRemovableBlock / InlineEditableTagList
        // onFocusCapture handlers run immediately after if focus landed inside them.
        editCtx.setSelectedTarget({
          sectionId,
          itemId,
          itemLabel,
          addNextLabel,
          optionalFields,
        });
      }}
    >
      {/* Top-right floating Item Toolbar */}
      <div
        data-canvas-ui="true"
        contentEditable={false}
        className={`canvas-chrome-reset canvas-item-toolbar print:hidden ${
          fieldsOpen ? 'canvas-toolbar-pinned' : ''
        }`}
      >
        {optionalFields.length > 0 && (
          <>
            <button
              ref={addFieldBtnRef}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                setFieldsOpen((prev) => !prev);
              }}
              className="canvas-tb-btn canvas-tb-btn-accent"
              title="Add optional field or bullet"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
            <span className="w-px h-3 bg-border-ui" />
          </>
        )}

        {orderInfo.total > 1 && (
          <>
            <button
              type="button"
              disabled={orderInfo.isFirst}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                editCtx.moveSectionItem(sectionId, itemId, 'up');
              }}
              className="canvas-tb-icon"
              title={`Move ${itemLabel} up`}
              aria-label={`Move ${itemLabel} up`}
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={orderInfo.isLast}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                editCtx.moveSectionItem(sectionId, itemId, 'down');
              }}
              className="canvas-tb-icon"
              title={`Move ${itemLabel} down`}
              aria-label={`Move ${itemLabel} down`}
            >
              <ArrowDown className="w-3 h-3" />
            </button>
          </>
        )}

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            editCtx.duplicateSectionItem(sectionId, itemId);
          }}
          className="canvas-tb-icon"
          title={`Duplicate ${itemLabel}`}
          aria-label={`Duplicate ${itemLabel}`}
        >
          <Copy className="w-3 h-3" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            editCtx.deleteSectionItem(sectionId, itemId, itemLabel);
          }}
          className="canvas-tb-icon canvas-tb-danger"
          title={`Delete ${itemLabel}`}
          aria-label={`Delete ${itemLabel}`}
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>

      {optionalFields.length > 0 && (
        <CanvasPortalPopover
          anchorEl={addFieldBtnRef.current}
          isOpen={fieldsOpen}
          onClose={() => setFieldsOpen(false)}
          align="right"
          width={200}
          label="Add field"
        >
          <div className="p-1.5 space-y-0.5">
            {optionalFields.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setFieldsOpen(false);
                  opt.onAdd();
                }}
                className="w-full px-2.5 py-1.5 rounded-[7px] text-left text-[12.5px] font-medium text-ink hover:bg-accent-soft hover:text-accent flex items-center gap-2 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-accent" />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </CanvasPortalPopover>
      )}

      {children}

      {/* Floating "+ Add item" pill docked right beneath the TRUE last item of the section */}
      {orderInfo.isLast && (
        <div
          data-canvas-ui="true"
          contentEditable={false}
          className="canvas-chrome-reset canvas-last-item-add print:hidden"
        >
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              editCtx.addSectionItem(sectionId, itemId);
            }}
            className="canvas-add-item-pill"
            title={addNextLabel}
          >
            <Plus className="w-3 h-3" />
            <span>{addNextLabel}</span>
          </button>
        </div>
      )}
    </Tag>
  );
};

export default CanvasItemWrapper;
