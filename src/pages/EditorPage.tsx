/**
 * Resume Editor Page
 * Responsive workspace:
 * - Desktop (>= 1024px): Split pane with 4-mode left panel (Edit | Preview | Design | ATS check)
 *   + spacious auto-fit live preview canvas on the right.
 * - Mobile (< 1024px): Single full-screen mode per tab with fixed bottom tab bar and preserved
 *   active section, entry index, and scroll state across tab switches.
 */

import React, { useEffect, useLayoutEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { useResumeContext } from '../contexts/ResumeContext';
import { useToast } from '../contexts/ToastContext';
import { useUpgradePrompt } from '../contexts/UpgradePromptContext';
import { PDFExportProvider, usePDFExportContext } from '../contexts/PDFExportContext';
import { AppApiError, isUpgradeError } from '../utils/apiError';
import { presentError, resolveResumeFieldTarget } from '../utils/errorMessages';
import { EditorSidebar } from '../components/Editor/EditorSidebar';
import { ATSScorePanel } from '../components/Editor/ATSScorePanel';
import { PreviewContainer } from '../components/Preview/PreviewContainer';
import { LayoutControls } from '../components/Layout/LayoutControls';
import { DataManagement } from '../components/Layout/DataManagement';
import { Button } from '../components/UI/Button';
import { Modal } from '../components/UI/Modal';
import { SaveStatusIndicator } from '../components/UI/SaveStatusIndicator';
import { TemplateSelector } from '../components/UI/TemplateSelector';
import {
  backendResumeToEditorResume,
  frontendResumeToBackendContent,
} from '../utils/resumeConverter';
import { usePDFExport, formatExportFileName } from '../hooks/usePDFExport';
import { useReactToPrint } from 'react-to-print';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Download,
  RefreshCw,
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
  ShieldCheck,
  ChevronDown,
  HelpCircle,
  X,
} from 'lucide-react';
import { QuickStartTutorial } from '../components/Tutorial';
import { SEO } from '../components/common/SEO';

type EditorMode = 'edit' | 'preview' | 'design' | 'ats';

const VALID_MODES: EditorMode[] = ['edit', 'preview', 'design', 'ats'];
const SKELETON_A4_WIDTH_PX = 793.7;
const SKELETON_A4_HEIGHT_PX = 1120.6;

/**
 * Geometry-matched preview paper placeholder shown while a cold resume fetch is in flight.
 * Uses the exact same toolbar inset and auto-fit A4 paper scale as PreviewContainer so
 * swapping to the live preview causes zero layout shift.
 */
