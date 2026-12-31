import React, { useState, useEffect, useRef } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Check,
  MoreHorizontal,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Trash2,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useResumeContext } from '../../contexts/ResumeContext';
import { useResumeBackend } from '../../contexts/ResumeBackendContext';
import { frontendResumeToBackendContent } from '../../utils/resumeConverter';
import { SectionDetailShell } from './SectionDetailShell';
import { PersonalInfoEditor } from './PersonalInfoEditor';
import { SummaryEditor } from './SummaryEditor';
import { ExperienceEditor } from './ExperienceEditor';
import { ProjectsEditor } from './ProjectsEditor';
import { SkillsEditor } from './SkillsEditor';
import { EducationEditor } from './EducationEditor';
import { CertificationsEditor } from './CertificationsEditor';
import { AdditionalInfoEditor } from './AdditionalInfoEditor';
import { CustomSectionEditor } from './CustomSectionEditor';
import { ResumeSection } from '../../types/resume.types';
import { Modal } from '../UI/Modal';
import { Button } from '../UI/Button';
import { Input } from '../UI/Input';

export interface EditorSidebarProps {
  /** Currently focused section id ('personal-info' | section.id | null for Resume outline) */
  activeSectionId: string | null;
  onSelectSection: (sectionId: string | null) => void;
  /** Optional field to focus inside Personal details (e.g. from ATS Fix link) */
  focusField?: string | null;
  /** Preserved active experience position index across tab switches */
  activeExperienceIndex?: number;
  onActiveExperienceIndexChange?: (idx: number) => void;
  /** External request to open a section by name/type/id */
  focusSectionRequest?: { target: string; field?: string; nonce: number } | null;
}

const isSectionPopulated = (section: ResumeSection): boolean => {
  const c = section.content as any;
  switch (section.type) {
    case 'summary':
      return Boolean(c?.summary?.trim());
    case 'experience':
      return (c?.experiences?.length || 0) > 0;
    case 'education':
      return (c?.education?.length || 0) > 0;
    case 'skills':
      return (c?.skills?.length || 0) > 0;
    case 'projects':
      return (c?.projects?.length || 0) > 0;
    case 'certifications':
      return (c?.certifications?.length || 0) > 0;
    case 'additional-info':
      return (c?.additionalInfo?.length || 0) > 0;
    case 'custom':
      return Boolean(c?.custom?.content?.trim());
    default:
      return false;
  }
};

interface SortableOutlineRowProps {
  section: ResumeSection;
  index: number;
  total: number;
  isHighlighted: boolean;
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  onOpen: () => void;
  onToggleVisibility: () => void;
  onMove: (direction: 'up' | 'down') => void;
  onRemove: () => void;
}

