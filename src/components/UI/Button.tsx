import React, { forwardRef } from "react";

/**
 * Button variant types
 */
export type ButtonVariant = "primary" | "soft" | "secondary" | "ghost" | "danger";

/**
 * Button size types
 */
export type ButtonSize = "sm" | "md" | "lg";

/**
 * Button component props interface
 */
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Button variant style */
  variant?: ButtonVariant;
  /** Button size */
  size?: ButtonSize;
  /** Whether the button is in loading state */
  loading?: boolean;
  /** Icon to display on the left side of the button */
  leftIcon?: React.ReactNode;
  /** Icon to display on the right side of the button */
  rightIcon?: React.ReactNode;
  /** Whether the button should take full width */
  fullWidth?: boolean;
  /** Custom class name */
  className?: string;
}

/**
 * Reusable Button component with variants, sizes, and loading states
 *
 * @example
 * ```tsx
 * <Button
 *   variant="primary"
 *   size="md"
 *   loading={isLoading}
 *   onClick={handleClick}
 *   leftIcon={<SaveIcon />}
 * >
 *   Save Resume
 * </Button>
 * ```
 */
const ButtonSpinner: React.FC = () => (
  <svg
    className="animate-spin h-4 w-4"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      className = "",
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    // Base styles
    const baseStyles = `
      relative inline-flex items-center justify-center font-semibold rounded-control
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2
      transition-colors duration-150 select-none
      ${fullWidth ? "w-full" : ""}
    `;

    // Variant styles
    const variantStyles = {
      primary: `
        bg-accent text-white
        hover:bg-accent-hover active:bg-primary-700
        disabled:bg-[#CBD1DF] disabled:text-white/80 disabled:cursor-not-allowed
      `,
      soft: `
        bg-accent-soft text-accent
        hover:bg-[#E2DCFF] active:bg-[#D5CDFF]
        disabled:bg-canvas disabled:text-ink-muted disabled:cursor-not-allowed
      `,
      secondary: `
        bg-surface text-ink border border-border-ui
        hover:border-border-ui-strong hover:bg-canvas active:bg-[#ECEEF5]
        disabled:bg-canvas disabled:text-ink-muted disabled:border-border-ui disabled:cursor-not-allowed
      `,
      ghost: `
        bg-transparent text-ink
        hover:bg-canvas active:bg-[#ECEEF5]
        disabled:text-ink-muted disabled:cursor-not-allowed
      `,
      danger: `
        bg-danger text-white
        hover:bg-[#8E2B38] active:bg-[#7A232F]
        disabled:bg-[#CBD1DF] disabled:text-white/80 disabled:cursor-not-allowed
      `,
    };

    // Size styles
    const sizeStyles = {
      sm: "px-3.5 py-2 text-[13px] min-h-[38px]",
      md: "px-4 py-2.5 text-[14px] min-h-[44px]",
      lg: "px-6 py-3 text-[15px] min-h-[48px]",
    };

    return (
      <button
        ref={ref}
        className={`
          ${baseStyles}
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${className}
        `}
        disabled={isDisabled}
        aria-disabled={isDisabled}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && (
          <span className="absolute inset-0 flex items-center justify-center">
            <ButtonSpinner />
          </span>
        )}
        {leftIcon && (
          <span className={`mr-2 flex-shrink-0 ${loading ? "opacity-0" : ""}`}>
            {leftIcon}
          </span>
        )}
        <span className={`${loading ? "opacity-0" : ""} flex items-center`}>
          {children}
        </span>
        {rightIcon && (
          <span className={`ml-2 flex-shrink-0 ${loading ? "opacity-0" : ""}`}>
            {rightIcon}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