const EditorPreviewSkeleton: React.FC = () => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [paperSize, setPaperSize] = useState<{ width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const compute = () => {
      const el = viewportRef.current;
      if (!el || el.clientWidth === 0) return;
      const horizontalPadding = window.innerWidth < 640 ? 28 : 72;
      const availableWidth = Math.max(220, el.clientWidth - horizontalPadding);
      const rawPercent = Math.floor((availableWidth / SKELETON_A4_WIDTH_PX) * 100);
      const clamped = Math.max(35, Math.min(110, rawPercent));
      const scale = clamped / 100;
      setPaperSize({
        width: SKELETON_A4_WIDTH_PX * scale,
        height: SKELETON_A4_HEIGHT_PX * scale,
      });
    };

    compute();
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(compute);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col h-full w-full bg-canvas">
      {/* Matching top toolbar inset */}
      <div className="flex-shrink-0 px-4 sm:px-8 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
        <div className="h-[38px] flex items-center">
          <div className="w-24 h-4 rounded bg-border-ui/70 animate-pulse" />
        </div>
        <div className="w-[116px] h-[38px] rounded-control bg-surface border border-border-ui animate-pulse" />
      </div>

      {/* Matching top-aligned A4 paper frame */}
      <div ref={viewportRef} className="flex-1 w-full overflow-hidden pt-2 pb-24 lg:pb-10">
        <div className="flex justify-center px-3.5 sm:px-8">
          <div
            className="bg-white shadow-[0_6px_28px_rgba(24,33,57,0.08)] ring-1 ring-[#182139]/5 p-8 sm:p-10 space-y-5 overflow-hidden"
            style={
              paperSize
                ? { width: `${paperSize.width}px`, height: `${paperSize.height}px` }
                : { width: '100%', maxWidth: '675px', aspectRatio: '210 / 296.5' }
            }
          >
            <div className="space-y-2 pb-4 border-b border-border-ui/70 animate-pulse">
              <div className="w-48 h-6 rounded bg-canvas" />
              <div className="w-36 h-3.5 rounded bg-canvas" />
              <div className="w-64 h-3 rounded bg-canvas" />
            </div>
            <div className="space-y-2.5 animate-pulse">
              <div className="w-28 h-3.5 rounded bg-canvas" />
              <div className="w-full h-3 rounded bg-canvas" />
              <div className="w-5/6 h-3 rounded bg-canvas" />
            </div>
            <div className="space-y-2.5 pt-2 animate-pulse">
              <div className="w-36 h-3.5 rounded bg-canvas" />
              <div className="w-full h-3 rounded bg-canvas" />
              <div className="w-11/12 h-3 rounded bg-canvas" />
              <div className="w-4/5 h-3 rounded bg-canvas" />
            </div>
            <div className="space-y-2.5 pt-2 animate-pulse">
              <div className="w-32 h-3.5 rounded bg-canvas" />
              <div className="w-full h-3 rounded bg-canvas" />
              <div className="w-3/4 h-3 rounded bg-canvas" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EditorPageContent: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { showUpgradePrompt } = useUpgradePrompt();
  const justCreated = Boolean((location.state as { justCreated?: boolean } | null)?.justCreated);

  const {
    currentResume,
    resumes,
    loadResume,
    getCachedResume,
    hasFreshCache,
    updateResume,
    retrySave,
    isLoading,
    isSaving,
    saveStatus,
    error,
    lastError,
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
  const [dismissedSaveError, setDismissedSaveError] = useState<AppApiError | string | null>(null);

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
      toast.error('Failed to open the print dialog. Try Download PDF instead.', {
        title: 'Print failed',
      });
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
      toast.warning('Resume preview is not ready yet. Switch to Preview and try again.', {
        title: 'Preview not ready',
      });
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
  const [freshLoadedId, setFreshLoadedId] = useState<string | null>(() => {
    if (!id) return null;
    if (justCreated && currentResume?.id === id) return id;
    if (hasFreshCache(id)) return id;
    return null;
  });
  const lastTemplateRef = useRef(resume.template);

  // Resolve the active backend resume immediately when a fresh cache entry exists
  const activeBackendResume =
    (currentResume && currentResume.id === id ? currentResume : null) ||
    (id && hasFreshCache(id) ? getCachedResume(id) : null);

  // Best-effort title from dashboard list while a cold fetch is in flight
  const knownTitle =
    activeBackendResume?.title || resumes.find((r) => r.id === id)?.title || '';

  // Sync template changes to backend (only after the matching resume is hydrated)
  useEffect(() => {
    if (
      syncedIdRef.current === id &&
      resume.id === id &&
      lastTemplateRef.current !== resume.template
    ) {
      const previousTemplate = lastTemplateRef.current;
      lastTemplateRef.current = resume.template;
      if (currentResume && currentResume.id === id) {
        Promise.resolve(updateResume({ templateId: resume.template })).catch((err) => {
          if (isUpgradeError(err)) {
            lastTemplateRef.current = previousTemplate;
            dispatch({ type: 'SET_TEMPLATE', payload: previousTemplate });
            showUpgradePrompt(err);
          } else {
            toast.fromError(err, { fallbackMessage: 'Could not save template change.' });
          }
        });
      }
    }
  }, [resume.id, resume.template, currentResume, id, updateResume, dispatch, showUpgradePrompt, toast]);

  // Load resume on mount or route id change (reuses fresh prefetch cache or skips redundant GET after Create wizard)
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
    const isFreshCached = hasFreshCache(id);
    if (syncedIdRef.current !== id) {
      setActiveSectionId(null);
      setActiveExperienceIndex(0);
    }
    if (isFreshCached) {
      setFreshLoadedId(id);
    } else {
      syncedIdRef.current = null;
      setFreshLoadedId(null);
    }

    loadResume(id)
      .then(() => {
        if (active) setFreshLoadedId(id);
      })
      .catch(() => {
        // Error state is surfaced cleanly by ResumeBackendContext + Retry UI
      });
    return () => {
      active = false;
    };
  }, [id, loadResume, hasFreshCache]);

  // Hydrate backend resume into ResumeContext synchronously before paint to prevent sample-data flashes
  useLayoutEffect(() => {
    if (
      activeBackendResume &&
      activeBackendResume.id === id &&
      freshLoadedId === id &&
      syncedIdRef.current !== id
    ) {
      syncedIdRef.current = id;

      const createdAt = new Date(activeBackendResume.createdAt);
      const diffInSeconds = (Date.now() - createdAt.getTime()) / 1000;
      setIsNewResume(diffInSeconds < 30);

      const hydratedResume = backendResumeToEditorResume(activeBackendResume);
      lastTemplateRef.current = hydratedResume.template;

      dispatch({
        type: 'SET_RESUME',
        payload: hydratedResume,
      });
    }
  }, [activeBackendResume, id, freshLoadedId, dispatch]);

  useEffect(() => {
    if (activeBackendResume && activeBackendResume.id === id && !isEditingTitle) {
      setEditedTitle(activeBackendResume.title);
    }
  }, [activeBackendResume, id, isEditingTitle]);

  const handleManualSave = useCallback(async () => {
    if (!currentResume) return;
    setDismissedSaveError(null);
    try {
      await updateResume({
        title: editedTitle || currentResume.title,
        templateId: resume.template || 'professional',
        content: frontendResumeToBackendContent(resume),
      });
    } catch {
      // Surfaced cleanly via SaveStatusIndicator + Save Error Banner
    }
  }, [resume, currentResume, updateResume, editedTitle]);

  const handleRetrySave = useCallback(async () => {
    setDismissedSaveError(null);
    try {
      await retrySave();
    } catch {
      await handleManualSave();
    }
  }, [retrySave, handleManualSave]);

  // Global Cmd/Ctrl+S shortcut (blur active editor first so debounced edits flush cleanly)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        window.setTimeout(() => {
          void handleManualSave();
        }, 0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleManualSave]);

  // Warn before closing/reloading browser tab while changes are unsaved, saving, or failed
  useEffect(() => {
    const hasUnsaved =
      isSaving || saveStatus === 'saving' || saveStatus === 'error' || saveStatus === 'unsaved';
    if (!hasUnsaved) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isSaving, saveStatus]);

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

  const isResumeReady = Boolean(
    activeBackendResume &&
      activeBackendResume.id === id &&
      freshLoadedId === id &&
      resume.id === id
  );

  if (!isResumeReady) {
    if (error && !isLoading) {
      const presented = presentError(lastError || error);
      return (
        <div className="min-h-screen flex items-center justify-center bg-canvas p-4">
          <SEO title="Resume Editor" noindex />
          <div className="bg-surface rounded-card border border-border-ui p-6 max-w-md w-full text-center space-y-4">
            <h2 className="text-[18px] font-bold text-ink">{presented.title}</h2>
            <p className="text-[14px] text-ink-muted">{presented.message}</p>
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
                    loadResume(id, { force: true })
                      .then(() => setFreshLoadedId(id))
                      .catch(() => {});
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
      <div className="h-[100dvh] flex flex-col bg-canvas text-ink overflow-hidden">
        <SEO title={knownTitle || 'Resume Editor'} noindex />
        {/* Geometry-matched Top Header */}
        <header className="bg-surface border-b border-border-ui px-2.5 sm:px-5 h-16 flex items-center justify-between gap-1.5 sm:gap-3 flex-shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-3.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-10 h-10 -ml-1 rounded-control flex items-center justify-center text-ink hover:bg-canvas transition-colors flex-shrink-0"
              aria-label="Back to My resumes"
              title="Back to My resumes"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1 max-w-[180px] sm:max-w-[260px] overflow-hidden">
              {knownTitle ? (
                <p className="truncate text-[15px] sm:text-[16px] font-bold text-ink">
                  {knownTitle}
                </p>
              ) : (
                <div className="w-24 sm:w-36 h-4 rounded bg-canvas animate-pulse" />
              )}
              <p className="text-[12px] text-ink-muted mt-0.5">Loading…</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2.5 flex-shrink-0">
            <div className="hidden lg:block w-24 h-[42px] rounded-control bg-canvas animate-pulse" />
            <div className="w-10 h-10 rounded-control bg-canvas animate-pulse" />
            <div className="w-20 sm:w-32 h-[42px] rounded-control bg-accent/20 animate-pulse" />
          </div>
        </header>

        {/* Geometry-matched 2-Pane Workspace */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <aside className="hidden lg:flex flex-col w-[460px] xl:w-[500px] bg-surface border-r border-border-ui flex-shrink-0">
            <div className="grid grid-cols-3 gap-2 px-5 pt-4 pb-2 flex-shrink-0">
              <div className="h-[42px] rounded-control bg-accent-soft/60 animate-pulse" />
              <div className="h-[42px] rounded-control bg-canvas animate-pulse" />
              <div className="h-[42px] rounded-control bg-canvas animate-pulse" />
            </div>
            <div className="px-5 py-4 space-y-4">
              <div className="w-40 h-7 rounded bg-canvas animate-pulse" />
              <div className="space-y-2.5">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-[54px] rounded-[12px] bg-canvas animate-pulse" />
                ))}
              </div>
            </div>
          </aside>

          <main className="flex-1 min-w-0 min-h-0 bg-canvas flex flex-col">
            <EditorPreviewSkeleton />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] flex flex-col bg-canvas text-ink print:h-auto print:overflow-visible print:bg-white print:block">
      <SEO title={activeBackendResume!.title || 'Resume Editor'} noindex />
      <QuickStartTutorial
        resumeId={id}
        isNewResume={isNewResume}
        open={showTour}
        onClose={() => setShowTour(false)}
      />

      {/* Unified Top Editor Header (matches Web-* & Mobile-* Editor frames) */}
      <header className="bg-surface border-b border-border-ui px-2.5 sm:px-5 h-16 flex items-center justify-between gap-1.5 sm:gap-3 print:hidden sticky top-0 z-50 flex-shrink-0">
        {/* Left: Back + Editable Title + Unified Save Status + Desktop Undo/Redo */}
        <div className="flex items-center gap-1.5 sm:gap-3.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="w-10 h-10 -ml-1 rounded-control flex items-center justify-center text-ink hover:bg-canvas transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Back to My resumes"
            title="Back to My resumes"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1 sm:flex-none sm:max-w-[260px] overflow-hidden">
            {isEditingTitle ? (
              <input
                type="text"
                value={editedTitle}
                onChange={handleTitleChange}
                onBlur={commitTitle}
                onKeyDown={handleTitleKeyDown}
                autoFocus
                aria-label="Resume title"
                className="text-[16px] font-bold text-ink border-b-2 border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 rounded-t bg-transparent w-full"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                className="block w-full text-left truncate text-[15px] sm:text-[16px] font-bold text-ink hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                title="Click to rename resume"
              >
                {editedTitle || activeBackendResume!.title}
              </button>
            )}
            <div className="mt-0.5">
              <SaveStatusIndicator
                status={saveStatus}
                isSaving={isSaving}
                hasError={!!error}
                errorMessage={error}
                saveError={lastError}
                onRetry={saveStatus === 'error' || saveStatus === 'unsaved' ? handleRetrySave : undefined}
                onShowDetails={saveStatus === 'error' ? () => setDismissedSaveError(null) : undefined}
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

        {/* Right: Desktop Templates + Export PDF + More | Mobile Document Menu + Export PDF */}
        <div className="flex items-center gap-1 sm:gap-2.5 flex-shrink-0">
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
                    setActiveMode('edit');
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
                className="px-2.5 sm:px-4 min-h-[42px] text-[13px] sm:text-[14px] font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-75 inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
              >
                {isExporting ? (
                  <>
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin flex-shrink-0" />
                    <span className="hidden min-[380px]:inline">Exporting…</span>
                    <span className="min-[380px]:hidden">PDF…</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 min-[380px]:hidden flex-shrink-0" />
                    <span className="hidden min-[380px]:inline">Export PDF</span>
                    <span className="min-[380px]:hidden">PDF</span>
                  </>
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

      {/* Save Error Banner: surfaces the exact reason whenever saving fails */}
      {saveStatus === 'error' &&
        (lastError || error) &&
        dismissedSaveError !== (lastError || error) &&
        (() => {
          const activeSaveErr = lastError || error;
          const presented = presentError(activeSaveErr, {
            fallbackMessage: 'Your latest changes could not be saved to the server.',
          });
          const fieldItems = Object.entries(presented.fieldErrors).map(([field, msg]) => ({
            field,
            message: msg,
            target: resolveResumeFieldTarget(field),
          }));
          const singleTarget = fieldItems.length === 1 ? fieldItems[0].target : null;
          const isValidationErr = presented.code === 'VALIDATION_ERROR';

          return (
            <div
              role="alert"
              className="bg-danger-soft border-b border-danger/25 text-danger px-3 sm:px-5 py-2.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-3 print:hidden flex-shrink-0"
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1 text-[13px] leading-snug">
                  {fieldItems.length > 1 ? (
                    <>
                      <p className="font-semibold">
                        Couldn&apos;t save resume — please fix these fields:
                      </p>
                      <ul className="mt-1 space-y-1">
                        {fieldItems.map((item) => (
                          <li key={item.field} className="flex flex-wrap items-center gap-2">
                            <span>• {item.message}</span>
                            {item.target && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleJumpToSection(
                                    item.target!.sectionTarget,
                                    item.target!.field
                                  )
                                }
                                className="inline-flex items-center gap-0.5 font-semibold underline hover:opacity-80"
                              >
                                <span>Fix {item.target.label}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="break-words">
                      <span className="font-semibold">Couldn&apos;t save resume: </span>
                      <span>{fieldItems[0]?.message || presented.message}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end sm:justify-start gap-2 flex-shrink-0">
                {singleTarget && (
                  <button
                    type="button"
                    onClick={() =>
                      handleJumpToSection(singleTarget.sectionTarget, singleTarget.field)
                    }
                    className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-control bg-danger text-white text-[12px] font-semibold hover:opacity-90 transition-opacity"
                  >
                    <span>Fix {singleTarget.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {!isValidationErr && (
                  <button
                    type="button"
                    onClick={handleRetrySave}
                    className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-control bg-danger text-white text-[12px] font-semibold hover:opacity-90 transition-opacity"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDismissedSaveError(activeSaveErr)}
                  aria-label="Dismiss save error"
                  className="w-8 h-8 flex items-center justify-center rounded-control hover:bg-danger/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })()}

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
                  className={`min-h-[42px] px-2 rounded-control text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    desktopActiveMode === mode
                      ? 'bg-accent-soft text-accent'
                      : 'bg-canvas text-ink hover:bg-[#ECEFF7]'
                  }`}
                >
                  <span>{label}</span>
                  {mode === 'ats' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums leading-none ${
                        atsValidation.score >= 85
                          ? 'bg-success-soft text-success'
                          : atsValidation.score >= 65
                          ? 'bg-warning-soft text-warning'
                          : 'bg-danger-soft text-danger'
                      }`}
                    >
                      {atsValidation.score}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Panel Content (all tabs kept mounted via CSS to preserve entry/JD/in-flight AI state!) */}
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

            <div className={activeMode === 'design' ? 'h-full' : 'hidden'}>
              <LayoutControls onOpenTemplates={() => setShowTemplateModal(true)} />
            </div>

            <div
              className={
                activeMode === 'ats'
                  ? 'h-full overflow-y-auto overflow-x-hidden px-4 sm:px-5 py-4 sm:py-5 custom-scrollbar pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-8'
                  : 'hidden'
              }
            >
              <div className="max-w-2xl mx-auto w-full lg:max-w-none">
                <ATSScorePanel
                  validation={atsValidation}
                  resume={resume}
                  resumeId={id}
                  dispatch={dispatch}
                  onJumpToSection={handleJumpToSection}
                />
              </div>
            </div>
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
            onFocusSection={handleJumpToSection}
            activeSectionId={activeSectionId}
            isVisible={activeMode === 'preview'}
          />
        </main>
      </div>

      {/* Mobile Bottom 4-Tab Bar (matches Mobile-Sections/Personal-details/Experience/Design/ATS/Preview) */}
      <nav
        aria-label="Editor navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border-ui grid grid-cols-4 min-h-[64px] pb-[env(safe-area-inset-bottom)] print:hidden"
      >
        {(
          [
            ['edit', 'Edit', Pencil],
            ['preview', 'Preview', FileText],
            ['design', 'Design', Sparkles],
            ['ats', 'ATS check', ShieldCheck],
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
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[56px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                isActive ? 'text-accent' : 'text-ink-subtle hover:text-ink'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[3px] bg-accent rounded-b-full" />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon className="w-[18px] h-[18px]" />
                {mode === 'ats' && (
                  <span
                    className={`absolute -top-1.5 left-3.5 px-1 min-w-[18px] text-center rounded-full text-[9.5px] font-bold tabular-nums leading-[14px] ${
                      atsValidation.score >= 85
                        ? 'bg-success-soft text-success'
                        : atsValidation.score >= 65
                        ? 'bg-warning-soft text-warning'
                        : 'bg-danger-soft text-danger'
                    }`}
                  >
                    {atsValidation.score}
                  </span>
                )}
              </span>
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
