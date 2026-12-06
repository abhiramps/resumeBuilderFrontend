import React, { useEffect, useRef, useState, useCallback } from "react";
import { ResumePreview } from "./ResumePreview";
import { useResumeContext } from "../../contexts/ResumeContext";
import { usePDFExportContext } from "../../contexts/PDFExportContext";
import { useResumePagination } from "../../hooks/useResumePagination";
import { ZoomIn, ZoomOut, Maximize2, FileText, MousePointerClick } from "lucide-react";
import { CanvasEditProvider } from "../../contexts/CanvasEditContext";

/**
 * Preview Container Component Props
 */
export interface PreviewContainerProps {
  /** Additional CSS classes */
  className?: string;
  /** Whether to show zoom controls */
  showZoomControls?: boolean;
  /** Deprecated: Whether to show print mode toggle (Print mode is now always on) */
  showPrintMode?: boolean;
  /** Allow 2-way direct canvas editing inside this preview */
  enableDirectEdit?: boolean;
  /** Callback to jump to a section in the left sidebar when clicking structured fields */
  onFocusSection?: (sectionTarget: string) => void;
}

// Standard A4 pixel dimensions at 96 DPI (210mm x 296.5mm)
const A4_WIDTH_PX = 793.7;
const A4_HEIGHT_PX = 1120.6;
const PAGE_GAP_PX = 28;
const ZOOM_LEVELS = [40, 50, 60, 75, 85, 100, 115, 125, 150];

/**
 * Preview Container Component
 *
 * Provides:
 * - True auto-fit scaling via ResizeObserver (no horizontal clipping)
 * - Exact scaled layout box sizing (no dead vertical whitespace when zoomed out)
 * - Clean floating toolbar with page count and zoom controls
 * - Exact A4 print output
 */
