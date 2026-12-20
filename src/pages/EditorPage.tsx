/**
 * Resume Editor Page
 * Responsive workspace:
 * - Desktop (>= 1024px): Split pane with 4-mode left panel (Edit | Preview | Design | ATS check)
 *   + spacious auto-fit live preview canvas on the right.
 * - Mobile (< 1024px): Single full-screen mode per tab with fixed bottom tab bar and preserved
 *   active section, entry index, and scroll state across tab switches.
 */

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { useResumeContext } from '../contexts/ResumeContext';
import { PDFExportProvider, usePDFExportContext } from '../contexts/PDFExportContext';
import { EditorSidebar } from '../components/Editor/EditorSidebar';
import { ATSScorePanel } from '../components/Editor/ATSScorePanel';
import { PreviewContainer } from '../components/Preview/PreviewContainer';
import { LayoutControls } from '../components/Layout/LayoutControls';
import { DataManagement } from '../components/Layout/DataManagement';
import { Button } from '../components/UI/Button';
import { Modal } from '../components/UI/Modal';
import { SaveStatusIndicator } from '../components/UI/SaveStatusIndicator';
import { TemplateSelector } from '../components/UI/TemplateSelector';
import { TemplateType } from '../types/resume.types';
import { createDefaultResume } from '../constants/defaultResume';
import { frontendResumeToBackendContent } from '../utils/resumeConverter';
import { usePDFExport, formatExportFileName } from '../hooks/usePDFExport';
import { useReactToPrint } from 'react-to-print';
import {
  ArrowLeft,
  Download,
  Share2,
  History,
  Printer,
  Undo2,
  Redo2,
  MoreHorizontal,
  Database,
  Layout,
  Pencil,
  FileText,
  Sparkles,
  Check,
  ChevronDown,
  HelpCircle,
} from 'lucide-react';
import { QuickStartTutorial } from '../components/Tutorial';
import { SEO } from '../components/common/SEO';

type EditorMode = 'edit' | 'preview' | 'design' | 'ats';

const VALID_MODES: EditorMode[] = ['edit', 'preview', 'design', 'ats'];

