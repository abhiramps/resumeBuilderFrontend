import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import { ResumePreview } from "./ResumePreview";
import { useResumeContext } from "../../contexts/ResumeContext";
import { usePDFExportContext } from "../../contexts/PDFExportContext";
import { useResumePagination } from "../../hooks/useResumePagination";
import { Minus, Plus, ChevronLeft, ChevronRight, X } from "lucide-react";
import { CanvasEditProvider, useCanvasEdit } from "../../contexts/CanvasEditContext";
import { CanvasEditHintPill, CanvasMobileActionBar, CanvasUndoToast } from "./canvas";

export interface PreviewContainerProps {
  className?: string;
  showZoomControls?: boolean;
  showPrintMode?: boolean;
  /** Always-editable Canva-style direct editing on the resume preview */
  enableDirectEdit?: boolean;
  onFocusSection?: (sectionTarget: string) => void;
  /** Currently active section being edited ('personal-info' | section.id | null) for scroll & highlight */
  activeSectionId?: string | null;
  /** True when the preview pane becomes visible (e.g. switching to Preview tab on mobile) */
  isVisible?: boolean;
  /** Optional callback whenever computed page count changes */
  onPageCountChange?: (count: number) => void;
}

// Standard A4 pixel dimensions at 96 DPI (210mm x 296.5mm)
const A4_WIDTH_PX = 793.7;
const A4_HEIGHT_PX = 1120.6;
const PAGE_GAP_PX = 28;
const ZOOM_LEVELS = [35, 45, 55, 65, 75, 85, 100, 115, 130, 150];
const CANVAS_TIP_DISMISSED_KEY = "resumeBuilder_canvasTipDismissed";

const ToolbarCanvasStatus: React.FC = () => {
  const editCtx = useCanvasEdit();
  if (!editCtx?.enabled) return null;
  return (
    <CanvasEditHintPill
      isEditingField={editCtx.isEditingField}
      activeFieldLabel={editCtx.activeFieldLabel}
    />
  );
};

const CanvasBackdropDeselector: React.FC<{
  viewportRef: React.RefObject<HTMLDivElement>;
  onScroll: () => void;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
  children: React.ReactNode;
}> = ({ viewportRef, onScroll, onTouchStart, onTouchMove, onTouchEnd, children }) => {
  const editCtx = useCanvasEdit();
  return (
    <div
      ref={viewportRef}
      onScroll={onScroll}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onClick={() => editCtx?.setSelectedTarget(null)}
      className="preview-area touch-pan-x touch-pan-y flex-1 w-full overflow-auto custom-scrollbar pt-2 pb-44 lg:pb-10 print:bg-white print:p-0 print:overflow-visible print:pb-0"
    >
      {children}
    </div>
  );
};

/**
 * Preview Container Component
 * - Always-editable Canva-style A4 canvas when enableDirectEdit is true
 * - Clean top toolbar inset with live blinking-caret status pill & zoom controls
 * - Auto-fit width recalculation via ResizeObserver
 * - Touch pinch-to-zoom support without altering PDF font sizes
 * - Page jump navigation for multi-page resumes
 */
