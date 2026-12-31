import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Copy,
  EyeOff,
  Layers,
  Maximize2,
  Plus,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { useResumeContext } from '../../../contexts/ResumeContext';
import { PersonalInfo } from '../../../types/resume.types';
import { CanvasPortalPopover } from './CanvasPortalPopover';
import { CanvasAddSectionPopover } from './CanvasAddSectionPopover';
import { DateRangePickerFields } from './DateRangePickerFields';

export interface CanvasMobileActionBarProps {
  /** Whether preview is currently zoomed in for readable mobile editing (vs Fit) */
  isReadableZoom?: boolean;
  /** Toggle between readable editing zoom (85%) and Auto-Fit */
  onToggleReadableZoom?: () => void;
}

const OPTIONAL_HEADER_FIELDS: Array<{ field: keyof PersonalInfo; label: string }> = [
  { field: 'title', label: 'Professional title' },
  { field: 'email', label: 'Email address' },
  { field: 'phone', label: 'Phone number' },
  { field: 'location', label: 'Location' },
  { field: 'linkedin', label: 'LinkedIn URL' },
  { field: 'github', label: 'GitHub URL' },
  { field: 'portfolio', label: 'Portfolio URL' },
  { field: 'website', label: 'Website URL' },
];

/**
 * Tracks mobile virtual keyboard height via window.visualViewport so the contextual
 * action bar docks right above the soft keyboard instead of floating over dead space.
 */