const SortableOutlineRow: React.FC<SortableOutlineRowProps> = ({
  section,
  index,
  total,
  isHighlighted,
  isMenuOpen,
  onToggleMenu,
  onOpen,
  onToggleVisibility,
  onMove,
  onRemove,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 20 : isMenuOpen ? 30 : 'auto',
  };

  const populated = isSectionPopulated(section);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative flex items-center gap-2 px-3 min-h-[54px] rounded-[12px] transition-colors ${
        isDragging
          ? 'bg-accent-soft ring-2 ring-accent shadow-md'
          : isHighlighted
          ? 'bg-accent-soft'
          : 'bg-canvas hover:bg-[#ECEFF7]'
      }`}
    >
      {/* Drag Handle (supports mouse, touch, and keyboard Space/Enter + Arrow reordering) */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${section.title}`}
        title="Drag or press Space and Arrow keys to reorder"
        className="w-8 h-10 -ml-1 flex items-center justify-center text-ink-muted hover:text-ink cursor-grab active:cursor-grabbing rounded-control touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      {/* Main click target to open focused section editor */}
      <button
        type="button"
        onClick={onOpen}
        className="flex-1 min-w-0 text-left py-3 pr-2 flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-control"
      >
        <span
          className={`text-[15px] font-semibold truncate ${
            !section.enabled ? 'text-ink-muted' : 'text-ink'
          }`}
        >
          {section.title}
        </span>

        {!section.enabled ? (
          <span className="text-[13px] font-medium text-ink-muted flex-shrink-0">
            Hidden
          </span>
        ) : populated ? (
          <Check className="w-4 h-4 text-ink-subtle flex-shrink-0" aria-label="Has content" />
        ) : null}
      </button>

      {/* Overflow menu (replaces repeated trash icons) */}
      <div className="relative flex-shrink-0" data-section-row-menu>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMenu();
          }}
          aria-label={`Actions for ${section.title}`}
          aria-expanded={isMenuOpen}
          className="w-9 h-9 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {isMenuOpen && (
          <div
            className="absolute right-0 mt-1 w-44 bg-surface border border-border-ui rounded-card shadow-lg py-1.5 z-40"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onToggleVisibility}
              className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5"
            >
              {section.enabled ? (
                <>
                  <EyeOff className="w-4 h-4 text-ink-muted" />
                  <span>Hide section</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 text-ink-muted" />
                  <span>Show section</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onMove('up')}
              disabled={index === 0}
              className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-40 flex items-center gap-2.5"
            >
              <ArrowUp className="w-4 h-4 text-ink-muted" />
              <span>Move up</span>
            </button>
            <button
              type="button"
              onClick={() => onMove('down')}
              disabled={index === total - 1}
              className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-40 flex items-center gap-2.5"
            >
              <ArrowDown className="w-4 h-4 text-ink-muted" />
              <span>Move down</span>
            </button>
            <div className="my-1 border-t border-border-ui" />
            <button
              type="button"
              onClick={onRemove}
              className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-danger hover:bg-danger-soft flex items-center gap-2.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Remove</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const EditorSidebar: React.FC<EditorSidebarProps> = ({
  activeSectionId,
  onSelectSection,
  focusField,
  activeExperienceIndex,
  onActiveExperienceIndexChange,
  focusSectionRequest = null,
}) => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [openMenuSectionId, setOpenMenuSectionId] = useState<string | null>(null);
  const [lastHighlightedId, setLastHighlightedId] = useState<string | null>('experience');
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [removedUndoState, setRemovedUndoState] = useState<{
    section: ResumeSection;
    originalIndex: number;
  } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Close row menus on outside click / Escape
  useEffect(() => {
    if (!openMenuSectionId) return;
    const handleOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-section-row-menu]')) {
        setOpenMenuSectionId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuSectionId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuSectionId]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  // Always remember the last selected section (including Personal details) when returning to outline
  useEffect(() => {
    if (activeSectionId) {
      setLastHighlightedId(activeSectionId);
    }
  }, [activeSectionId]);

  // Resolve external focus requests (e.g. from ATS Fix link or Direct Edit click)
  useEffect(() => {
    if (!focusSectionRequest?.target) return;
    const normalized = focusSectionRequest.target.toLowerCase().trim();
    if (normalized === 'outline') {
      onSelectSection(null);
      return;
    }
    if (
      normalized === 'personal-info' ||
      normalized.includes('personal') ||
      normalized.includes('contact')
    ) {
      setLastHighlightedId('personal-info');
      onSelectSection('personal-info');
      return;
    }

    const matched = resume.sections.find(
      (s) =>
        s.id === focusSectionRequest.target ||
        s.type.toLowerCase() === normalized ||
        s.title.toLowerCase().includes(normalized) ||
        normalized.includes(s.type.toLowerCase())
    );
    if (matched) {
      setLastHighlightedId(matched.id);
      onSelectSection(matched.id);
    }
  }, [focusSectionRequest]);

  // Keep focused input above mobile virtual keyboard
  const handleFocusCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      window.innerWidth < 1024 &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
    ) {
      setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 180);
    }
  };

  const saveSectionsToBackend = (updatedSections: ResumeSection[]) => {
    if (!currentResume) return;
    const content = frontendResumeToBackendContent({
      ...resume,
      sections: updatedSections,
    });
    Promise.resolve(updateResume({ content })).catch(() => {});
  };

  const handleReorderIds = (newOrderIds: string[]) => {
    dispatch({ type: 'REORDER_SECTIONS', payload: newOrderIds });
    const reordered = newOrderIds
      .map((id, idx) => {
        const s = resume.sections.find((sec) => sec.id === id);
        return s ? { ...s, order: idx } : null;
      })
      .filter(Boolean) as ResumeSection[];
    saveSectionsToBackend(reordered);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = resume.sections.findIndex((s) => s.id === active.id);
    const newIndex = resume.sections.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const nextIds = arrayMove(resume.sections, oldIndex, newIndex).map((s) => s.id);
    handleReorderIds(nextIds);
  };

  const handleMoveSection = (sectionId: string, direction: 'up' | 'down') => {
    setOpenMenuSectionId(null);
    const idx = resume.sections.findIndex((s) => s.id === sectionId);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || targetIdx < 0 || targetIdx >= resume.sections.length) return;
    const nextIds = arrayMove(resume.sections, idx, targetIdx).map((s) => s.id);
    handleReorderIds(nextIds);
  };

  const handleToggleSection = (sectionId: string) => {
    setOpenMenuSectionId(null);
    dispatch({ type: 'TOGGLE_SECTION', payload: sectionId });
    const updated = resume.sections.map((s) =>
      s.id === sectionId ? { ...s, enabled: !s.enabled } : s
    );
    saveSectionsToBackend(updated);
  };

  const handleRemoveSection = (section: ResumeSection) => {
    setOpenMenuSectionId(null);
    const originalIndex = resume.sections.findIndex((s) => s.id === section.id);
    const updated = resume.sections.filter((s) => s.id !== section.id);
    dispatch({ type: 'DELETE_SECTION', payload: section.id });
    saveSectionsToBackend(updated);

    if (activeSectionId === section.id) {
      onSelectSection(null);
    }

    setRemovedUndoState({ section, originalIndex: Math.max(0, originalIndex) });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setRemovedUndoState(null);
    }, 6500);
  };

  const handleUndoRemove = () => {
    if (!removedUndoState) return;
    const { section, originalIndex } = removedUndoState;
    // Re-insert only the removed section at its original position, preserving intervening edits
    const withoutDup = resume.sections.filter((s) => s.id !== section.id);
    const insertIdx = Math.min(originalIndex, withoutDup.length);
    const restored = [
      ...withoutDup.slice(0, insertIdx),
      section,
      ...withoutDup.slice(insertIdx),
    ].map((s, idx) => ({ ...s, order: idx }));

    dispatch({
      type: 'SET_RESUME',
      payload: { ...resume, sections: restored },
    });
    saveSectionsToBackend(restored);
    setRemovedUndoState(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  };

  const handleConfirmAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSectionTitle.trim();
    if (!trimmed) return;

    const sectionId = Math.random().toString(36).slice(2, 11);
    const newSection: ResumeSection = {
      id: sectionId,
      type: 'custom',
      title: trimmed,
      enabled: true,
      order: resume.sections.length,
      content: {
        custom: {
          id: sectionId,
          title: trimmed,
          content: '',
        },
      },
    };
    dispatch({ type: 'ADD_SECTION', payload: newSection });
    saveSectionsToBackend([...resume.sections, newSection]);
    setNewSectionTitle('');
    setShowAddSectionModal(false);
    setLastHighlightedId(sectionId);
    onSelectSection(sectionId);
  };

  const activeSection =
    activeSectionId && activeSectionId !== 'personal-info'
      ? resume.sections.find((s) => s.id === activeSectionId) || null
      : null;

  const personalInfoComplete = Boolean(
    resume.personalInfo.fullName?.trim() && resume.personalInfo.email?.trim()
  );

  // Ordered sequence of all sections (Personal details first, then outline sections)
  const orderedOutlineItems = [
    { id: 'personal-info', title: 'Personal details' },
    ...resume.sections.map((s) => ({ id: s.id, title: s.title })),
  ];

  const currentOutlineIndex = activeSectionId
    ? orderedOutlineItems.findIndex((item) => item.id === activeSectionId)
    : -1;

  const prevOutlineItem =
    currentOutlineIndex > 0 ? orderedOutlineItems[currentOutlineIndex - 1] : null;

  const nextOutlineItem =
    currentOutlineIndex >= 0 && currentOutlineIndex < orderedOutlineItems.length - 1
      ? orderedOutlineItems[currentOutlineIndex + 1]
      : null;

  const navigateToSection = (sectionId: string | null) => {
    if (sectionId) {
      setLastHighlightedId(sectionId);
    }
    onSelectSection(sectionId);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePreviousAction = () => {
    if (prevOutlineItem) {
      navigateToSection(prevOutlineItem.id);
    } else {
      navigateToSection(null);
    }
  };

  const handleNextAction = () => {
    if (nextOutlineItem) {
      navigateToSection(nextOutlineItem.id);
    } else {
      navigateToSection(null);
    }
  };

  const renderFocusedSection = () => {
    const stepIndex = currentOutlineIndex >= 0 ? currentOutlineIndex + 1 : 0;
    const totalSteps = orderedOutlineItems.length;

    if (activeSectionId === 'personal-info') {
      return (
        <SectionDetailShell
          title="Personal details"
          stepIndex={stepIndex}
          totalSteps={totalSteps}
          onBackToOutline={() => navigateToSection(null)}
        >
          <PersonalInfoEditor
            focusField={focusField}
            focusNonce={focusSectionRequest?.nonce}
          />
        </SectionDetailShell>
      );
    }

    if (!activeSection) return null;

    let editorBody: React.ReactNode = null;
    switch (activeSection.type) {
      case 'experience':
        editorBody = (
          <ExperienceEditor
            activeIndex={activeExperienceIndex}
            onActiveIndexChange={onActiveExperienceIndexChange}
            onDoneSinglePosition={() => navigateToSection(null)}
          />
        );
        break;
      case 'summary':
        editorBody = <SummaryEditor />;
        break;
      case 'projects':
        editorBody = <ProjectsEditor />;
        break;
      case 'skills':
        editorBody = <SkillsEditor />;
        break;
      case 'education':
        editorBody = <EducationEditor />;
        break;
      case 'certifications':
        editorBody = <CertificationsEditor />;
        break;
      case 'additional-info':
        editorBody = <AdditionalInfoEditor />;
        break;
      case 'custom':
        editorBody = <CustomSectionEditor section={activeSection} />;
        break;
    }

    return (
      <SectionDetailShell
        title={activeSection.title}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        onBackToOutline={() => navigateToSection(null)}
        isHidden={!activeSection.enabled}
        onShowSection={() => handleToggleSection(activeSection.id)}
      >
        {editorBody}
      </SectionDetailShell>
    );
  };

  const isViewingSection =
    activeSectionId === 'personal-info' || Boolean(activeSection);

  return (
    <div
      className="h-full flex flex-col bg-surface"
      onFocusCapture={handleFocusCapture}
    >
      <div
        ref={scrollContainerRef}
        className={`flex-1 overflow-y-auto px-4 sm:px-5 py-4 sm:py-5 custom-scrollbar ${
          isViewingSection ? 'pb-6' : 'pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-8'
        }`}
      >
        <div className="max-w-2xl mx-auto w-full lg:max-w-none">
        {activeSectionId === null ? (
          /* Resume Outline Home (matches Web-Sections & Mobile-Sections) */
          <div className="space-y-3" data-tutorial="resume-outline">
            <h2 className="text-[24px] font-bold tracking-tight text-ink mb-4">
              Resume outline
            </h2>

            {/* Pinned Personal Details row */}
            <button
              type="button"
              onClick={() => navigateToSection('personal-info')}
              className={`w-full flex items-center gap-2 px-3 min-h-[54px] rounded-[12px] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                lastHighlightedId === 'personal-info'
                  ? 'bg-accent-soft'
                  : 'bg-canvas hover:bg-[#ECEFF7]'
              }`}
            >
              <span className="w-8 h-10 -ml-1 flex items-center justify-center text-accent/70">
                <span className="w-2 h-2 rounded-full bg-accent/60" aria-hidden="true" />
              </span>
              <span className="flex-1 text-[15px] font-semibold text-ink">
                Personal details
              </span>
              {personalInfoComplete && (
                <Check className="w-4 h-4 text-ink-subtle mr-2" aria-label="Completed" />
              )}
              <span className="text-[11px] font-semibold text-ink-muted mr-2">Pinned</span>
            </button>

            {/* Sortable Sections */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={resume.sections.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2.5">
                  {resume.sections.map((section, idx) => (
                    <SortableOutlineRow
                      key={section.id}
                      section={section}
                      index={idx}
                      total={resume.sections.length}
                      isHighlighted={lastHighlightedId === section.id}
                      isMenuOpen={openMenuSectionId === section.id}
                      onToggleMenu={() =>
                        setOpenMenuSectionId((prev) =>
                          prev === section.id ? null : section.id
                        )
                      }
                      onOpen={() => {
                        setOpenMenuSectionId(null);
                        navigateToSection(section.id);
                      }}
                      onToggleVisibility={() => handleToggleSection(section.id)}
                      onMove={(dir) => handleMoveSection(section.id, dir)}
                      onRemove={() => handleRemoveSection(section)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            {/* + Add Section Soft CTA */}
            <div className="pt-2">
              <Button
                variant="soft"
                fullWidth
                onClick={() => {
                  setNewSectionTitle('');
                  setShowAddSectionModal(true);
                }}
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Add section
              </Button>
            </div>
          </div>
        ) : (
          renderFocusedSection()
        )}
        </div>
      </div>

      {/* Pinned Section Detail Footer: Previous / Next (or Back to sections / Done at boundaries) */}
      {isViewingSection && (
        <div className="flex-shrink-0 border-t border-border-ui bg-surface px-3 sm:px-5 pt-3 pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-3.5">
          <div className="max-w-2xl mx-auto w-full lg:max-w-none grid grid-cols-2 gap-2 sm:gap-3">
            <Button
              variant="secondary"
              fullWidth
              className="!px-2.5 sm:!px-4"
              onClick={handlePreviousAction}
              title={
                prevOutlineItem
                  ? `Previous: ${prevOutlineItem.title}`
                  : 'Back to Resume outline'
              }
              aria-label={
                prevOutlineItem
                  ? `Previous section: ${prevOutlineItem.title}`
                  : 'Back to sections'
              }
            >
              <ArrowLeft className="w-4 h-4 mr-1 sm:mr-1.5 flex-shrink-0" />
              <span className="truncate">
                {prevOutlineItem ? (
                  'Previous'
                ) : (
                  <>
                    <span className="min-[360px]:hidden">Sections</span>
                    <span className="hidden min-[360px]:inline">Back to sections</span>
                  </>
                )}
              </span>
            </Button>

            <Button
              variant="primary"
              fullWidth
              className="!px-2.5 sm:!px-4"
              onClick={handleNextAction}
              title={
                nextOutlineItem
                  ? `Next: ${nextOutlineItem.title}`
                  : 'Finish and return to Resume outline'
              }
              aria-label={
                nextOutlineItem
                  ? `Next section: ${nextOutlineItem.title}`
                  : 'Done editing sections'
              }
            >
              <span className="truncate">
                {nextOutlineItem ? (
                  <>
                    <span className="min-[360px]:hidden">Next</span>
                    <span className="hidden min-[360px]:inline">Next section</span>
                  </>
                ) : (
                  'Done'
                )}
              </span>
              {nextOutlineItem ? (
                <ArrowRight className="w-4 h-4 ml-1 sm:ml-1.5 flex-shrink-0" />
              ) : (
                <Check className="w-4 h-4 ml-1 sm:ml-1.5 flex-shrink-0" />
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Undo Section Removal Toast */}
      {removedUndoState && (
        <div
          role="status"
          className="mx-4 mb-[calc(80px+env(safe-area-inset-bottom))] lg:mb-4 px-4 py-3 rounded-control bg-ink text-white flex items-center justify-between gap-3 shadow-lg"
        >
          <span className="text-[13px] truncate">
            Removed &ldquo;{removedUndoState.section.title}&rdquo;
          </span>
          <button
            type="button"
            onClick={handleUndoRemove}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-on-dark hover:text-white flex-shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
        </div>
      )}

      {/* Add Custom Section Modal */}
      <Modal
        isOpen={showAddSectionModal}
        onClose={() => setShowAddSectionModal(false)}
        title="Add section"
        size="sm"
      >
        <form onSubmit={handleConfirmAddSection} className="space-y-4">
          <Input
            label="Section title"
            value={newSectionTitle}
            onChange={(e) => setNewSectionTitle(e.target.value)}
            placeholder="e.g., Awards, Publications, Volunteering"
            autoFocus
            required
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowAddSectionModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!newSectionTitle.trim()}
            >
              Add section
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
