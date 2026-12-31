import React, { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

export type NativeSelectSize = 'xs' | 'sm' | 'md';
export type NativeSelectVariant = 'default' | 'ghost';

export interface NativeSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  /** Optional visible field label */
  label?: string;
  /** Error text displayed below the select */
  error?: string;
  /** Helper text displayed below the select */
  helperText?: string;
  /** Visual density */
  selectSize?: NativeSelectSize;
  /** Visual surface treatment */
  variant?: NativeSelectVariant;
  /** Class name for the outer wrapper */
  containerClassName?: string;
  /** Class name for the `<select>` element */
  className?: string;
}

const SIZE_CLASSES: Record<NativeSelectSize, string> = {
  xs: 'min-h-[34px] py-1 pl-2.5 pr-7 text-[16px] sm:text-[12.5px] rounded-[8px]',
  sm: 'min-h-[38px] py-1.5 pl-3 pr-8 text-[16px] sm:text-[13.5px] rounded-control',
  md: 'min-h-[42px] py-2 pl-3.5 pr-9 text-[16px] sm:text-[14px] rounded-control',
};

const ICON_SIZE_CLASSES: Record<NativeSelectSize, string> = {
  xs: 'right-2 w-3.5 h-3.5',
  sm: 'right-2.5 w-4 h-4',
  md: 'right-3 w-4 h-4',
};

/**
 * Cross-browser (macOS & iOS Safari safe) styled native `<select>` primitive.
 *
 * Uses `appearance-none` + explicit `bg-surface` + custom right-aligned chevron +
 * `text-[16px] sm:text-*` so WebKit/Safari never paints glossy Aqua pills, clips option
 * text into double arrows, or auto-zooms the mobile viewport on focus.
 */
export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(
  (
    {
      label,
      error,
      helperText,
      selectSize = 'md',
      variant = 'default',
      required,
      disabled,
      containerClassName = '',
      className = '',
      id,
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || `native-select-${generatedId}`;
    const hasError = Boolean(error);

    const surfaceClasses =
      variant === 'ghost'
        ? 'bg-transparent border-transparent hover:bg-canvas/80'
        : disabled
        ? 'bg-canvas text-ink-muted border-border-ui cursor-not-allowed'
        : hasError
        ? 'bg-surface text-ink border-danger focus:ring-danger/20 focus:border-danger'
        : 'bg-surface text-ink border-border-ui hover:border-border-ui-strong focus:ring-accent/25 focus:border-accent';

    const selectEl = (
      <div className={`relative ${label || error || helperText ? 'w-full' : containerClassName}`}>
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={
            error
              ? `${selectId}-error`
              : helperText
              ? `${selectId}-helper`
              : undefined
          }
          className={`
            block w-full appearance-none font-medium border transition-colors duration-150
            focus:outline-none focus:ring-2 cursor-pointer truncate
            ${SIZE_CLASSES[selectSize]}
            ${surfaceClasses}
            ${className}
          `}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-muted ${ICON_SIZE_CLASSES[selectSize]} ${
            disabled ? 'opacity-50' : ''
          }`}
        />
      </div>
    );

    if (!label && !error && !helperText) {
      return selectEl;
    }

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={selectId}
            className="flex items-center text-[13px] font-semibold text-ink"
          >
            <span>{label}</span>
            {required && <span className="text-danger ml-1">*</span>}
          </label>
        )}
        {selectEl}
        {error && (
          <p id={`${selectId}-error`} className="text-[13px] text-danger" role="alert">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${selectId}-helper`} className="text-[13px] text-ink-muted">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

NativeSelect.displayName = 'NativeSelect';