const useVisualViewportKeyboard = (): { keyboardOpen: boolean; bottomOffset: number } => {
  const [state, setState] = useState({ keyboardOpen: false, bottomOffset: 64 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;

    const update = () => {
      const occluded = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      const isKbOpen = occluded > 130;
      setState({
        keyboardOpen: isKbOpen,
        bottomOffset: isKbOpen ? occluded : 64,
      });
    };

    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  return state;
};

/**
 * Canva-style Mobile & Tablet Contextual Action Bar (< 1024px only).
 * - Adapts to the virtual keyboard via visualViewport
 * - Offers a 1-tap readable zoom (85% ↔ Fit) button
 * - Uses native Bottom Sheets for Date Range, Add Field, Add Skill, Add Tag, and Add Section
 */
export const CanvasMobileActionBar: React.FC<CanvasMobileActionBarProps> = ({
  isReadableZoom = false,
  onToggleReadableZoom,
}) => {
  const editCtx = useCanvasEdit();
  const { resume } = useResumeContext();
  const { keyboardOpen, bottomOffset } = useVisualViewportKeyboard();

  const [sheetMode, setSheetMode] = useState<
    | null
    | 'add-section'
    | 'add-header-field'
    | 'add-item-field'
    | 'edit-dates'
    | 'add-skill'
    | 'add-tag'
  >(null);
  const [skillDraft, setSkillDraft] = useState('');
  const [tagDraft, setTagDraft] = useState('');

  if (!editCtx?.enabled) return null;

  const target = editCtx.selectedTarget;
  const isHeader = target?.sectionId === 'personal-info';
  const activeSection =
    target?.sectionId && !isHeader
      ? resume.sections.find((s) => s.id === target.sectionId) || null
      : null;

  // Idle mobile state: clean floating "+ Add section" CTA above bottom nav
  if (!target || (!isHeader && !activeSection)) {
    return (
      <>
        <div
          data-canvas-ui="true"
          className="lg:hidden fixed right-4 z-[45] print:hidden transition-[bottom] duration-150"
          style={{
            bottom: keyboardOpen
              ? `${bottomOffset + 12}px`
              : 'calc(76px + env(safe-area-inset-bottom))',
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSheetMode('add-section');
            }}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full bg-accent text-white text-[13px] font-semibold shadow-[0_6px_20px_rgba(87,66,206,0.38)] active:scale-[0.98] transition-transform"
          >
            <Plus className="w-4 h-4" />
            <span>Add section</span>
          </button>
        </div>

        <CanvasAddSectionPopover
          anchorEl={null}
          isOpen={sheetMode === 'add-section'}
          onClose={() => setSheetMode(null)}
          afterSectionId={null}
        />
      </>
    );
  }

  // Resolve selected repeatable item (if any) for Date editing & labels
  const activeItem: any = (() => {
    if (!activeSection || !target.itemId) return null;
    const c = activeSection.content as any;
    switch (activeSection.type) {
      case 'experience':
        return (c?.experiences || []).find((i: any) => i.id === target.itemId) || null;
      case 'education':
        return (c?.education || []).find((i: any) => i.id === target.itemId) || null;
      case 'projects':
        return (c?.projects || []).find((i: any) => i.id === target.itemId) || null;
      case 'certifications':
        return (c?.certifications || []).find((i: any) => i.id === target.itemId) || null;
      case 'additional-info':
        return (c?.additionalInfo || []).find((i: any) => i.id === target.itemId) || null;
      default:
        return null;
    }
  })();

  const hasDateSupport = Boolean(
    activeSection &&
      activeItem &&
      (activeSection.type === 'experience' ||
        activeSection.type === 'education' ||
        activeSection.type === 'projects' ||
        activeSection.type === 'certifications')
  );

  const sectionOrder = activeSection ? editCtx.getSectionOrderInfo(activeSection.id) : null;
  const itemOrder =
    activeSection && activeItem
      ? editCtx.getItemOrderInfo(activeSection.id, activeItem.id)
      : null;

  const missingHeaderFields = isHeader
    ? OPTIONAL_HEADER_FIELDS.filter(
        ({ field }) =>
          !resume.personalInfo?.[field]?.trim() && !editCtx.isFieldRevealed(`header:${field}`)
      )
    : [];

  const contextTitle = isHeader
    ? 'Header · Personal details'
    : activeSection
    ? target.skillAction
      ? `${activeSection.title} · ${target.skillAction.categoryDisplay}`
      : activeItem && target.itemLabel
      ? `${activeSection.title} · ${target.itemLabel}`
      : activeSection.title
    : 'Selection';

  const dateInfo = (() => {
    if (!activeSection || !activeItem) return null;
    if (activeSection.type === 'certifications') {
      return {
        start: activeItem.issueDate || '',
        end: activeItem.expiryDate || '',
        current: false,
        showCurrent: false,
        startLabel: 'Issue date',
        endLabel: 'Expiry date (optional)',
        currentLabel: '',
        commit: (next: { startDate: string; endDate: string; current: boolean }) =>
          editCtx.updateCertificationDates(activeSection.id, activeItem.id, {
            issueDate: next.startDate,
            expiryDate: next.endDate,
          }),
      };
    }
    if (activeSection.type === 'education') {
      return {
        start: activeItem.startDate || '',
        end: activeItem.endDate || '',
        current: false,
        showCurrent: false,
        startLabel: 'Start date',
        endLabel: 'End date',
        currentLabel: '',
        commit: (next: { startDate: string; endDate: string; current: boolean }) =>
          editCtx.updateEducationDates(activeSection.id, activeItem.id, {
            startDate: next.startDate,
            endDate: next.endDate,
          }),
      };
    }
    if (activeSection.type === 'projects') {
      return {
        start: activeItem.startDate || '',
        end: activeItem.endDate || '',
        current: Boolean(activeItem.current),
        showCurrent: true,
        startLabel: 'Start date',
        endLabel: 'End date',
        currentLabel: 'Ongoing (Present)',
        commit: (next: { startDate: string; endDate: string; current: boolean }) =>
          editCtx.updateProjectDates(activeSection.id, activeItem.id, next),
      };
    }
    return {
      start: activeItem.startDate || '',
      end: activeItem.endDate || '',
      current: Boolean(activeItem.current),
      showCurrent: true,
      startLabel: 'Start date',
      endLabel: 'End date',
      currentLabel: 'Currently work here (Present)',
      commit: (next: { startDate: string; endDate: string; current: boolean }) =>
        editCtx.updateExperienceDates(activeSection.id, activeItem.id, next),
    };
  })();

  const chipBtn =
    'inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[10px] text-[13px] font-semibold whitespace-nowrap flex-shrink-0 transition-colors active:scale-[0.98]';
  const chipNeutral = `${chipBtn} bg-canvas text-ink hover:bg-[#ECEFF7] border border-border-ui`;
  const chipAccent = `${chipBtn} bg-accent-soft text-accent border border-accent/25`;
  const chipDanger = `${chipBtn} bg-danger-soft text-danger border border-danger/20`;

  const preventFocusLoss = (e: React.MouseEvent) => e.preventDefault();

  const handleAddSkillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSection || !skillDraft.trim()) return;
    const cat =
      target.skillAction?.rawCategoryKey ||
      ((activeSection.content as any)?.skills?.[0]?.category ?? 'Core Skills');
    const parts = skillDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    parts.forEach((name) => editCtx.addSkill(activeSection.id, cat, name));
    setSkillDraft('');
    setSheetMode(null);
  };

  return (
    <>
      <div
        data-canvas-ui="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          bottom: keyboardOpen
            ? `${bottomOffset}px`
            : 'calc(64px + env(safe-area-inset-bottom))',
        }}
        className={`lg:hidden fixed inset-x-0 z-[45] bg-surface border-t border-border-ui shadow-[0_-8px_24px_rgba(24,33,57,0.12)] print:hidden transition-[bottom] duration-150 ${
          keyboardOpen ? 'border-b border-border-ui' : ''
        }`}
      >
        {/* Compact Context Breadcrumb + 1-Tap Zoom Toggle + Done Row */}
        <div className="flex items-center justify-between gap-2 px-3.5 pt-1.5 pb-1">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.04em] text-accent min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
            <span className="truncate">{contextTitle}</span>
          </span>

          <div className="inline-flex items-center gap-1.5 flex-shrink-0">
            {onToggleReadableZoom && (
              <button
                type="button"
                onMouseDown={preventFocusLoss}
                onClick={onToggleReadableZoom}
                className={`inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-[7px] text-[12px] font-semibold transition-colors ${
                  isReadableZoom
                    ? 'bg-accent-soft text-accent'
                    : 'bg-canvas text-ink-subtle hover:text-ink'
                }`}
                title={isReadableZoom ? 'Reset zoom to Fit' : 'Zoom in to 85% for comfortable editing'}
              >
                {isReadableZoom ? (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Fit</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>85%</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => editCtx.setSelectedTarget(null)}
              aria-label="Close editing bar"
              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-[7px] text-[12px] font-semibold text-ink-muted hover:text-ink hover:bg-canvas"
            >
              <span>Done</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Thumb-Friendly Horizontally Scrollable Action Strip with Right-Edge Scroll Fade */}
        <div className="relative">
          <div className="flex items-center gap-2 pl-3.5 pr-8 pt-1 pb-2.5 overflow-x-auto no-scrollbar">
            {/* 1. Precision Bullet Actions */}
            {target.bulletAction && (
              <>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => target.bulletAction?.onAddBelow()}
                  className={chipAccent}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Bullet below</span>
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => {
                    target.bulletAction?.onDelete();
                    editCtx.patchSelectedTarget({ bulletAction: undefined });
                  }}
                  className={chipDanger}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete bullet</span>
                </button>
              </>
            )}

            {/* 2. Precision Removable Sub-block Action */}
            {target.removeBlockAction && (
              <button
                type="button"
                onMouseDown={preventFocusLoss}
                onClick={() => {
                  target.removeBlockAction?.onRemove();
                  editCtx.patchSelectedTarget({ removeBlockAction: undefined });
                }}
                className={chipDanger}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{target.removeBlockAction.label}</span>
              </button>
            )}

            {/* 2b. Precision Tag List Action (Tech Stack / Coursework / Inline Details) */}
            {target.tagListAction && (
              <button
                type="button"
                onClick={() => {
                  setTagDraft('');
                  setSheetMode('add-tag');
                }}
                className={chipAccent}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add {target.tagListAction.label}</span>
              </button>
            )}

            {/* 3. Header Actions */}
            {isHeader && missingHeaderFields.length > 0 && (
              <button
                type="button"
                onClick={() => setSheetMode('add-header-field')}
                className={chipAccent}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add field</span>
              </button>
            )}

            {/* 4. Repeatable Item Actions */}
            {activeSection && activeItem && (
              <>
                {hasDateSupport && (
                  <button
                    type="button"
                    onClick={() => setSheetMode('edit-dates')}
                    className={chipAccent}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Dates</span>
                  </button>
                )}

                {target.optionalFields && target.optionalFields.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSheetMode('add-item-field')}
                    className={chipAccent}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add detail</span>
                  </button>
                )}

                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editCtx.addSectionItem(activeSection.id, activeItem.id)}
                  className={chipNeutral}
                >
                  <Plus className="w-3.5 h-3.5 text-accent" />
                  <span>{target.addNextLabel || 'Add item'}</span>
                </button>

                {itemOrder && itemOrder.total > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={itemOrder.isFirst}
                      onMouseDown={preventFocusLoss}
                      onClick={() => editCtx.moveSectionItem(activeSection.id, activeItem.id, 'up')}
                      className={`${chipNeutral} disabled:opacity-35`}
                      aria-label="Move item up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={itemOrder.isLast}
                      onMouseDown={preventFocusLoss}
                      onClick={() =>
                        editCtx.moveSectionItem(activeSection.id, activeItem.id, 'down')
                      }
                      className={`${chipNeutral} disabled:opacity-35`}
                      aria-label="Move item down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editCtx.duplicateSectionItem(activeSection.id, activeItem.id)}
                  className={chipNeutral}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicate</span>
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => {
                    editCtx.deleteSectionItem(activeSection.id, activeItem.id, target.itemLabel);
                    editCtx.setSelectedTarget({ sectionId: activeSection.id });
                  }}
                  className={chipDanger}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete item</span>
                </button>
              </>
            )}

            {/* 5. Skills Actions */}
            {activeSection?.type === 'skills' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSkillDraft('');
                    setSheetMode('add-skill');
                  }}
                  className={chipAccent}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add skill</span>
                </button>

                {target.skillAction?.skillId && (
                  <button
                    type="button"
                    onMouseDown={preventFocusLoss}
                    onClick={() => {
                      if (target.skillAction?.skillId) {
                        editCtx.deleteSkill(activeSection.id, target.skillAction.skillId);
                        editCtx.patchSelectedTarget({
                          skillAction: {
                            ...target.skillAction,
                            skillId: undefined,
                            skillName: undefined,
                          },
                        });
                      }
                    }}
                    className={chipDanger}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove {target.skillAction.skillName || 'skill'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editCtx.addSkillCategory(activeSection.id)}
                  className={chipNeutral}
                >
                  <Plus className="w-3.5 h-3.5 text-accent" />
                  <span>Category</span>
                </button>

                {target.skillAction && target.skillAction.totalCategories > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={target.skillAction.categoryIndex === 0}
                      onMouseDown={preventFocusLoss}
                      onClick={() =>
                        editCtx.moveSkillCategory(
                          activeSection.id,
                          target.skillAction!.categoryDisplay,
                          'up'
                        )
                      }
                      className={`${chipNeutral} disabled:opacity-35`}
                      aria-label="Move category up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={
                        target.skillAction.categoryIndex >= target.skillAction.totalCategories - 1
                      }
                      onMouseDown={preventFocusLoss}
                      onClick={() =>
                        editCtx.moveSkillCategory(
                          activeSection.id,
                          target.skillAction!.categoryDisplay,
                          'down'
                        )
                      }
                      className={`${chipNeutral} disabled:opacity-35`}
                      aria-label="Move category down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                {target.skillAction && (
                  <button
                    type="button"
                    onMouseDown={preventFocusLoss}
                    onClick={() => {
                      editCtx.deleteSkillCategory(
                        activeSection.id,
                        target.skillAction!.categoryDisplay
                      );
                      editCtx.setSelectedTarget({ sectionId: activeSection.id });
                    }}
                    className={chipDanger}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete category</span>
                  </button>
                )}
              </>
            )}

            {/* 6. Custom Section Quick Add Line */}
            {activeSection?.type === 'custom' && !target.bulletAction && (
              <button
                type="button"
                onMouseDown={preventFocusLoss}
                onClick={() => {
                  const lines = ((activeSection.content as any)?.custom?.content || '').split('\n');
                  editCtx.insertCustomSectionLine(activeSection.id, lines.length - 1);
                }}
                className={chipAccent}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add line</span>
              </button>
            )}

            {/* 7. Section-Level Actions */}
            {activeSection && sectionOrder && (
              <>
                {(activeItem || target.bulletAction || activeSection.type === 'skills') && (
                  <span className="w-px h-6 bg-border-ui flex-shrink-0 mx-0.5" />
                )}

                {!activeItem &&
                  activeSection.type !== 'summary' &&
                  activeSection.type !== 'skills' &&
                  activeSection.type !== 'custom' && (
                    <button
                      type="button"
                      onMouseDown={preventFocusLoss}
                      onClick={() => editCtx.addSectionItem(activeSection.id)}
                      className={chipAccent}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add item</span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => setSheetMode('add-section')}
                  className={chipNeutral}
                >
                  <Layers className="w-3.5 h-3.5 text-accent" />
                  <span>+ Section</span>
                </button>

                <button
                  type="button"
                  disabled={sectionOrder.isFirst}
                  onMouseDown={preventFocusLoss}
                  onClick={() => editCtx.moveSection(activeSection.id, 'up')}
                  className={`${chipNeutral} disabled:opacity-35`}
                  aria-label="Move section up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Sec</span>
                </button>

                <button
                  type="button"
                  disabled={sectionOrder.isLast}
                  onMouseDown={preventFocusLoss}
                  onClick={() => editCtx.moveSection(activeSection.id, 'down')}
                  className={`${chipNeutral} disabled:opacity-35`}
                  aria-label="Move section down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Sec</span>
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => {
                    editCtx.toggleSectionVisibility(activeSection.id);
                    editCtx.setSelectedTarget(null);
                  }}
                  className={chipNeutral}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide</span>
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => {
                    editCtx.deleteSection(activeSection.id);
                    editCtx.setSelectedTarget(null);
                  }}
                  className={chipDanger}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete section</span>
                </button>
              </>
            )}
          </div>

          {/* Subtle right-edge scroll cue fade */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 bottom-0 w-7 bg-gradient-to-l from-surface via-surface/80 to-transparent"
          />
        </div>
      </div>

      {/* Bottom Sheet: Add Section */}
      <CanvasAddSectionPopover
        anchorEl={null}
        isOpen={sheetMode === 'add-section'}
        onClose={() => setSheetMode(null)}
        afterSectionId={activeSection?.id || null}
      />

      {/* Bottom Sheet: Add Header Field */}
      <CanvasPortalPopover
        anchorEl={null}
        isOpen={sheetMode === 'add-header-field'}
        onClose={() => setSheetMode(null)}
        label="Add header field"
      >
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between pb-1">
            <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-ink-muted">
              Add to header
            </span>
            <button
              type="button"
              onClick={() => setSheetMode(null)}
              aria-label="Close"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-muted hover:bg-canvas"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1">
            {missingHeaderFields.map(({ field, label }) => (
              <button
                key={field}
                type="button"
                onClick={() => {
                  editCtx.revealField(`header:${field}`, `header:${field}`);
                  setSheetMode(null);
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] text-left text-[15px] font-medium text-ink hover:bg-accent-soft hover:text-accent flex items-center gap-2.5 transition-colors"
              >
                <Plus className="w-4 h-4 text-accent" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </CanvasPortalPopover>

      {/* Bottom Sheet: Add Optional Item Field */}
      <CanvasPortalPopover
        anchorEl={null}
        isOpen={sheetMode === 'add-item-field'}
        onClose={() => setSheetMode(null)}
        label="Add detail"
      >
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between pb-1">
            <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-ink-muted">
              Add to {target.itemLabel || 'entry'}
            </span>
            <button
              type="button"
              onClick={() => setSheetMode(null)}
              aria-label="Close"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-muted hover:bg-canvas"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1">
            {(target.optionalFields || []).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setSheetMode(null);
                  opt.onAdd();
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] text-left text-[15px] font-medium text-ink hover:bg-accent-soft hover:text-accent flex items-center gap-2.5 transition-colors"
              >
                <Plus className="w-4 h-4 text-accent" />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      </CanvasPortalPopover>

      {/* Bottom Sheet: Edit Dates (shared DateRangePickerFields handles YYYY-MM + "Jan 2023" etc.) */}
      {dateInfo && (
        <CanvasPortalPopover
          anchorEl={null}
          isOpen={sheetMode === 'edit-dates'}
          onClose={() => setSheetMode(null)}
          label="Edit dates"
        >
          <DateRangePickerFields
            startDate={dateInfo.start}
            endDate={dateInfo.end}
            current={dateInfo.current}
            showCurrentToggle={dateInfo.showCurrent}
            startLabel={dateInfo.startLabel}
            endLabel={dateInfo.endLabel}
            currentLabel={dateInfo.currentLabel}
            onCommit={dateInfo.commit}
            onClose={() => setSheetMode(null)}
          />
        </CanvasPortalPopover>
      )}

      {/* Bottom Sheet: Add Skill(s) */}
      <CanvasPortalPopover
        anchorEl={null}
        isOpen={sheetMode === 'add-skill'}
        onClose={() => setSheetMode(null)}
        label="Add skills"
      >
        <form onSubmit={handleAddSkillSubmit} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-ink-muted">
              Add to {target.skillAction?.categoryDisplay || 'Skills'}
            </span>
            <button
              type="button"
              onClick={() => setSheetMode(null)}
              aria-label="Close"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-muted hover:bg-canvas"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            value={skillDraft}
            onChange={(e) => setSkillDraft(e.target.value)}
            placeholder="e.g. TypeScript, Docker, Redis"
            autoFocus
            className="w-full min-h-[44px] px-3 py-2 text-[16px] bg-canvas border border-border-ui rounded-[10px] text-ink focus:outline-none focus:ring-2 focus:ring-accent focus:bg-surface"
          />
          <p className="text-[12px] text-ink-muted">Separate multiple skills with commas.</p>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSheetMode(null)}
              className="min-h-[42px] px-4 rounded-[10px] text-[14px] font-semibold bg-canvas text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!skillDraft.trim()}
              className="min-h-[42px] px-5 rounded-[10px] text-[14px] font-semibold bg-accent text-white disabled:opacity-40"
            >
              Add
            </button>
          </div>
        </form>
      </CanvasPortalPopover>

      {/* Bottom Sheet: Add Tag(s) (Tech Stack / Coursework / Inline Detail) */}
      <CanvasPortalPopover
        anchorEl={null}
        isOpen={sheetMode === 'add-tag'}
        onClose={() => setSheetMode(null)}
        label={`Add ${target.tagListAction?.label || 'tag'}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const parts = tagDraft
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            if (parts.length > 0) {
              target.tagListAction?.onAddTags(parts);
            }
            setTagDraft('');
            setSheetMode(null);
          }}
          className="p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-ink-muted">
              Add {target.tagListAction?.label || 'item'}
            </span>
            <button
              type="button"
              onClick={() => setSheetMode(null)}
              aria-label="Close"
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-muted hover:bg-canvas"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            placeholder={`Enter ${(target.tagListAction?.label || 'item').toLowerCase()}s, separated by commas`}
            autoFocus
            className="w-full min-h-[44px] px-3 py-2 text-[16px] bg-canvas border border-border-ui rounded-[10px] text-ink focus:outline-none focus:ring-2 focus:ring-accent focus:bg-surface"
          />
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSheetMode(null)}
              className="min-h-[42px] px-4 rounded-[10px] text-[14px] font-semibold bg-canvas text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!tagDraft.trim()}
              className="min-h-[42px] px-5 rounded-[10px] text-[14px] font-semibold bg-accent text-white disabled:opacity-40"
            >
              Add
            </button>
          </div>
        </form>
      </CanvasPortalPopover>
    </>
  );
};

export default CanvasMobileActionBar;
