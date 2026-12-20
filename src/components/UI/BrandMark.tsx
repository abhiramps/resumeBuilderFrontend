import React from "react";

export interface BrandMarkProps {
  /** Size of the icon badge */
  size?: "sm" | "md" | "lg";
  /** Show the ResumeBuildr wordmark next to the icon */
  showText?: boolean;
  /** Optional additional className */
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "w-8 h-8 rounded-[8px]", text: "text-[16px]" },
  md: { box: "w-9 h-9 rounded-[10px]", text: "text-[18px]" },
  lg: { box: "w-10 h-10 rounded-[10px]", text: "text-[20px]" },
};

/**
 * Unified ResumeBuildr brand mark matching the design system.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = "md",
  showText = true,
  className = "",
}) => {
  const dims = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`${dims.box} bg-accent flex items-center justify-center flex-shrink-0 shadow-xs`}
        aria-hidden="true"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="3" y="4" width="14" height="2.4" rx="1.2" fill="#FFFFFF" />
          <rect x="3" y="8.8" width="10.5" height="2.4" rx="1.2" fill="#FFFFFF" />
          <rect x="3" y="13.6" width="7" height="2.4" rx="1.2" fill="#FFFFFF" />
        </svg>
      </span>
      {showText && (
        <span className={`${dims.text} font-bold tracking-tight text-ink`}>
          ResumeBuildr
        </span>
      )}
    </span>
  );
};

export default BrandMark;
