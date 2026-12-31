import React, { useState, useRef, useEffect } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  MoreHorizontal,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
} from 'lucide-react';

export interface SectionEntryCardProps {
  /** Optional stable ID for @dnd-kit drag-and-drop sorting (renders GripVertical handle when total > 1) */
  sortableId?: string;
  /** Icon rendered inside the 36x36 accent-soft badge */
  icon: React.ReactNode;
  /** Primary card title */
  title: string;
  /** Optional secondary line below title */
  subtitle?: React.ReactNode;
  /** Optional status badges rendered below header (e.g. validation or expiring soon) */
  badges?: React.ReactNode;
  /** Whether the entry is expanded in edit mode */
  isEditing: boolean;
  /** Position in list for disabling Move up/down at boundaries */
  index: number;
  /** Total entries in list */
  total: number;
  /** Toggle edit/collapse mode */
  onToggleEdit: () => void;
  /** Move entry up */
  onMoveUp: () => void;
  /** Move entry down */
  onMoveDown: () => void;
  /** Duplicate entry */
  onDuplicate: () => void;
  /** Request delete (e.g., open confirmation modal) */
  onDeleteRequest: () => void;
  /** Form content shown when isEditing is true */
  editContent: React.ReactNode;
  /** Compact summary shown when isEditing is false */
  summaryContent?: React.ReactNode;
  /** Optional confirmation modal or auxiliary nodes */
  modal?: React.ReactNode;
}

export const SectionEntryCard: React.FC<SectionEntryCardProps> = ({
  sortableId,
  icon,
  title,
  subtitle,
  badges,
  isEditing,
  index,
  total,
  onToggleEdit,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDeleteRequest,
  editContent,
  summaryContent,
  modal,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const sortable = useSortable({
    id: sortableId ?? `static-${index}`,
    disabled: !sortableId || total <= 1,
  });

  const sortableStyle: React.CSSProperties | undefined = sortableId
    ? {
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
        opacity: sortable.isDragging ? 0.65 : 1,
        zIndex: sortable.isDragging ? 25 : menuOpen ? 30 : 'auto',
      }
    : undefined;

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const showDragHandle = Boolean(sortableId) && total > 1;

  return (
    <div
      ref={sortableId ? sortable.setNodeRef : undefined}
      style={sortableStyle}
      className={`relative bg-surface border rounded-card p-3 sm:p-4 space-y-3 transition-colors ${
        sortable.isDragging
          ? 'border-accent ring-2 ring-accent/30 shadow-md'
          : isEditing
          ? 'border-accent-border/70'
          : 'border-border-ui'
      }`}
    >
      {/* Clickable Entry Header + Clean Controls */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-1.5 flex-1 min-w-0">
          {showDragHandle && (
            <button
              type="button"
              {...sortable.attributes}
              {...sortable.listeners}
              aria-label={`Reorder ${title}`}
              title="Drag or press Space and Arrow keys to reorder"
              className="w-8 h-10 -ml-1.5 flex items-center justify-center text-ink-muted hover:text-ink cursor-grab active:cursor-grabbing rounded-control flex-shrink-0 touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <GripVertical className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleEdit}
            aria-expanded={isEditing}
            className="flex items-start gap-2.5 flex-1 min-w-0 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-control"
          >
            <div className="hidden min-[360px]:flex w-9 h-9 bg-accent-soft text-accent rounded-control items-center justify-center flex-shrink-0 mt-0.5">
              {icon}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-[14px] font-semibold text-ink group-hover:text-accent transition-colors truncate">
                {title}
              </h4>
              {subtitle && (
                <p className="text-[12px] text-ink-muted truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={onToggleEdit}
            className={`px-2.5 min-h-[34px] text-[12px] font-semibold rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isEditing
                ? 'bg-accent-soft text-accent hover:bg-[#E2DCFF]'
                : 'text-ink-subtle hover:text-ink hover:bg-canvas'
            }`}
          >
            {isEditing ? 'Done' : 'Edit'}
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={`Options for ${title}`}
              aria-expanded={menuOpen}
              className="w-8 h-8 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1 w-40 bg-surface border border-border-ui rounded-card shadow-lg py-1.5 z-30">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onMoveUp();
                  }}
                  disabled={index === 0}
                  className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Move up</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onMoveDown();
                  }}
                  disabled={index >= total - 1}
                  className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <ArrowDown className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Move down</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDuplicate();
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2"
                >
                  <Copy className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Duplicate</span>
                </button>
                <div className="my-1 border-t border-border-ui" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteRequest();
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-danger hover:bg-danger-soft flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Optional Status Badges */}
      {badges}

      {/* Expanded Form or Collapsed Summary */}
      {isEditing ? (
        <div className="space-y-4 border-t border-border-ui pt-4">
          {editContent}
        </div>
      ) : summaryContent ? (
        <div className="space-y-2 border-t border-border-ui pt-3">
          {summaryContent}
        </div>
      ) : null}

      {modal}
    </div>
  );
};

export default SectionEntryCard;
