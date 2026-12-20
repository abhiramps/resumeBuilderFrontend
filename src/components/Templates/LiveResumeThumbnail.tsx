import React, { useMemo, useRef, useState, useEffect } from "react";
import { Resume, TemplateType } from "../../types/resume.types";
import type { ResumeResponse } from "../../types/api.types";
import { backendToFrontendResume } from "../../utils/resumeConverter";
import { createDefaultResume } from "../../constants/defaultResume";
import { ResumePreview } from "../Preview/ResumePreview";

const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

const TEMPLATE_TINT_MAP: Record<string, string> = {
  professional: "#EEEBFF",
  classic: "#F7EADF",
  modern: "#E0F6ED",
  minimal: "#E4EEF9",
  academic: "#F4E7F4",
  "professional-sample-1": "#E5EEF9",
};

const FALLBACK_TINTS = [
  "#EEEBFF",
  "#F7EADF",
  "#E0F6ED",
  "#E4EEF9",
  "#F4E7F4",
  "#E5EEF9",
];

export const getTemplateBackdropColor = (slug: string, index = 0): string => {
  return TEMPLATE_TINT_MAP[slug] || FALLBACK_TINTS[index % FALLBACK_TINTS.length];
};

let cachedSampleResume: Resume | null = null;
export const getSamplePreviewResume = (): Resume => {
  if (!cachedSampleResume) {
    const base = createDefaultResume();
    cachedSampleResume = {
      ...base,
      personalInfo: {
        ...base.personalInfo,
        fullName: base.personalInfo.fullName || "Maya Nair",
        title: base.personalInfo.title || "Backend Engineer",
        email: base.personalInfo.email || "maya@example.com",
        phone: base.personalInfo.phone || "+91 98765 43210",
        location: base.personalInfo.location || "Kochi, India",
        github: base.personalInfo.github || "https://github.com/maya",
        linkedin: base.personalInfo.linkedin || "https://linkedin.com/in/maya",
      },
    };
  }
  return cachedSampleResume;
};

export interface LiveResumeThumbnailProps {
  /** Frontend Resume object */
  resume?: Resume | null;
  /** Backend ResumeResponse object (converted automatically) */
  backendResume?: ResumeResponse | null;
  /** Override the rendered template slug */
  templateOverride?: TemplateType;
  /** Optional pastel backdrop tint; pass "none" to render bare paper */
  backdropColor?: string;
  /** Visual variant: card (with pastel frame) or compact (mini paper for mobile list row) */
  variant?: "card" | "compact" | "showcase";
  className?: string;
}

/**
 * Renders an authentic scaled-down live ResumePreview using real resume content.
 * Eliminates generic placeholder SVGs so every template and resume card is visually distinct.
 */
export const LiveResumeThumbnail: React.FC<LiveResumeThumbnailProps> = ({
  resume,
  backendResume,
  templateOverride,
  backdropColor,
  variant = "card",
  className = "",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [paperWidth, setPaperWidth] = useState<number>(variant === "compact" ? 54 : 210);

  const resolvedResume = useMemo<Resume>(() => {
    let base: Resume;
    if (resume) {
      base = resume;
    } else if (backendResume) {
      const converted = backendToFrontendResume(backendResume);
      // If a brand new resume has no content yet, merge readable sample structure only if completely empty
      const hasAnyInfo =
        Boolean(converted.personalInfo?.fullName?.trim()) ||
        converted.sections.length > 0;
      base = hasAnyInfo ? converted : { ...getSamplePreviewResume(), template: converted.template };
    } else {
      base = getSamplePreviewResume();
    }

    const template = templateOverride || base.template || "professional";
    return template === base.template ? base : { ...base, template };
  }, [resume, backendResume, templateOverride]);

  const effectiveBackdrop =
    backdropColor === "none"
      ? undefined
      : backdropColor || getTemplateBackdropColor(resolvedResume.template);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (variant === "compact") {
        setPaperWidth(rect.width);
        return;
      }

      const paddingX = variant === "showcase" ? 48 : 32;
      const paddingY = variant === "showcase" ? 40 : 22;
      const availW = Math.max(80, rect.width - paddingX);
      const availH = Math.max(100, rect.height - paddingY);
      const widthByHeight = availH * (A4_WIDTH / A4_HEIGHT);
      setPaperWidth(Math.min(availW, widthByHeight));
    };

    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [variant]);

  const scale = paperWidth / A4_WIDTH;
  const paperHeight = A4_HEIGHT * scale;

  if (variant === "compact") {
    return (
      <div
        ref={containerRef}
        className={`relative overflow-hidden bg-white border border-border-ui rounded-[8px] shadow-xs flex-shrink-0 select-none pointer-events-none ${className}`}
        aria-hidden="true"
      >
        <div
          style={{
            width: `${A4_WIDTH}px`,
            height: `${A4_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            padding: "36px",
          }}
        >
          <ResumePreview resume={resolvedResume} printMode />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={effectiveBackdrop ? { backgroundColor: effectiveBackdrop } : undefined}
      className={`relative min-w-0 max-w-full flex items-center justify-center overflow-hidden select-none pointer-events-none ${
        variant === "showcase" ? "rounded-[20px] p-4 sm:p-6" : "rounded-[10px]"
      } ${className}`}
      aria-hidden="true"
    >
      <div
        className="bg-white rounded-[4px] shadow-[0_6px_22px_rgba(24,33,57,0.10)] ring-1 ring-[#182139]/5 overflow-hidden flex-shrink-0"
        style={{
          width: `${paperWidth}px`,
          height: `${paperHeight}px`,
        }}
      >
        <div
          style={{
            width: `${A4_WIDTH}px`,
            height: `${A4_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            padding: `${(resolvedResume.layout?.pageMargins?.top ?? 0.6) * 72}px ${(resolvedResume.layout?.pageMargins?.right ?? 0.6) * 72}px ${(resolvedResume.layout?.pageMargins?.bottom ?? 0.6) * 72}px ${(resolvedResume.layout?.pageMargins?.left ?? 0.6) * 72}px`,
          }}
        >
          <ResumePreview resume={resolvedResume} printMode />
        </div>
      </div>
    </div>
  );
};

export default LiveResumeThumbnail;
