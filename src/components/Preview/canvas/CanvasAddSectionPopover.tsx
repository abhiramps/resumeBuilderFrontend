import React, { useState } from 'react';
import { Plus, Eye, Sparkles, X } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { CanvasPortalPopover } from './CanvasPortalPopover';

export interface CanvasAddSectionPopoverProps {
  anchorEl: HTMLElement | null;
  isOpen: boolean;
  onClose: () => void;
  afterSectionId: string | null;
}

/**
 * Canva/Notion-style Add Section popover triggered from any section's bottom edge
 * or empty canvas. Mirrors EditorSidebar options: restore hidden sections, add
 * missing standard sections, or create a custom section inline.
 */
export const CanvasAddSectionPopover: React.FC<CanvasAddSectionPopoverProps> = ({
  anchorEl,
  isOpen,
  onClose,
  afterSectionId,
}) => {
  const editCtx = useCanvasEdit();
  const [customTitle, setCustomTitle] = useState('');

  if (!editCtx) return null;

  const { hiddenSections, missingStandardTypes } = editCtx.getAvailableSectionsToAdd();

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customTitle.trim();
    if (!trimmed) return;
    editCtx.addSectionAfter(afterSectionId, 'custom', trimmed);
    setCustomTitle('');
    onClose();
  };

  return (
    <CanvasPortalPopover
      anchorEl={anchorEl}
      isOpen={isOpen}
      onClose={onClose}
      align="center"
      width={304}
      label="Add section"
    >
      <div className="p-3 space-y-3 max-h-[380px] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink-muted">
            Add section
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-6 h-6 rounded-[6px] flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hidden existing sections ready to restore */}
        {hiddenSections.length > 0 && (
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-ink-muted px-1">Hidden sections</p>
            {hiddenSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  editCtx.restoreHiddenSectionAfter(afterSectionId, sec.id);
                  onClose();
                }}
                className="w-full px-2.5 py-2 rounded-[8px] text-left hover:bg-accent-soft/70 transition-colors flex items-center justify-between gap-2 group"
              >
                <span className="text-[13px] font-semibold text-ink group-hover:text-accent truncate">
                  {sec.title}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-accent flex-shrink-0">
                  <Eye className="w-3 h-3" />
                  Show
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Standard sections not yet present */}
        {missingStandardTypes.length > 0 && (
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-ink-muted px-1">Standard sections</p>
            {missingStandardTypes.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => {
                  editCtx.addSectionAfter(afterSectionId, item.type);
                  onClose();
                }}
                className="w-full px-2.5 py-2 rounded-[8px] text-left hover:bg-accent-soft/70 transition-colors flex items-start gap-2 group"
              >
                <Plus className="w-3.5 h-3.5 text-accent mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-ink group-hover:text-accent leading-tight">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-ink-muted leading-snug mt-0.5">
                    {item.description}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Custom section inline creator */}
        <form
          onSubmit={handleAddCustom}
          className="pt-2 border-t border-border-ui space-y-2"
        >
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted px-0.5">
            <Sparkles className="w-3 h-3 text-accent" />
            <span>Custom section</span>
          </label>
          <div className="flex items-center gap-2 sm:gap-1.5">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Awards, Publications..."
              className="flex-1 min-w-0 min-h-[42px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 text-[16px] sm:text-[13px] bg-canvas border border-border-ui rounded-[10px] sm:rounded-[8px] text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent focus:bg-surface"
            />
            <button
              type="submit"
              disabled={!customTitle.trim()}
              className="min-h-[42px] sm:min-h-0 px-4 sm:px-3 py-2 sm:py-1.5 rounded-[10px] sm:rounded-[8px] text-[14px] sm:text-[12px] font-semibold bg-accent text-white hover:bg-accent-hover disabled:opacity-40 transition-colors flex-shrink-0"
            >
              Add
            </button>
          </div>
        </form>
      </div>
    </CanvasPortalPopover>
  );
};

export default CanvasAddSectionPopover;
