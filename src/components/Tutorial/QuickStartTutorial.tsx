import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  ListOrdered,
  Eye,
  MousePointerClick,
  Palette,
  LayoutGrid,
  ShieldCheck,
  Download,
} from 'lucide-react';
import { Button } from '../UI/Button';

interface TutorialStep {
  id: string;
  title: string;
  description: string;
  tip?: string;
  /** Ordered list of candidate selectors — first visible element (width & height > 0) wins */
  targetSelectors?: string[];
  preferredPosition?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  icon: React.ComponentType<{ className?: string }>;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to ResumeBuildr',
    description:
      'Take a quick 60-second walkthrough of the workspace so you can build, polish, and export an ATS-friendly resume effortlessly.',
    tip: 'Use arrow keys or click Next to step through — you can skip or replay anytime.',
    preferredPosition: 'center',
    icon: Sparkles,
  },
  {
    id: 'outline',
    title: 'Edit one section at a time',
    description:
      'Start from your Resume outline. Tap any section to edit without scrolling past unrelated fields, drag or use arrow keys to reorder, and use the ⋯ menu to hide, move, or remove with Undo.',
    tip: 'Use "Next section →" at the bottom of each form to step straight through your resume.',
    targetSelectors: ['[data-tutorial="resume-outline"]', '[data-tutorial="edit-tab"]'],
    preferredPosition: 'right',
    icon: ListOrdered,
  },
  {
    id: 'live-preview',
    title: 'Live A4 preview that follows you',
    description:
      'Every edit updates immediately on exact A4 paper. Clicking any section automatically scrolls and highlights it in the preview so you always know where you are.',
    tip: 'Use "− Fit +" to zoom or jump between pages on multi-page resumes.',
    targetSelectors: ['[data-tutorial="live-preview"]', '[data-tutorial="preview-tab"]'],
    preferredPosition: 'left',
    icon: Eye,
  },
  {
    id: 'direct-edit',
    title: 'Edit directly on the page like Canva',
    description:
      'Your resume preview is always editable. Click any heading, role, bullet, or date right on the page to edit in place—and hover any section, item, or bullet to add, reorder, or delete.',
    tip: 'Every canvas delete is instant and reversible with Undo (or ⌘Z / Ctrl+Z).',
    targetSelectors: ['[data-tutorial="canvas-edit-status"]', '[data-tutorial="live-preview"]', '[data-tutorial="preview-tab"]'],
    preferredPosition: 'bottom',
    icon: MousePointerClick,
  },
  {
    id: 'design',
    title: 'Dial in layout & margins',
    description:
      'Open Design to adjust typeface, text size, line spacing, and page margins with presets or the precision range adjuster—plus advanced typography and color controls.',
    tip: 'Unlink margins if you want independent top, right, bottom, and left spacing.',
    targetSelectors: ['[data-tutorial="design-tab"]', '[data-tutorial="design-tab-mobile"]'],
    preferredPosition: 'right',
    icon: Palette,
  },
  {
    id: 'templates',
    title: 'Compare templates with your content',
    description:
      'Preview Professional, Classic, Modern, Minimal, Academic, and Technical layouts rendered with your actual resume—and check page count before applying.',
    tip: 'Switching templates never deletes or alters your resume text.',
    targetSelectors: ['[data-tutorial="template-selector"]', '[data-tutorial="document-menu"]'],
    preferredPosition: 'bottom',
    icon: LayoutGrid,
  },
  {
    id: 'ats-check',
    title: 'Check ATS readiness & unlock AI review',
    description:
      'Instant checks verify formatting, structure, and completeness (40% of your score) with one-click Fix → links. Run AI analysis to unlock your full score with impact rewrites and job-description keyword matching (60%).',
    tip: 'Always run AI review against the target job description before applying.',
    targetSelectors: ['[data-tutorial="ats-tab"]', '[data-tutorial="ats-tab-mobile"]'],
    preferredPosition: 'right',
    icon: ShieldCheck,
  },
  {
    id: 'export-and-more',
    title: 'Autosave, Versions, Share & Export PDF',
    description:
      'Changes autosave automatically with local draft protection. Open the ⋯ menu for Version snapshots, Shareable recruiter links, and JSON backup—or click Export PDF to download.',
    tip: 'Exported PDFs match your live preview margin for margin, with zero watermarks.',
    targetSelectors: ['[data-tutorial="export-button"]'],
    preferredPosition: 'bottom',
    icon: Download,
  },
];