export const PreviewContainer: React.FC<PreviewContainerProps> = ({
  className = "",
  showZoomControls = true,
  enableDirectEdit = false,
  onFocusSection,
}) => {
  const { resume } = useResumeContext();
  const { previewRef, zoom, setZoom } = usePDFExportContext();

  const [directEditEnabled, setDirectEditEnabled] = useState<boolean>(() =>
    enableDirectEdit && typeof window !== "undefined" ? window.innerWidth >= 1024 : false
  );
  const [isEditingField, setIsEditingField] = useState(false);

  const { paginatedResumes, isCalculating } = useResumePagination(resume, {
    paused: isEditingField,
  });

  const isCanvasEditable = enableDirectEdit && directEditEnabled;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [isAutoFit, setIsAutoFit] = useState(true);
  const [autoFitZoom, setAutoFitZoom] = useState(85);

  const computeAutoFit = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    // Leave comfortable horizontal breathing room (32px on mobile, 48px on desktop)
    const horizontalPadding = window.innerWidth < 640 ? 24 : 48;
    const availableWidth = Math.max(240, el.clientWidth - horizontalPadding);
    const rawPercent = Math.floor((availableWidth / A4_WIDTH_PX) * 100);
    const clamped = Math.max(35, Math.min(115, rawPercent));
    setAutoFitZoom(clamped);
    if (isAutoFit) {
      setZoom(clamped);
    }
  }, [isAutoFit, setZoom]);

  useEffect(() => {
    computeAutoFit();
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      computeAutoFit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [computeAutoFit]);

  const effectiveZoom = isAutoFit ? autoFitZoom : zoom;
  const scale = effectiveZoom / 100;
  const pageCount = Math.max(1, paginatedResumes.length);

  // Explicit outer box dimensions match the visually scaled content so scrolling is exact
  const scaledWidth = A4_WIDTH_PX * scale;
  const unscaledHeight = pageCount * A4_HEIGHT_PX + (pageCount - 1) * PAGE_GAP_PX;
  const scaledHeight = unscaledHeight * scale;

  const handleManualZoom = (newZoom: number) => {
    setIsAutoFit(false);
    setZoom(newZoom);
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

  const zoomWrapperStyle: React.CSSProperties = {
    transform: `scale(${scale})`,
    transformOrigin: "top left",
    width: `${A4_WIDTH_PX}px`,
    transition: "transform 0.15s ease-out",
  };

  return (
    <div className={`preview-container flex flex-col h-full ${className}`}>
      {/* Compact Sticky Controls Bar */}
      {showZoomControls && (
        <div className="sticky top-2 z-20 mx-auto mb-3 sm:mb-4 inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 bg-white/95 backdrop-blur-md rounded-full border border-gray-200/90 shadow-sm print:hidden">
          {/* Page Count Badge */}
          <div className="flex items-center gap-1.5 pr-2 border-r border-gray-200 text-xs font-medium text-gray-600">
            <FileText className="w-3.5 h-3.5 text-gray-400" />
            <span>
              {pageCount} {pageCount === 1 ? "page" : "pages"}
            </span>
            {isCalculating && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" title="Updating pagination..." />
            )}
          </div>

          {/* Zoom Out */}
          <button
            type="button"
            onClick={zoomOut}
            disabled={effectiveZoom <= ZOOM_LEVELS[0]}
            className="p-1 rounded-full hover:bg-gray-100 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          {/* Zoom Selector */}
          <select
            value={isAutoFit ? "auto" : String(effectiveZoom)}
            onChange={(e) => {
              if (e.target.value === "auto") {
                enableAutoFit();
              } else {
                handleManualZoom(Number(e.target.value));
              }
            }}
            aria-label="Zoom level"
            className="px-1.5 py-0.5 text-xs font-medium text-gray-700 bg-transparent border border-transparent hover:border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="auto">Fit ({autoFitZoom}%)</option>
            {ZOOM_LEVELS.map((level) => (
              <option key={level} value={String(level)}>
                {level}%
              </option>
            ))}
          </select>

          {/* Zoom In */}
          <button
            type="button"
            onClick={zoomIn}
            disabled={effectiveZoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
            className="p-1 rounded-full hover:bg-gray-100 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {/* Quick Fit Toggle */}
          {!isAutoFit && (
            <button
              type="button"
              onClick={enableAutoFit}
              className="ml-0.5 flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
              title="Auto-fit to window"
            >
              <Maximize2 className="w-3 h-3" />
              <span className="hidden sm:inline">Fit</span>
            </button>
          )}

          {/* Direct Canvas Edit Toggle */}
          {enableDirectEdit && (
            <button
              type="button"
              onClick={() => setDirectEditEnabled((prev) => !prev)}
              className={`ml-1 pl-2 border-l border-gray-200 flex items-center gap-1.5 pr-2 py-0.5 rounded-full text-xs font-medium transition-colors ${
                directEditEnabled
                  ? "text-blue-700 bg-blue-50 hover:bg-blue-100"
                  : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
              }`}
              title={
                directEditEnabled
                  ? "Direct canvas editing is ON — click any text on the page to edit. Click to switch to read-only preview."
                  : "Direct canvas editing is OFF — click to enable editing directly on the page."
              }
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {directEditEnabled ? "Direct Edit" : "View Only"}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Preview Canvas */}
      <div
        ref={viewportRef}
        className="preview-area flex-1 w-full overflow-auto custom-scrollbar pb-20 lg:pb-8 print:bg-white print:p-0 print:overflow-visible print:pb-0"
      >
        <div className="preview-wrapper min-w-fit flex justify-center px-3 sm:px-6 print:block print:px-0">
          {/* Sized outer shell eliminates left-clipping and dead whitespace */}
          <div
            className="print:w-auto print:h-auto"
            style={{
              width: `${scaledWidth}px`,
              height: `${scaledHeight}px`,
              position: "relative",
            }}
          >
            <div className="preview-zoom-wrapper" style={zoomWrapperStyle}>
              <CanvasEditProvider
                enabled={isCanvasEditable}
                onFocusSection={onFocusSection}
                onEditingFieldChange={setIsEditingField}
              >
                <div
                  ref={previewRef}
                  className="print-wrapper flex flex-col items-center print:block"
                  style={{ gap: `${PAGE_GAP_PX}px` }}
                >
                  {paginatedResumes.map((pageResume, i) => (
                    <div
                      key={i}
                      className="resume-page bg-white shadow-[0_4px_24px_rgba(15,23,42,0.10)] ring-1 ring-gray-900/5 print:shadow-none print:ring-0 print:m-0"
                      style={{
                        width: "210mm",
                        height: "296.5mm",
                        position: "relative",
                        overflow: "hidden",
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
              </CanvasEditProvider>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PreviewContainer;
