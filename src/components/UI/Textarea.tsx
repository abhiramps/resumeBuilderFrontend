import React, { forwardRef, useEffect, useId, useRef } from "react";

/**
 * Textarea component props interface
 */
export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Label text for the textarea */
  label?: string;
  /** Error message to display */
  error?: string;
  /** Helper text to display below the textarea */
  helperText?: string;
  /** Whether the textarea should auto-resize */
  autoResize?: boolean;
  /** Maximum number of characters allowed */
  maxLength?: number;
  /** Whether to show character count */
  showCharCount?: boolean;
  /** Whether the textarea is required */
  required?: boolean;
  /** Custom class name for the textarea */
  className?: string;
  /** Custom class name for the container */
  containerClassName?: string;
}

/**
 * Reusable Textarea component with auto-resize, character count, and validation
 *
 * @example
 * ```tsx
 * <Textarea
 *   label="Description"
 *   value={description}
 *   onChange={(e) => setDescription(e.target.value)}
 *   autoResize
 *   maxLength={500}
 *   showCharCount
 *   placeholder="Enter your description..."
 * />
 * ```
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      helperText,
      autoResize = false,
      maxLength,
      showCharCount = false,
      required,
      className = "",
      containerClassName = "",
      id,
      value,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const textareaId = id || `textarea-${generatedId}`;
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const hasError = !!error;

    // Combine refs cleanly (including null on unmount)
    const combinedRef = (node: HTMLTextAreaElement | null) => {
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = node;
      }
      (textareaRef as React.MutableRefObject<HTMLTextAreaElement | null>).current = node;
    };

    // Auto-resize functionality
    useEffect(() => {
      if (autoResize && textareaRef.current) {
        const textarea = textareaRef.current;
        textarea.style.height = "auto";
        textarea.style.height = `${textarea.scrollHeight}px`;
      }
    }, [value, autoResize]);

    const currentLength = typeof value === "string" ? value.length : 0;
    const isOverLimit = maxLength ? currentLength > maxLength : false;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-[13px] font-semibold text-ink"
          >
            {label}
            {required && <span className="text-danger ml-1">*</span>}
          </label>
        )}

        <div className="relative">
          <textarea
            ref={combinedRef}
            id={textareaId}
            maxLength={maxLength}
            className={`
              block w-full px-3.5 py-2.5 text-[16px] sm:text-[14px] leading-relaxed border rounded-control placeholder-[#8A95AA]
              focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent
              transition-colors duration-150 resize-y
              ${hasError
                ? "border-danger focus:ring-danger/20 focus:border-danger"
                : "border-border-ui-strong hover:border-[#B2BBD0]"
              }
              ${props.disabled
                ? "bg-canvas text-ink-muted cursor-not-allowed"
                : "bg-surface text-ink"
              }
              ${autoResize ? "overflow-hidden resize-none" : ""}
              ${className}
            `}
            aria-invalid={hasError || isOverLimit}
            aria-describedby={
              error
                ? `${textareaId}-error`
                : helperText
                  ? `${textareaId}-helper`
                  : showCharCount
                    ? `${textareaId}-count`
                    : undefined
            }
            value={props.onChange ? (value ?? "") : value}
            {...props}
          />
        </div>

        <div className="flex justify-between items-center gap-2">
          <div>
            {error && (
              <p
                id={`${textareaId}-error`}
                className="text-[13px] text-danger"
                role="alert"
              >
                {error}
              </p>
            )}

            {helperText && !error && (
              <p id={`${textareaId}-helper`} className="text-[13px] text-ink-muted">
                {helperText}
              </p>
            )}
          </div>

          {showCharCount && maxLength && (
            <p
              id={`${textareaId}-count`}
              className={`text-xs ${isOverLimit ? "text-danger" : "text-ink-muted"
                }`}
            >
              {currentLength}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
