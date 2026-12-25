import React, { useRef, useState } from 'react';
import { ArrowUp, ArrowDown, Plus, EyeOff, Trash2 } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { ResumeSection } from '../../../types/resume.types';
import { CanvasAddSectionPopover } from './CanvasAddSectionPopover';

export interface CanvasSectionWrapperProps {
  section: ResumeSection;
  /** Visible item IDs on this page fragment (for accurate multi-page last-fragment detection) */
  visibleItemIds?: string[];
  /** Custom label for "+ Add <item>" in the section toolbar (omit for non-list sections like Summary) */
  addItemLabel?: string;
  /** Optional custom handler for "+ Add <item>" (defaults to addSectionItem / addSkillCategory / insertCustomSectionLine) */
  onAddItem?: () => void;
  style?: React.CSSProperties;
  className?: string;
  children: React.ReactNode;
}

const DEFAULT_ITEM_ADD_LABELS: Partial<Record<ResumeSection['type'], string>> = {
  experience: 'Role',
  education: 'Education',
  projects: 'Project',
  skills: 'Category',
  certifications: 'Cert',
  'additional-info': 'Item',
  custom: 'Line',
};

/**
 * Wraps each <section data-section-id={...}> with Canva-style hover frame,
 * top-right floating action bar (↑ ↓ +Item Hide Delete), and bottom-edge
 * "+ Add section" divider.
 *
 * In read-only / PDF / measurement mode, renders the exact plain <section>.
 */
export const CanvasSectionWrapper: React.FC<CanvasSectionWrapperProps> = ({
  section,
  visibleItemIds,
  addItemLabel,
  onAddItem,
  style,
  className = '',
  children,
}) => {
  const editCtx = useCanvasEdit();
  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const addSectionBtnRef = useRef<HTMLButtonElement | null>(null);

  if (!editCtx?.enabled) {
    return (
      <section
        data-section-id={section.id}
        style={style}
        className={className || undefined}
      >
        {children}
      </section>
    );
  }

  const orderInfo = editCtx.getSectionOrderInfo(section.id);
  const showTopToolbar = !section.hideTitle;
  const showBottomAddSection = editCtx.isLastSectionFragment(section.id, visibleItemIds);
  const resolvedAddLabel = addItemLabel ?? DEFAULT_ITEM_ADD_LABELS[section.type];
  const isSelected = editCtx.selectedTarget?.sectionId === section.id;

  const handleQuickAddItem = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddItem) {
      onAddItem();
      return;
    }
    if (section.type === 'skills') {
      editCtx.addSkillCategory(section.id);
    } else if (section.type === 'custom') {
      const lines = ((section.content as any)?.custom?.content || '').split('\n');
      editCtx.insertCustomSectionLine(section.id, lines.length - 1);
    } else {
      editCtx.addSectionItem(section.id);
    }
  };

  return (
    <section
      data-section-id={section.id}
      style={{ ...style, position: 'relative' }}
      className={`canvas-section-frame ${
        isSelected || addSectionOpen ? 'is-canvas-selected' : ''
      } ${className}`.trim()}
      onClick={(e) => {
        e.stopPropagation();
        editCtx.setSelectedTarget({ sectionId: section.id });
      }}
      onFocusCapture={() => {
        if (editCtx.selectedTarget?.sectionId !== section.id) {
          editCtx.setSelectedTarget({ sectionId: section.id });
        }
      }}
    >
      {/* Top-right floating Section Toolbar (zero layout shift) */}
      {showTopToolbar && (
        <div
          data-canvas-ui="true"
          contentEditable={false}
          className="canvas-chrome-reset canvas-section-toolbar print:hidden"
        >
          {resolvedAddLabel && (
            <>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleQuickAddItem}
                className="canvas-tb-btn canvas-tb-btn-accent"
                title={`Add ${resolvedAddLabel.toLowerCase()}`}
              >
                <Plus className="w-3 h-3" />
                <span>{resolvedAddLabel}</span>
              </button>
              <span className="w-px h-3.5 bg-border-ui" />
            </>
          )}

          <button
            type="button"
            disabled={orderInfo.isFirst}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              editCtx.moveSection(section.id, 'up');
            }}
            className="canvas-tb-icon"
            title="Move section up"
            aria-label={`Move ${section.title} up`}
          >
            <ArrowUp className="w-3 h-3" />
          </button>

          <button
            type="button"
            disabled={orderInfo.isLast}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              editCtx.moveSection(section.id, 'down');
            }}
            className="canvas-tb-icon"
            title="Move section down"
            aria-label={`Move ${section.title} down`}
          >
            <ArrowDown className="w-3 h-3" />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              editCtx.toggleSectionVisibility(section.id);
            }}
            className="canvas-tb-icon"
            title="Hide section"
            aria-label={`Hide ${section.title}`}
          >
            <EyeOff className="w-3 h-3" />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              editCtx.deleteSection(section.id);
            }}
            className="canvas-tb-icon canvas-tb-danger"
            title={`Delete ${section.title} section`}
            aria-label={`Delete ${section.title} section`}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}

      {children}

      {/* Bottom-edge Canva/Notion "+ Add section" divider (zero layout shift) */}
      {showBottomAddSection && (
        <div
          data-canvas-ui="true"
          contentEditable={false}
          className={`canvas-chrome-reset canvas-add-section-divider print:hidden ${
            addSectionOpen ? 'canvas-toolbar-pinned' : ''
          }`}
        >
          <span className="canvas-add-section-line" />
          <button
            ref={addSectionBtnRef}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              setAddSectionOpen((prev) => !prev);
            }}
            className="canvas-add-section-pill"
            title="Add a new section below"
          >
            <Plus className="w-3 h-3" />
            <span>Add section</span>
          </button>
          <span className="canvas-add-section-line" />
        </div>
      )}

      <CanvasAddSectionPopover
        anchorEl={addSectionBtnRef.current}
        isOpen={addSectionOpen}
        onClose={() => setAddSectionOpen(false)}
        afterSectionId={section.id}
      />
    </section>
  );
};

export default CanvasSectionWrapper;