export const PreviewContainer: React.FC<PreviewContainerProps> = ({
  className = "",
  showZoomControls = true,
  enableDirectEdit = false,
  onFocusSection,
  activeSectionId = null,
  isVisible = true,
  onPageCountChange,
}) => {
  const { resume } = useResumeContext();
  const { previewRef, zoom, setZoom } = usePDFExportContext();

  const [showCanvasTip, setShowCanvasTip] = useState<boolean>(() => {
    if (!enableDirectEdit || typeof window === "undefined") return false;
    try {
      return localStorage.getItem(CANVAS_TIP_DISMISSED_KEY) !== "true";
    } catch {
      return false;
    }
  });

  const dismissCanvasTip = useCallback(() => {
    setShowCanvasTip(false);
    try {
      localStorage.setItem(CANVAS_TIP_DISMISSED_KEY, "true");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const [isEditingCanvasField, setIsEditingCanvasField] = useState(false);

  const { paginatedResumes, isCalculating } = useResumePagination(resume, {
    paused: isEditingCanvasField,
  });

  const isCanvasEditable = enableDirectEdit;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(85);

  const [isAutoFit, setIsAutoFit] = useState(true);
  const [autoFitZoom, setAutoFitZoom] = useState(85);
  const [hasMeasuredViewport, setHasMeasuredViewport] = useState(false);
  const [enableZoomTransition, setEnableZoomTransition] = useState(false);
  const [isPinching, setIsPinching] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const pageCount = Math.max(1, paginatedResumes.length);

  useEffect(() => {
    onPageCountChange?.(pageCount);
    setCurrentPage((p) => Math.min(p, pageCount));
  }, [pageCount, onPageCountChange]);

  const computeAutoFit = useCallback(() => {
    const el = viewportRef.current;
    if (!el || el.clientWidth === 0) return;
    const horizontalPadding = window.innerWidth < 640 ? 28 : 72;
    const availableWidth = Math.max(220, el.clientWidth - horizontalPadding);
    const rawPercent = Math.floor((availableWidth / A4_WIDTH_PX) * 100);
    const clamped = Math.max(35, Math.min(110, rawPercent));
    setAutoFitZoom(clamped);
    if (isAutoFit) {
      setZoom(clamped);
    }
    setHasMeasuredViewport(true);
  }, [isAutoFit, setZoom]);

  // Measure initial auto-fit scale synchronously before paint to prevent a visible zoom bounce
  useLayoutEffect(() => {
    computeAutoFit();
  }, [computeAutoFit, isVisible]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      computeAutoFit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [computeAutoFit]);

  // Enable smooth zoom transitions only after the first measured frame has painted
  useEffect(() => {
    if (!hasMeasuredViewport || enableZoomTransition) return;
    const rafId = requestAnimationFrame(() => {
      setEnableZoomTransition(true);
    });
    return () => cancelAnimationFrame(rafId);
  }, [hasMeasuredViewport, enableZoomTransition]);

  const lastScrolledTargetRef = useRef<string | null>(null);

  // Ensure initial scroll starts cleanly at top so candidate name is never clipped
  useEffect(() => {
    lastScrolledTargetRef.current = null;
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }
  }, [resume.id]);

  // Smoothly scroll & briefly pulse when the user selects a section in the sidebar
  useEffect(() => {
    const root = previewRef.current;
    const viewport = viewportRef.current;
    if (!root) return;

    root
      .querySelectorAll(".preview-section-active, .preview-section-pulse")
      .forEach((node) => {
        node.classList.remove("preview-section-active", "preview-section-pulse");
      });

    if (!activeSectionId) {
      lastScrolledTargetRef.current = null;
      return;
    }

    const scrollKey = `${activeSectionId}::${isVisible ? "visible" : "split"}`;
    const shouldScrollAndPulse = lastScrolledTargetRef.current !== scrollKey;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let pulseTimeoutId: ReturnType<typeof setTimeout> | null = null;

    rafId = requestAnimationFrame(() => {
      const currentRoot = previewRef.current;
      if (!currentRoot) return;

      let matches: HTMLElement[] = [];
      if (activeSectionId === "personal-info") {
        const headerEl = currentRoot.querySelector("header") as HTMLElement | null;
        if (headerEl) matches = [headerEl];
      } else {
        const safeId =
          typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape(activeSectionId)
            : activeSectionId.replace(/"/g, '\\"');
        matches = Array.from(
          currentRoot.querySelectorAll(`[data-section-id="${safeId}"]`)
        ) as HTMLElement[];
      }

      if (matches.length === 0) return;

      matches.forEach((el) => {
        el.classList.add("preview-section-active");
        if (shouldScrollAndPulse && !prefersReducedMotion) {
          void el.offsetWidth;
          el.classList.add("preview-section-pulse");
        }
      });

      if (shouldScrollAndPulse && viewport && viewport.clientHeight > 0) {
        lastScrolledTargetRef.current = scrollKey;
        if (activeSectionId === "personal-info") {
          viewport.scrollTo({
            top: 0,
            behavior: prefersReducedMotion ? "auto" : "smooth",
          });
        } else {
          const firstEl = matches[0];
          const viewportRect = viewport.getBoundingClientRect();
          const targetRect = firstEl.getBoundingClientRect();
          const topInset = Math.min(72, viewportRect.height * 0.14);
          const desiredTop =
            viewport.scrollTop + (targetRect.top - viewportRect.top) - topInset;

          viewport.scrollTo({
            top: Math.max(0, desiredTop),
            behavior: prefersReducedMotion ? "auto" : "smooth",
          });
        }
      }

      if (shouldScrollAndPulse && !prefersReducedMotion) {
        pulseTimeoutId = setTimeout(() => {
          matches.forEach((el) => el.classList.remove("preview-section-pulse"));
        }, 1250);
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (pulseTimeoutId) clearTimeout(pulseTimeoutId);
    };
  }, [activeSectionId, isVisible, paginatedResumes, previewRef]);

  const effectiveZoom = isAutoFit ? autoFitZoom : zoom;
  const scale = effectiveZoom / 100;

  const scaledWidth = A4_WIDTH_PX * scale;
  const unscaledHeight = pageCount * A4_HEIGHT_PX + (pageCount - 1) * PAGE_GAP_PX;
  const scaledHeight = unscaledHeight * scale;

  const handleManualZoom = (newZoom: number) => {
    const clamped = Math.max(35, Math.min(150, Math.round(newZoom)));
    setIsAutoFit(false);
    setZoom(clamped);
  };

  const zoomIn = () => {
    const next = ZOOM_LEVELS.find((level) => level > effectiveZoom);
    handleManualZoom(next ?? ZOOM_LEVELS[ZOOM_LEVELS.length - 1]);
  };

  const zoomOut = () => {
    const prev = [...ZOOM_LEVELS].reverse().find((level) => level < effectiveZoom);
    handleManualZoom(prev ?? ZOOM_LEVELS[0]);
  };

  const enableAutoFit = () => {
    setIsAutoFit(true);
    setZoom(autoFitZoom);
  };

  const jumpToPage = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(pageCount, targetPage));
    setCurrentPage(clamped);
    const viewport = viewportRef.current;
    if (!viewport) return;
    const offsetTop = (clamped - 1) * (A4_HEIGHT_PX + PAGE_GAP_PX) * scale;
    viewport.scrollTo({ top: offsetTop, behavior: "smooth" });
  };

  const handleScroll = () => {
    const viewport = viewportRef.current;
    if (!viewport || pageCount <= 1) return;
    const pageStride = (A4_HEIGHT_PX + PAGE_GAP_PX) * scale;
    if (pageStride <= 0) return;
    const estimated = Math.floor((viewport.scrollTop + pageStride * 0.35) / pageStride) + 1;
    setCurrentPage(Math.max(1, Math.min(pageCount, estimated)));
  };

  // Pinch-to-zoom handlers for touchscreens (disable CSS transition while actively pinching for 60fps feel)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistanceRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = effectiveZoom;
      setIsPinching(true);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistanceRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const currentDist = Math.hypot(dx, dy);
      const ratio = currentDist / pinchStartDistanceRef.current;
      handleManualZoom(pinchStartZoomRef.current * ratio);
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistanceRef.current = null;
    setIsPinching(false);
  };

  const isReadableMobileZoom = !isAutoFit && effectiveZoom >= 80;
  const handleToggleReadableZoom = () => {
    if (isReadableMobileZoom) {
      enableAutoFit();
    } else {
      handleManualZoom(85);
    }
  };

  const zoomWrapperStyle = {
    transform: `scale(${scale})`,
    transformOrigin: "top left",
    width: `${A4_WIDTH_PX}px`,
    transition: enableZoomTransition && !isPinching ? "transform 0.15s ease-out" : "none",
    "--canvas-scale": String(scale),
  } as React.CSSProperties;

  return (
    <CanvasEditProvider
      enabled={isCanvasEditable}
      canvasScale={scale}
      onFocusSection={onFocusSection}
      onFirstCanvasInteraction={dismissCanvasTip}
      onEditingFieldChange={setIsEditingCanvasField}
    >
      <div className={`preview-container relative flex flex-col h-full bg-canvas ${className}`}>
        {/* Clean Inset Top Toolbar (compact on 360px phones so multi-page controls never wrap) */}
        {showZoomControls && (
          <div className="flex-shrink-0 px-3 sm:px-8 pt-3 sm:pt-3.5 pb-2 sm:pb-2.5 flex items-center justify-between gap-1.5 sm:gap-2 print:hidden">
            {/* Page indicator + jump arrows */}
            <div className="inline-flex items-center gap-1 sm:gap-1.5 text-[12.5px] sm:text-[13px] font-medium text-ink-muted whitespace-nowrap">
              <span className="hidden sm:inline">
                Page {currentPage} of {pageCount}
              </span>
              <span className="sm:hidden">
                {currentPage}/{pageCount}
              </span>
              {pageCount > 1 && (
                <div className="inline-flex items-center sm:ml-1">
                  <button
                    type="button"
                    onClick={() => jumpToPage(currentPage - 1)}
                    disabled={currentPage <= 1}
                    aria-label="Previous page"
                    className="w-7 h-7 rounded-control flex items-center justify-center hover:bg-surface disabled:opacity-35 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToPage(currentPage + 1)}
                    disabled={currentPage >= pageCount}
                    aria-label="Next page"
                    className="w-7 h-7 rounded-control flex items-center justify-center hover:bg-surface disabled:opacity-35 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
              {isCalculating && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse ml-1"
                  title="Updating pagination"
                />
              )}
            </div>

            {/* Center/Right: Live Blinking-Caret Canvas Status Pill + Zoom Pill */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <ToolbarCanvasStatus />

              <div className="inline-flex items-center bg-surface border border-border-ui rounded-control px-0.5 sm:px-1 min-h-[36px] sm:min-h-[38px] flex-shrink-0">
                <button
                  type="button"
                  onClick={zoomOut}
                  disabled={effectiveZoom <= ZOOM_LEVELS[0]}
                  aria-label="Zoom out"
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-[7px] flex items-center justify-center text-ink hover:bg-canvas disabled:opacity-35 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={enableAutoFit}
                  className="px-2 sm:px-2.5 h-7 sm:h-8 rounded-[7px] text-[12.5px] sm:text-[13px] font-semibold text-ink hover:bg-canvas transition-colors"
                  title="Fit paper to available width"
                >
                  {isAutoFit ? "Fit" : `${effectiveZoom}%`}
                </button>

                <button
                  type="button"
                  onClick={zoomIn}
                  disabled={effectiveZoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
                  aria-label="Zoom in"
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-[7px] flex items-center justify-center text-ink hover:bg-canvas disabled:opacity-35 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Preview Canvas */}
        <CanvasBackdropDeselector
          viewportRef={viewportRef}
          onScroll={handleScroll}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* First-visit subtle Canva discoverability banner (concise single line on mobile) */}
          {isCanvasEditable && showCanvasTip && (
            <div
              data-canvas-ui="true"
              className="flex justify-center px-3 sm:px-4 mb-2.5 print:hidden"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-accent/25 shadow-[0_2px_10px_rgba(87,66,206,0.08)] text-[12px] text-ink-subtle">
                <span className="canvas-live-caret canvas-live-caret-active" aria-hidden="true" />
                <span className="hidden sm:inline">
                  <strong className="font-semibold text-ink">Direct canvas editor:</strong> click any text or date to type, or hover sections &amp; bullets to add or delete.
                </span>
                <span className="sm:hidden">
                  <strong className="font-semibold text-ink">Tap any text or date</strong> to edit directly
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissCanvasTip();
                  }}
                  aria-label="Dismiss tip"
                  className="w-5 h-5 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors flex-shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          <div className="preview-wrapper min-w-fit flex justify-center px-3.5 sm:px-8 print:block print:px-0">
            <div
              className="print:w-auto print:h-auto"
              style={{
                width: `${scaledWidth}px`,
                height: `${scaledHeight}px`,
                position: "relative",
              }}
            >
              <div className="preview-zoom-wrapper" style={zoomWrapperStyle}>
                <div
                  ref={previewRef}
                  className="print-wrapper animate-preview-reveal flex flex-col items-center print:block"
                  style={{ gap: `${PAGE_GAP_PX}px` }}
                >
                  {paginatedResumes.map((pageResume, i) => (
                    <div
                      key={i}
                      ref={(el) => {
                        pageRefs.current[i] = el;
                      }}
                      className="resume-page bg-white shadow-[0_6px_28px_rgba(24,33,57,0.08)] ring-1 ring-[#182139]/5 print:shadow-none print:ring-0 print:m-0"
                      style={{
                        width: "210mm",
                        height: "296.5mm",
                        position: "relative",
                        overflow: isCanvasEditable ? "visible" : "hidden",
                        padding: `${resume.layout.pageMargins.top}in ${resume.layout.pageMargins.right}in ${resume.layout.pageMargins.bottom}in ${resume.layout.pageMargins.left}in`,
                        pageBreakAfter: i < paginatedResumes.length - 1 ? "always" : "auto",
                      }}
                    >
                      <ResumePreview
                        resume={pageResume}
                        printMode={true}
                        className="h-full w-full"
                        hideHeader={i > 0}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </CanvasBackdropDeselector>

        {/* Canva-style Mobile & Tablet Contextual Action Bar (< 1024px) */}
        <CanvasMobileActionBar
          isReadableZoom={isReadableMobileZoom}
          onToggleReadableZoom={handleToggleReadableZoom}
        />

        {/* Floating Undo Toast for instant reversible canvas deletes */}
        <CanvasUndoToast />
      </div>
    </CanvasEditProvider>
  );
};

export default PreviewContainer;