const TUTORIAL_STORAGE_KEY = 'resumeBuilder_tutorialCompleted';
const TUTORIAL_SKIP_KEY = 'resumeBuilder_tutorialSkipped';
const TUTORIAL_SHOWN_RESUMES_KEY = 'resumeBuilder_tutorialShownResumes';
export const TUTORIAL_FORCE_ONCE_KEY = 'resumeBuilder_forceTourOnce';

export interface QuickStartTutorialProps {
  onComplete?: () => void;
  onSkip?: () => void;
  /** Controlled open trigger (e.g., from Editor ⋯ menu -> Quick tour) */
  open?: boolean;
  onClose?: () => void;
  /** Force show tutorial even if completed */
  forceShow?: boolean;
  resumeId?: string;
  isNewResume?: boolean;
}

function findFirstVisibleTarget(selectors?: string[]): HTMLElement | null {
  if (!selectors || selectors.length === 0) return null;
  for (const selector of selectors) {
    const candidates = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden'
      ) {
        return el;
      }
    }
  }
  return null;
}

export const QuickStartTutorial: React.FC<QuickStartTutorialProps> = ({
  onComplete,
  onSkip,
  open,
  onClose,
  forceShow = false,
  resumeId,
  isNewResume = false,
}) => {
  const [internalVisible, setInternalVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [highlightRect, setHighlightRect] = useState<DOMRect | null>(null);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardSize, setCardSize] = useState({ width: 392, height: 310 });

  const isControlled = open !== undefined;
  const isVisible = isControlled ? open || internalVisible : internalVisible;

  const wasTutorialShownForResume = useCallback((id: string): boolean => {
    try {
      const raw = localStorage.getItem(TUTORIAL_SHOWN_RESUMES_KEY);
      if (!raw) return false;
      const ids = JSON.parse(raw) as string[];
      return ids.includes(id);
    } catch {
      return false;
    }
  }, []);

  const markTutorialShownForResume = useCallback((id: string) => {
    try {
      const raw = localStorage.getItem(TUTORIAL_SHOWN_RESUMES_KEY);
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      if (!ids.includes(id)) {
        ids.push(id);
        localStorage.setItem(TUTORIAL_SHOWN_RESUMES_KEY, JSON.stringify(ids));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Reset to step 0 whenever opened programmatically
  useEffect(() => {
    if (open) {
      setCurrentStep(0);
    }
  }, [open]);

  // Auto-launch logic (forceOnce flag from Replay Tour, forceShow, or brand-new resume)
  useEffect(() => {
    const forceOnce = localStorage.getItem(TUTORIAL_FORCE_ONCE_KEY) === 'true';
    if (forceOnce) {
      localStorage.removeItem(TUTORIAL_FORCE_ONCE_KEY);
      setCurrentStep(0);
      const timer = setTimeout(() => setInternalVisible(true), 350);
      return () => clearTimeout(timer);
    }

    if (forceShow) {
      setCurrentStep(0);
      const timer = setTimeout(() => setInternalVisible(true), 350);
      return () => clearTimeout(timer);
    }

    const hasCompletedGlobally = localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'true';
    const hasSkippedGlobally = localStorage.getItem(TUTORIAL_SKIP_KEY) === 'true';
    if (hasCompletedGlobally || hasSkippedGlobally) return;

    if (isNewResume && resumeId && !wasTutorialShownForResume(resumeId)) {
      const timer = setTimeout(() => {
        setCurrentStep(0);
        setInternalVisible(true);
        markTutorialShownForResume(resumeId);
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [forceShow, resumeId, isNewResume, wasTutorialShownForResume, markTutorialShownForResume]);

  // Measure target rect & stay locked on resize/scroll
  const updateTargetRect = useCallback(() => {
    if (!isVisible) return;
    const step = TUTORIAL_STEPS[currentStep];
    const targetEl = findFirstVisibleTarget(step.targetSelectors);

    if (!targetEl) {
      setHighlightRect(null);
      return;
    }

    const rect = targetEl.getBoundingClientRect();
    // Clamp spotlight rect inside viewport so oversized containers (like live preview) look clean
    const pad = 6;
    const clampedLeft = Math.max(pad, rect.left);
    const clampedTop = Math.max(pad, rect.top);
    const clampedRight = Math.min(window.innerWidth - pad, rect.right);
    const clampedBottom = Math.min(window.innerHeight - pad, rect.bottom);

    if (clampedRight - clampedLeft > 8 && clampedBottom - clampedTop > 8) {
      setHighlightRect(
        new DOMRect(
          clampedLeft,
          clampedTop,
          clampedRight - clampedLeft,
          clampedBottom - clampedTop
        )
      );
    } else {
      setHighlightRect(null);
    }
  }, [currentStep, isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    const raf = requestAnimationFrame(updateTargetRect);
    const handleRelayout = () => requestAnimationFrame(updateTargetRect);

    window.addEventListener('resize', handleRelayout);
    window.addEventListener('scroll', handleRelayout, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleRelayout);
      window.removeEventListener('scroll', handleRelayout, true);
    };
  }, [isVisible, currentStep, updateTargetRect]);

  // Measure card dimensions for accurate edge clamping
  useEffect(() => {
    if (!isVisible || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCardSize({ width: rect.width, height: rect.height });
    }
  }, [isVisible, currentStep]);

  const closeTour = useCallback(() => {
    setInternalVisible(false);
    onClose?.();
  }, [onClose]);

  const handleComplete = useCallback(() => {
    if (dontShowAgain) {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    }
    closeTour();
    onComplete?.();
  }, [dontShowAgain, closeTour, onComplete]);

  const handleSkip = useCallback(() => {
    if (dontShowAgain) {
      localStorage.setItem(TUTORIAL_SKIP_KEY, 'true');
    }
    closeTour();
    onSkip?.();
  }, [dontShowAgain, closeTour, onSkip]);

  const handleNext = useCallback(() => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleComplete();
    }
  }, [currentStep, handleComplete]);

  const handlePrevious = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  // Keyboard navigation (Esc, ArrowRight, ArrowLeft)
  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevious();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, handleSkip, handleNext, handlePrevious]);

  const computeCardStyle = useCallback((): React.CSSProperties => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const margin = 16;
    const gap = 16;
    const width = Math.min(400, vw - margin * 2);
    const height = cardSize.height || 310;

    // Centered when no spotlight target
    if (!highlightRect) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: `${width}px`,
      };
    }

    // Mobile & Tablet layout (< 1024px matches EditorPage lg breakpoint): place cleanly opposite the highlighted target
    if (vw < 1024) {
      const clampedHeight = Math.min(height, vh - margin * 2);
      const targetMidY = highlightRect.top + highlightRect.height / 2;
      const placeNearTop = targetMidY > vh * 0.55;
      const top = placeNearTop
        ? Math.max(margin, Math.min(highlightRect.top - clampedHeight - gap, 84))
        : Math.min(vh - clampedHeight - margin, Math.max(highlightRect.bottom + gap, 84));
      return {
        top: `${Math.max(margin, top)}px`,
        left: '50%',
        transform: 'translateX(-50%)',
        width: `${width}px`,
      };
    }

    const step = TUTORIAL_STEPS[currentStep];
    const order: Array<'right' | 'left' | 'bottom' | 'top'> = (() => {
      switch (step.preferredPosition) {
        case 'right':
          return ['right', 'bottom', 'left', 'top'];
        case 'left':
          return ['left', 'bottom', 'right', 'top'];
        case 'top':
          return ['top', 'bottom', 'right', 'left'];
        case 'bottom':
        default:
          return ['bottom', 'left', 'right', 'top'];
      }
    })();

    const clampX = (x: number) => Math.max(margin, Math.min(vw - width - margin, x));
    const clampY = (y: number) => Math.max(margin, Math.min(vh - height - margin, y));

    for (const side of order) {
      if (side === 'right' && highlightRect.right + gap + width <= vw - margin) {
        return {
          left: `${highlightRect.right + gap}px`,
          top: `${clampY(highlightRect.top + highlightRect.height / 2 - height / 2)}px`,
          width: `${width}px`,
        };
      }
      if (side === 'left' && highlightRect.left - gap - width >= margin) {
        return {
          left: `${highlightRect.left - gap - width}px`,
          top: `${clampY(highlightRect.top + highlightRect.height / 2 - height / 2)}px`,
          width: `${width}px`,
        };
      }
      if (side === 'bottom' && highlightRect.bottom + gap + height <= vh - margin) {
        return {
          left: `${clampX(highlightRect.left + highlightRect.width / 2 - width / 2)}px`,
          top: `${highlightRect.bottom + gap}px`,
          width: `${width}px`,
        };
      }
      if (side === 'top' && highlightRect.top - gap - height >= margin) {
        return {
          left: `${clampX(highlightRect.left + highlightRect.width / 2 - width / 2)}px`,
          top: `${highlightRect.top - gap - height}px`,
          width: `${width}px`,
        };
      }
    }

    return {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: `${width}px`,
    };
  }, [highlightRect, currentStep, cardSize.height]);

  if (!isVisible) return null;

  const step = TUTORIAL_STEPS[currentStep];
  const StepIcon = step.icon;
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === TUTORIAL_STEPS.length - 1;
  const progressPercent = Math.round(((currentStep + 1) / TUTORIAL_STEPS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-[100] print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick tour: ${step.title}`}
    >
      {/* Clean single-layer backdrop: clear cutout when spotlighting, soft blur when centered */}
      {highlightRect ? (
        <>
          <div className="fixed inset-0" onClick={handleSkip} />
          <div
            className="fixed rounded-[12px] pointer-events-none transition-all duration-300 ease-out"
            style={{
              top: `${highlightRect.top - 4}px`,
              left: `${highlightRect.left - 4}px`,
              width: `${highlightRect.width + 8}px`,
              height: `${highlightRect.height + 8}px`,
              boxShadow:
                '0 0 0 9999px rgba(24, 33, 57, 0.56), 0 0 0 3px #5742CE, 0 0 0 7px rgba(87, 66, 206, 0.25)',
            }}
          />
        </>
      ) : (
        <div
          className="fixed inset-0 bg-ink/50 backdrop-blur-[2px] transition-opacity"
          onClick={handleSkip}
        />
      )}

      {/* Tour Card */}
      <div
        ref={cardRef}
        className="fixed z-[110] bg-surface border border-border-ui rounded-card shadow-[0_20px_50px_rgba(24,33,57,0.22)] p-4 sm:p-6 max-h-[calc(100dvh-32px)] overflow-y-auto transition-all duration-300 ease-out"
        style={computeCardStyle()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top row: Icon + Step counter + Close */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center flex-shrink-0">
              <StepIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-accent">
                Step {currentStep + 1} of {TUTORIAL_STEPS.length}
              </p>
              <h3 className="text-[18px] font-bold text-ink leading-snug">
                {step.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            aria-label="Close tour"
            className="w-9 h-9 -mt-1 -mr-1.5 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Thin progress track */}
        <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-accent rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Body */}
        <p className="text-[14px] leading-relaxed text-ink-muted mb-3.5">
          {step.description}
        </p>

        {step.tip && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-control bg-accent-soft/70 border border-accent-border/20 mb-4">
            <Check className="w-4 h-4 text-accent stroke-[2.5] flex-shrink-0 mt-0.5" />
            <p className="text-[13px] font-medium text-ink leading-snug">
              {step.tip}
            </p>
          </div>
        )}

        {/* Interactive Step Dots */}
        <div className="flex items-center flex-wrap mb-4">
          {TUTORIAL_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentStep(idx)}
              aria-label={`Go to step ${idx + 1}: ${s.title}`}
              className="min-h-[32px] px-1 inline-flex items-center justify-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              <span
                className={`h-2 rounded-full transition-all duration-200 ${
                  idx === currentStep
                    ? 'w-6 bg-accent'
                    : idx < currentStep
                    ? 'w-2 bg-accent/45 group-hover:bg-accent/70'
                    : 'w-2 bg-border-ui-strong group-hover:bg-ink-muted'
                }`}
              />
            </button>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-border-ui">
          {isFirstStep ? (
            <Button variant="ghost" size="sm" onClick={handleSkip}>
              Skip tour
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={handlePrevious}>
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Back
            </Button>
          )}

          <div className="flex items-center gap-2">
            {!isFirstStep && !isLastStep && (
              <Button variant="ghost" size="sm" onClick={handleSkip}>
                Skip
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={handleNext}>
              <span>{isLastStep ? 'Done' : 'Next'}</span>
              {isLastStep ? (
                <Check className="w-3.5 h-3.5 ml-1.5" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              )}
            </Button>
          </div>
        </div>

        {/* Don't show automatically again */}
        <label className="mt-3 pt-2.5 border-t border-border-ui min-h-[36px] flex items-center gap-2.5 text-[12px] text-ink-muted cursor-pointer select-none">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
            className="w-4 h-4 rounded border-border-ui-strong text-accent focus:ring-accent flex-shrink-0"
          />
          <span>Don&apos;t show automatically for new resumes</span>
        </label>
      </div>
    </div>
  );
};

/**
 * Hook to schedule a replay of the interactive Editor walkthrough
 */
export const useReplayTutorial = () => {
  const replayTutorial = useCallback(() => {
    try {
      localStorage.removeItem(TUTORIAL_STORAGE_KEY);
      localStorage.removeItem(TUTORIAL_SKIP_KEY);
      localStorage.removeItem(TUTORIAL_SHOWN_RESUMES_KEY);
      localStorage.setItem(TUTORIAL_FORCE_ONCE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  }, []);

  return { replayTutorial };
};
