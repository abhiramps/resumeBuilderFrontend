import React, { forwardRef, useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Input component props interface
 */
export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Label text for the input */
  label?: string;
  /** Error message to display */
  error?: string;
  /** Helper text to display below the input */
  helperText?: string;
  /** Icon to display on the left side of the input */
  leftIcon?: React.ReactNode;
  /** Icon to display on the right side of the input */
  rightIcon?: React.ReactNode;
  /** Show a password visibility toggle button (when type="password") */
  passwordToggle?: boolean;
  /** Whether the input is required */
  required?: boolean;
  /** Custom class name for the input */
  className?: string;
  /** Custom class name for the container */
  containerClassName?: string;
}

/**
 * Reusable Input component with label, error states, icon support, and iOS-safe sizing
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      passwordToggle = false,
      required,
      className = "",
      containerClassName = "",
      id,
      type,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || `input-${generatedId}`;
    const hasError = !!error;
    const [showPassword, setShowPassword] = useState(false);

    const canTogglePassword = passwordToggle && type === "password";
    const resolvedType = canTogglePassword
      ? showPassword
        ? "text"
        : "password"
      : type;

    const normalizedProps =
      "value" in props && resolvedType !== "file"
        ? { ...props, value: props.value ?? "" }
        : props;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="flex items-center text-[13px] font-semibold text-ink"
          >
            <span>{label}</span>
            {required && <span className="text-danger ml-1">*</span>}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <div className="text-ink-muted">{leftIcon}</div>
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            className={`
              block w-full px-3.5 py-2.5 min-h-[44px] text-[16px] sm:text-[14px] border rounded-control placeholder-[#8A95AA]
              focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent
              transition-colors duration-150
              ${leftIcon ? "pl-10" : ""}
              ${rightIcon || canTogglePassword ? "pr-11" : ""}
              ${hasError
                ? "border-danger focus:ring-danger/20 focus:border-danger"
                : "border-border-ui-strong hover:border-[#B2BBD0]"
              }
              ${props.disabled
                ? "bg-canvas text-ink-muted cursor-not-allowed"
                : "bg-surface text-ink"
              }
              ${className}
            `}
            aria-invalid={hasError}
            aria-describedby={
              error
                ? `${inputId}-error`
                : helperText
                  ? `${inputId}-helper`
                  : undefined
            }
            {...normalizedProps}
          />

          {canTogglePassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-1 my-auto w-9 h-9 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          ) : (
            rightIcon && (
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
                <div className="text-ink-muted">{rightIcon}</div>
              </div>
            )
          )}
        </div>

        {error && (
          <p
            id={`${inputId}-error`}
            className="text-[13px] text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        {helperText && !error && (
          <p id={`${inputId}-helper`} className="text-[13px] text-ink-muted">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