const EditorPageContent: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const justCreated = Boolean((location.state as { justCreated?: boolean } | null)?.justCreated);

  const {
    currentResume,
    loadResume,
    updateResume,
    retrySave,
    isLoading,
    isSaving,
    saveStatus,
    error,
  } = useResumeBackend();
  const { resume, dispatch, atsValidation, canUndo, canRedo, undo, redo } = useResumeContext();

  // Resolve initial mode:
  // - Explicit ?tab= query param always wins (e.g., Continue editing -> ?tab=edit, Review ATS -> ?tab=ats)
  // - Otherwise, mobile (< 1024px) opens on Preview by default; desktop opens on Edit
  const initialTabParam = searchParams.get('tab') as EditorMode | null;
  const [activeMode, setActiveMode] = useState<EditorMode>(() => {
    if (initialTabParam && VALID_MODES.includes(initialTabParam)) {
      return initialTabParam;
    }
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      return 'preview';
    }
    return 'edit';
  });

  // Lifted Editor state so switching tabs preserves active section, entry index, and scroll
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [activeExperienceIndex, setActiveExperienceIndex] = useState<number>(0);
  const [focusField, setFocusField] = useState<string | null>(null);
  const [focusSectionRequest, setFocusSectionRequest] = useState<{
    target: string;
    field?: string;
    nonce: number;
  } | null>(null);

  // Direct canvas edit toggle (shared between desktop header & mobile preview toolbar)
  const [directEditEnabled, setDirectEditEnabled] = useState(false);

  // Title editing state
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const titleSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Menus & Modals
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showDataModal, setShowDataModal] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const [isNewResume, setIsNewResume] = useState(false);

  const isMac = typeof navigator !== 'undefined' && /MAC/i.test(navigator.platform);
  const undoShortcut = isMac ? '⌘Z' : 'Ctrl+Z';
  const redoShortcut = isMac ? '⌘⇧Z' : 'Ctrl+Shift+Z';

  // Sync URL ?tab= and ?tour= params if navigated directly
  useEffect(() => {
    const tabParam = searchParams.get('tab') as EditorMode | null;
    const tourParam = searchParams.get('tour');
    let changed = false;
    const nextParams = new URLSearchParams(searchParams);

    if (tabParam && VALID_MODES.includes(tabParam)) {
      setActiveMode(tabParam);
      nextParams.delete('tab');
      changed = true;
    }
    if (tourParam === '1' || tourParam === 'true') {
      setShowTour(true);
      nextParams.delete('tour');
      changed = true;
    }
    if (changed) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Close menus on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowExportMenu(false);
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
    };
  }, []);

  // PDF Export
  const { previewRef } = usePDFExportContext();
  const { handleExport, isExporting: isServerExporting } = usePDFExport(resume, previewRef);

  const pageStyle = `
    @page {
      size: A4 portrait;
      margin: 0;
    }
    @media print {
      html, body {
        margin: 0;
        padding: 0;
        background: white;
      }
      .print-wrapper {
        display: block !important;
        gap: 0 !important;
      }
      .resume-page {
        box-sizing: border-box !important;
        margin: 0 !important;
        box-shadow: none !important;
        overflow: hidden !important;
      }
      body {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        color-adjust: exact;
      }
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        color-adjust: exact !important;
      }
    }
  `;

  const [isPrintExporting, setIsPrintExporting] = useState(false);

  const handlePrint = useReactToPrint({
    contentRef: previewRef,
    documentTitle: formatExportFileName(resume.personalInfo.fullName),
    onBeforePrint: async () => setIsPrintExporting(true),
    onAfterPrint: () => setIsPrintExporting(false),
    onPrintError: (errorLocation, err) => {
      console.error('Print Export Error:', errorLocation, err);
      setIsPrintExporting(false);
      alert('Failed to open print dialog. Please try Download PDF instead.');
    },
    pageStyle,
  });

  const handleExportOption = async (mode: 'download' | 'print') => {
    setShowExportMenu(false);
    if (mode === 'download') {
      await handleExport(undefined, pageStyle);
      return;
    }
    if (!previewRef.current) {
      alert('Resume preview is not ready yet. Please switch to Preview and try again.');
      return;
    }
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      const previousTitle = document.title;
      document.title = formatExportFileName(resume.personalInfo.fullName);
      const restoreTitle = () => {
        document.title = previousTitle;
        window.removeEventListener('afterprint', restoreTitle);
      };
      window.addEventListener('afterprint', restoreTitle);
      window.print();
      setTimeout(restoreTitle, 10000);
    } else {
      handlePrint();
    }
  };

  const isExporting = isServerExporting || isPrintExporting;
  const syncedIdRef = useRef<string | null>(null);
  const hydratedFromCreateRef = useRef<string | null>(null);
  const [freshLoadedId, setFreshLoadedId] = useState<string | null>(() =>
    justCreated && id && currentResume?.id === id ? id : null
  );
  const lastTemplateRef = useRef(resume.template);

  // Sync template changes to backend
  useEffect(() => {
    if (syncedIdRef.current === id && lastTemplateRef.current !== resume.template) {
      lastTemplateRef.current = resume.template;
      if (currentResume && currentResume.id === id) {
        Promise.resolve(updateResume({ templateId: resume.template })).catch(() => {});
      }
    }
  }, [resume.template, currentResume, id, updateResume]);

  // Load resume on mount or route id change (skip redundant GET when arriving fresh from Create wizard)
  useEffect(() => {
    if (!id) return;
    if (hydratedFromCreateRef.current === id) return;

    if (justCreated && currentResume?.id === id) {
      hydratedFromCreateRef.current = id;
      syncedIdRef.current = null;
      setFreshLoadedId(id);
      setActiveSectionId(null);
      setActiveExperienceIndex(0);
      // Clear history state so a manual browser reload fetches normally
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
      return;
    }

    let active = true;
    syncedIdRef.current = null;
    setFreshLoadedId(null);
    setActiveSectionId(null);
    setActiveExperienceIndex(0);
    loadResume(id)
      .then(() => {
        if (active) setFreshLoadedId(id);
      })
      .catch(() => {
        if (active) setFreshLoadedId(id);
      });
    return () => {
      active = false;
    };
  }, [id, loadResume]);

  // Sync backend resume into local ResumeContext
  useEffect(() => {
    if (
      currentResume &&
      currentResume.id === id &&
      freshLoadedId === id &&
      syncedIdRef.current !== id
    ) {
      syncedIdRef.current = id;

      const createdAt = new Date(currentResume.createdAt);
      const diffInSeconds = (Date.now() - createdAt.getTime()) / 1000;
      setIsNewResume(diffInSeconds < 30);

      if (currentResume.content) {
        const defaultResume = createDefaultResume();
        let updatedSections = [];
        if (
          currentResume.content.sectionOrder &&
          currentResume.content.sectionOrder.length > 0
        ) {
          updatedSections = currentResume.content.sectionOrder.map((metadata) => {
            let content: any = {};
            switch (metadata.type) {
              case 'summary':
                content = { summary: currentResume.content.summary || '' };
                break;
              case 'experience':
                content = { experiences: currentResume.content.experience || [] };
                break;
              case 'education':
                content = { education: currentResume.content.education || [] };
                break;
              case 'skills':
                content = { skills: currentResume.content.skills || [] };
                break;
              case 'projects':
                content = { projects: currentResume.content.projects || [] };
                break;
              case 'certifications':
                content = { certifications: currentResume.content.certifications || [] };
                break;
              case 'additional-info':
                content = { additionalInfo: currentResume.content.additionalInfo || [] };
                break;
              case 'custom': {
                const customSectionData = currentResume.content.customSections?.find(
                  (cs) => cs.id === metadata.id || cs.title === metadata.title
                );
                content = {
                  custom: {
                    id: metadata.id,
                    title: customSectionData?.title || metadata.title,
                    content: customSectionData?.content || '',
                  },
                };
                break;
              }
            }

            return {
              id: metadata.id,
              type: metadata.type as any,
              title: metadata.title,
              enabled: metadata.enabled,
              order: metadata.order,
              content,
            };
          });
          updatedSections.sort((a, b) => a.order - b.order);
        } else {
          updatedSections = defaultResume.sections.map((section) => {
            if (section.type === 'summary')
              return { ...section, content: { summary: currentResume.content.summary || '' } };
            if (section.type === 'experience')
              return { ...section, content: { experiences: currentResume.content.experience || [] } };
            if (section.type === 'education')
              return { ...section, content: { education: currentResume.content.education || [] } };
            if (section.type === 'skills')
              return { ...section, content: { skills: currentResume.content.skills || [] } };
            if (section.type === 'projects')
              return { ...section, content: { projects: currentResume.content.projects || [] } };
            if (section.type === 'certifications')
              return {
                ...section,
                content: { certifications: currentResume.content.certifications || [] },
              };
            if (section.type === 'additional-info')
              return {
                ...section,
                content: { additionalInfo: currentResume.content.additionalInfo || [] },
              };
            return section;
          });
          if (
            currentResume.content.customSections &&
            currentResume.content.customSections.length > 0
          ) {
            currentResume.content.customSections.forEach((cs, idx) => {
              updatedSections.push({
                id: cs.id || `custom-${idx}`,
                type: 'custom' as const,
                title: cs.title || 'Custom Section',
                enabled: true,
                order: cs.order ?? updatedSections.length,
                content: {
                  custom: {
                    id: cs.id || `custom-${idx}`,
                    title: cs.title || 'Custom Section',
                    content: cs.content || '',
                  },
                },
              });
            });
          }
        }

        const resolvedTemplate = (currentResume.templateId || defaultResume.template) as TemplateType;
        lastTemplateRef.current = resolvedTemplate;

        dispatch({
          type: 'SET_RESUME',
          payload: {
            ...defaultResume,
            id: currentResume.id,
            template: resolvedTemplate,
            personalInfo: currentResume.content.personalInfo || defaultResume.personalInfo,
            sections: updatedSections,
            layout: currentResume.content.layout || defaultResume.layout,
            createdAt: currentResume.createdAt,
            updatedAt: currentResume.updatedAt,
          },
        });
      }
    }
  }, [currentResume, id, freshLoadedId, dispatch]);

  useEffect(() => {
    if (currentResume && currentResume.id === id && !isEditingTitle) {
      setEditedTitle(currentResume.title);
    }
  }, [currentResume, id, isEditingTitle]);

  const handleManualSave = useCallback(async () => {
    if (!currentResume) return;
    try {
      await updateResume({
        title: editedTitle || currentResume.title,
        templateId: resume.template || 'professional',
        content: frontendResumeToBackendContent(resume),
      });
    } catch {
      // Surfaced cleanly via SaveStatusIndicator + Retry
    }
  }, [resume, currentResume, updateResume, editedTitle]);

  const handleRetrySave = useCallback(async () => {
    try {
      await retrySave();
    } catch {
      await handleManualSave();
    }
  }, [retrySave, handleManualSave]);

  // Global Cmd/Ctrl+S shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleManualSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleManualSave]);

  const handleJumpToSection = useCallback((sectionTarget: string, fieldName?: string) => {
    if (sectionTarget === 'design') {
      setActiveMode('design');
      return;
    }
    setActiveMode('edit');
    setFocusField(fieldName || null);
    setFocusSectionRequest({ target: sectionTarget, field: fieldName, nonce: Date.now() });
  }, []);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setEditedTitle(newTitle);
    if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
    titleSaveTimerRef.current = setTimeout(() => {
      if (newTitle.trim() !== '' && currentResume && newTitle !== currentResume.title) {
        Promise.resolve(updateResume({ title: newTitle })).catch(() => {});
      }
    }, 900);
  };

  const commitTitle = () => {
    setIsEditingTitle(false);
    if (editedTitle.trim() === '') {
      setEditedTitle(currentResume?.title || 'Untitled Resume');
    } else if (currentResume && editedTitle !== currentResume.title) {
      if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
      Promise.resolve(updateResume({ title: editedTitle })).catch(() => {});
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commitTitle();
    } else if (e.key === 'Escape') {
      setEditedTitle(currentResume?.title || 'Untitled Resume');
      setIsEditingTitle(false);
      if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
    }
  };

  if (!currentResume || currentResume.id !== id) {
    if (error && !isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-canvas p-4">
          <SEO title="Resume Editor" noindex />
          <div className="bg-surface rounded-card border border-border-ui p-6 max-w-md w-full text-center space-y-4">
            <h2 className="text-[18px] font-bold text-ink">Unable to load resume</h2>
            <p className="text-[14px] text-danger">{error}</p>
            <div className="flex items-center justify-center gap-3">
              <Button variant="secondary" size="sm" onClick={() => navigate('/dashboard')}>
                Back to resumes
              </Button>
              {id && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    syncedIdRef.current = null;
                    setFreshLoadedId(null);
                    loadResume(id)
                      .then(() => setFreshLoadedId(id))
                      .catch(() => setFreshLoadedId(id));
                  }}
                >
                  Retry
                </Button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="h-screen flex flex-col bg-canvas text-ink overflow-hidden">
        <SEO title="Resume Editor" noindex />
        {/* Top Header Skeleton */}
        <div className="h-16 bg-surface border-b border-border-ui px-4 sm:px-5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-control bg-canvas animate-pulse" />
            <div className="space-y-1.5">
              <div className="w-36 h-4 rounded bg-canvas animate-pulse" />
              <div className="w-16 h-3 rounded bg-canvas animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden lg:block w-24 h-10 rounded-control bg-canvas animate-pulse" />
            <div className="hidden lg:block w-24 h-10 rounded-control bg-accent-soft/60 animate-pulse" />
            <div className="w-28 h-10 rounded-control bg-accent/20 animate-pulse" />
          </div>
        </div>

        {/* 2-Pane Workspace Skeleton */}
        <div className="flex-1 flex min-h-0">
          <div className="hidden lg:flex flex-col w-[460px] xl:w-[500px] bg-surface border-r border-border-ui p-5 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="h-10 rounded-control bg-accent-soft/60 animate-pulse" />
              <div className="h-10 rounded-control bg-canvas animate-pulse" />
              <div className="h-10 rounded-control bg-canvas animate-pulse" />
            </div>
            <div className="w-40 h-7 rounded bg-canvas animate-pulse mt-2" />
            <div className="space-y-2.5">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-[54px] rounded-[12px] bg-canvas animate-pulse" />
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
            <div className="w-full max-w-[520px] aspect-[210/296.5] max-h-[75vh] bg-surface rounded-[6px] border border-border-ui shadow-sm p-8 space-y-4 animate-pulse">
              <div className="w-44 h-6 rounded bg-canvas mx-auto" />
              <div className="w-32 h-3.5 rounded bg-canvas mx-auto" />
              <div className="h-px bg-border-ui my-4" />
              <div className="space-y-2">
                <div className="w-28 h-3.5 rounded bg-canvas" />
                <div className="w-full h-3 rounded bg-canvas" />
                <div className="w-5/6 h-3 rounded bg-canvas" />
              </div>
              <div className="space-y-2 pt-3">
                <div className="w-32 h-3.5 rounded bg-canvas" />
                <div className="w-full h-3 rounded bg-canvas" />
                <div className="w-11/12 h-3 rounded bg-canvas" />
                <div className="w-4/5 h-3 rounded bg-canvas" />
              </div>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-border-ui text-[13px] font-medium text-ink-muted shadow-xs">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
              <span>Opening workspace…</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-canvas text-ink animate-editor-enter print:h-auto print:overflow-visible print:bg-white print:block">
      <SEO title={currentResume.title || 'Resume Editor'} noindex />
      <QuickStartTutorial
        resumeId={id}
        isNewResume={isNewResume}
        open={showTour}
        onClose={() => setShowTour(false)}
      />

      {/* Unified Top Editor Header (matches Web-* & Mobile-* Editor frames) */}
      <header className="bg-surface border-b border-border-ui px-3 sm:px-5 h-16 flex items-center justify-between gap-3 print:hidden sticky top-0 z-30 flex-shrink-0">
        {/* Left: Back + Editable Title + Unified Save Status + Desktop Undo/Redo */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="w-10 h-10 -ml-1 rounded-control flex items-center justify-center text-ink hover:bg-canvas transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Back to My resumes"
            title="Back to My resumes"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 max-w-[180px] sm:max-w-[260px]">
            {isEditingTitle ? (
              <input
                type="text"
                value={editedTitle}
                onChange={handleTitleChange}
                onBlur={commitTitle}
                onKeyDown={handleTitleKeyDown}
                autoFocus
                aria-label="Resume title"
                className="text-[15px] sm:text-[16px] font-bold text-ink border-b-2 border-accent focus:outline-none bg-transparent w-full"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                className="block w-full text-left truncate text-[15px] sm:text-[16px] font-bold text-ink hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                title="Click to rename resume"
              >
                {editedTitle || currentResume.title}
              </button>
            )}
            <div className="mt-0.5">
              <SaveStatusIndicator
                status={saveStatus}
                isSaving={isSaving}
                hasError={!!error}
                onRetry={saveStatus === 'error' || saveStatus === 'unsaved' ? handleRetrySave : undefined}
              />
            </div>
          </div>

          {/* Desktop Undo / Redo */}
          <div className="hidden lg:flex items-center gap-1 ml-4">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              aria-label="Undo"
              title={`Undo (${undoShortcut})`}
              className="w-10 h-10 rounded-control flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-canvas disabled:opacity-35 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Undo2 className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              aria-label="Redo"
              title={`Redo (${redoShortcut})`}
              className="w-10 h-10 rounded-control flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-canvas disabled:opacity-35 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Redo2 className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Right: Desktop Templates + Direct edit + Export PDF + More | Mobile Document Menu + Export PDF */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
          {/* Desktop Templates */}
          <Button
            data-tutorial="template-selector"
            variant="secondary"
            size="sm"
            onClick={() => setShowTemplateModal(true)}
            className="hidden lg:inline-flex min-h-[42px] px-4"
          >
            Templates
          </Button>

          {/* Desktop Direct Edit Toggle */}
          <button
            type="button"
            data-tutorial="direct-edit"
            onClick={() => setDirectEditEnabled((prev) => !prev)}
            aria-pressed={directEditEnabled}
            className={`hidden lg:inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-control text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              directEditEnabled
                ? 'bg-accent text-white'
                : 'bg-accent-soft text-accent hover:bg-[#E2DCFF]'
            }`}
            title="Toggle direct inline editing on the resume preview"
          >
            {directEditEnabled && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
            <span>Direct edit</span>
          </button>

          {/* Document Overflow Menu (Mobile Undo/Redo + Templates + Versions + Share + JSON + Quick tour) */}
          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              data-tutorial="document-menu"
              onClick={() => setShowMoreMenu((prev) => !prev)}
              aria-label="Document menu"
              aria-expanded={showMoreMenu}
              className="w-10 h-10 rounded-control flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              title="Document options"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-surface border border-border-ui rounded-card shadow-lg py-1.5 z-50">
                <div className="lg:hidden border-b border-border-ui pb-1 mb-1">
                  <button
                    type="button"
                    onClick={() => {
                      undo();
                      setShowMoreMenu(false);
                    }}
                    disabled={!canUndo}
                    className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-40 flex items-center gap-2.5"
                  >
                    <Undo2 className="w-4 h-4 text-ink-muted" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      redo();
                      setShowMoreMenu(false);
                    }}
                    disabled={!canRedo}
                    className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-40 flex items-center gap-2.5"
                  >
                    <Redo2 className="w-4 h-4 text-ink-muted" />
                    <span>Redo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setShowTemplateModal(true);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5"
                  >
                    <Layout className="w-4 h-4 text-ink-muted" />
                    <span>Templates</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    if (id) navigate(`/versions/${id}`);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5"
                >
                  <History className="w-4 h-4 text-ink-muted" />
                  <span>Version history</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    if (id) navigate(`/share/${id}`);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5"
                >
                  <Share2 className="w-4 h-4 text-ink-muted" />
                  <span>Share resume</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowDataModal(true);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5 border-t border-border-ui mt-1 pt-2.5"
                >
                  <Database className="w-4 h-4 text-ink-muted" />
                  <span>Import / Export JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setActiveSectionId(null);
                    setShowTour(true);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5 border-t border-border-ui mt-1 pt-2.5"
                >
                  <HelpCircle className="w-4 h-4 text-accent" />
                  <span>Quick tour</span>
                </button>
              </div>
            )}
          </div>

          {/* Primary Export PDF Action + Secondary Formats Menu */}
          <div className="relative" ref={exportMenuRef}>
            <div className="inline-flex items-stretch rounded-control overflow-hidden bg-accent">
              <button
                type="button"
                data-tutorial="export-button"
                onClick={() => handleExportOption('download')}
                disabled={isExporting}
                className="px-3.5 sm:px-4 min-h-[42px] text-[13px] sm:text-[14px] font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                {isExporting ? (
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Export PDF</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowExportMenu((prev) => !prev)}
                disabled={isExporting}
                aria-label="More export options"
                aria-expanded={showExportMenu}
                className="px-2 min-h-[42px] text-white/90 hover:text-white hover:bg-accent-hover border-l border-white/20 transition-colors"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {showExportMenu && !isExporting && (
              <div className="absolute right-0 mt-2 w-64 bg-surface border border-border-ui rounded-card shadow-lg py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => handleExportOption('download')}
                  className="w-full px-4 py-2.5 text-left hover:bg-canvas flex items-start gap-3 transition-colors"
                >
                  <Download className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">Download PDF</p>
                    <p className="text-[12px] text-ink-muted">Matches current preview</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportOption('print')}
                  className="w-full px-4 py-2.5 text-left hover:bg-canvas flex items-start gap-3 border-t border-border-ui transition-colors"
                >
                  <Printer className="w-4 h-4 text-ink-muted mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">Print / Save as PDF</p>
                    <p className="text-[12px] text-ink-muted">Opens browser print dialog</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu(false);
                    setShowDataModal(true);
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-canvas flex items-start gap-3 border-t border-border-ui transition-colors"
                >
                  <Database className="w-4 h-4 text-ink-muted mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">Export JSON backup</p>
                    <p className="text-[12px] text-ink-muted">Portable resume data</p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden print:overflow-visible print:block">
        {/* Left Panel (Desktop always visible; Mobile full-width when activeMode !== 'preview') */}
        <aside
          className={`${
            activeMode === 'preview' ? 'hidden lg:flex' : 'flex'
          } flex-col w-full lg:w-[460px] xl:w-[500px] bg-surface lg:border-r border-border-ui flex-shrink-0 min-h-0 print:hidden`}
        >
          {/* Desktop 3-Pill Mode Switcher (Preview is always visible on the right pane on desktop) */}
          <div className="hidden lg:grid grid-cols-3 gap-2 px-5 pt-4 pb-2 flex-shrink-0">
            {(
              [
                ['edit', 'Edit'],
                ['design', 'Design'],
                ['ats', 'ATS check'],
              ] as const
            ).map(([mode, label]) => {
              const desktopActiveMode: EditorMode =
                activeMode === 'preview' ? 'edit' : activeMode;
              return (
                <button
                  key={mode}
                  type="button"
                  data-tutorial={
                    mode === 'design'
                      ? 'design-tab'
                      : mode === 'ats'
                      ? 'ats-tab'
                      : 'edit-tab'
                  }
                  onClick={() => setActiveMode(mode)}
                  aria-pressed={desktopActiveMode === mode}
                  className={`min-h-[42px] rounded-control text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    desktopActiveMode === mode
                      ? 'bg-accent-soft text-accent'
                      : 'bg-canvas text-ink hover:bg-[#ECEFF7]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Panel Content (Edit kept mounted via CSS to preserve entry/cursor/scroll state!) */}
          <div className="flex-1 min-h-0 relative">
            <div
              className={
                activeMode === 'edit' || activeMode === 'preview' ? 'h-full' : 'hidden'
              }
            >
              <EditorSidebar
                activeSectionId={activeSectionId}
                onSelectSection={(secId) => {
                  setActiveSectionId(secId);
                  if (secId !== 'personal-info') setFocusField(null);
                }}
                focusField={focusField}
                activeExperienceIndex={activeExperienceIndex}
                onActiveExperienceIndexChange={setActiveExperienceIndex}
                focusSectionRequest={focusSectionRequest}
              />
            </div>

            {activeMode === 'design' && (
              <div className="h-full">
                <LayoutControls onOpenTemplates={() => setShowTemplateModal(true)} />
              </div>
            )}

            {activeMode === 'ats' && (
              <div className="h-full overflow-y-auto px-5 py-5 custom-scrollbar pb-24 lg:pb-8">
                <ATSScorePanel
                  validation={atsValidation}
                  onJumpToSection={handleJumpToSection}
                />
              </div>
            )}
          </div>
        </aside>

        {/* Right Live Preview Pane (Always visible on desktop; visible on mobile when Preview tab selected or when printing) */}
        <main
          data-tutorial="live-preview"
          className={`${
            activeMode === 'preview' ? 'flex' : 'hidden lg:flex'
          } flex-1 min-w-0 min-h-0 bg-canvas flex-col print:block print:bg-white print:overflow-visible`}
        >
          <PreviewContainer
            className="h-full w-full"
            showZoomControls={true}
            enableDirectEdit={true}
            directEditEnabled={directEditEnabled}
            onToggleDirectEdit={() => setDirectEditEnabled((prev) => !prev)}
            showInlineDirectEditToggle={true}
            onFocusSection={handleJumpToSection}
            activeSectionId={activeSectionId}
            isVisible={activeMode === 'preview'}
          />
        </main>
      </div>

      {/* Mobile Bottom 4-Tab Bar (matches Mobile-Sections/Personal-details/Experience/Design/ATS/Preview) */}
      <nav
        aria-label="Editor navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border-ui grid grid-cols-4 h-[64px] print:hidden"
      >
        {(
          [
            ['edit', 'Edit', Pencil],
            ['preview', 'Preview', FileText],
            ['design', 'Design', Sparkles],
            ['ats', 'ATS check', Check],
          ] as const
        ).map(([mode, label, Icon]) => {
          const isActive = activeMode === mode;
          return (
            <button
              key={mode}
              type="button"
              data-tutorial={
                mode === 'edit'
                  ? 'edit-tab'
                  : mode === 'preview'
                  ? 'preview-tab'
                  : mode === 'design'
                  ? 'design-tab-mobile'
                  : 'ats-tab-mobile'
              }
              onClick={() => setActiveMode(mode)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                isActive ? 'text-accent' : 'text-ink-subtle hover:text-ink'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[3px] bg-accent rounded-b-full" />
              )}
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[12px] font-semibold leading-none">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Controlled Templates Modal (renders live resume content + page count) */}
      <TemplateSelector
        resume={resume}
        currentTemplate={resume.template || 'professional'}
        onTemplateChange={(template) => dispatch({ type: 'SET_TEMPLATE', payload: template })}
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        hideTrigger
      />

      {/* Data Management Modal (JSON Import / Export & Reset) */}
      <Modal
        isOpen={showDataModal}
        onClose={() => setShowDataModal(false)}
        title="Import & export data"
        size="sm"
      >
        <DataManagement />
      </Modal>
    </div>
  );
};

export const EditorPage: React.FC = () => {
  return (
    <PDFExportProvider>
      <EditorPageContent />
    </PDFExportProvider>
  );
};
