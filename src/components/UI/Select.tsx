import React, { forwardRef, useState, useRef, useEffect, useId, useCallback } from "react";

/**
 * Select option interface
 */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * Select component props interface
 */
export interface SelectProps {
  /** Label text for the select */
  label?: string;
  /** Error message to display */
  error?: string;
  /** Helper text to display below the select */
  helperText?: string;
  /** Array of options */
  options: SelectOption[];
  /** Selected value */
  value?: string;
  /** Change handler */
  onChange?: (value: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Whether the select is required */
  required?: boolean;
  /** Whether the select is disabled */
  disabled?: boolean;
  /** Custom class name for the select */
  className?: string;
  /** Custom class name for the container */
  containerClassName?: string;
  /** Whether the select is searchable */
  searchable?: boolean;
}

/**
 * Reusable Select component with dropdown, keyboard navigation, and search
 *
 * @example
 * ```tsx
 * <Select
 *   label="Template"
 *   options={templateOptions}
 *   value={selectedTemplate}
 *   onChange={setSelectedTemplate}
 *   placeholder="Choose a template..."
 * />
 * ```
 */
export const Select = forwardRef<HTMLDivElement, SelectProps>(
  (
    {
      label,
      error,
      helperText,
      options,
      value,
      onChange,
      placeholder = "Select an option...",
      required,
      disabled = false,
      className = "",
      containerClassName = "",
      searchable = false,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const generatedId = useId();
    const selectId = `select-${generatedId}`;
    const internalContainerRef = useRef<HTMLDivElement | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const hasError = !!error;

    const setContainerRef = useCallback(
      (node: HTMLDivElement | null) => {
        internalContainerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
      },
      [ref]
    );

    // Filter options based on search term
    const filteredOptions = searchable
      ? options.filter((option) =>
        option.label.toLowerCase().includes(searchTerm.toLowerCase())
      )
      : options;

    // Get selected option
    const selectedOption = options.find((option) => option.value === value);

    // Handle option selection
    const handleSelect = (optionValue: string) => {
      if (onChange) {
        onChange(optionValue);
      }
      setIsOpen(false);
      setSearchTerm("");
      setFocusedIndex(-1);
    };

    // Handle keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
          e.preventDefault();
          setIsOpen(true);
          if (searchable && searchRef.current) {
            searchRef.current.focus();
          }
        }
        return;
      }

      switch (e.key) {
        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          setSearchTerm("");
          setFocusedIndex(-1);
          buttonRef.current?.focus();
          break;
        case "ArrowDown":
          e.preventDefault();
          setFocusedIndex((prev) =>
            prev < filteredOptions.length - 1 ? prev + 1 : 0
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setFocusedIndex((prev) =>
            prev > 0 ? prev - 1 : filteredOptions.length - 1
          );
          break;
        case "Enter":
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex < filteredOptions.length) {
            handleSelect(filteredOptions[focusedIndex].value);
          }
          break;
      }
    };

    // Handle search input change
    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchTerm(e.target.value);
      setFocusedIndex(-1);
    };

    // Close dropdown when clicking outside
    useEffect(() => {
      if (!isOpen) return;
      const handleClickOutside = (event: MouseEvent) => {
        if (
          internalContainerRef.current &&
          !internalContainerRef.current.contains(event.target as Node)
        ) {
          setIsOpen(false);
          setSearchTerm("");
          setFocusedIndex(-1);
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen]);

    // Scroll focused option into view
    useEffect(() => {
      if (focusedIndex >= 0 && listRef.current) {
        const focusedElement = listRef.current.children[
          focusedIndex
        ] as HTMLElement;
        if (focusedElement) {
          focusedElement.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
          });
        }
      }
    }, [focusedIndex]);

    return (
      <div ref={setContainerRef} className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={selectId}
            className="flex items-center text-[13px] font-semibold text-ink"
          >
            <span>{label}</span>
            {required && <span className="text-danger ml-1">*</span>}
          </label>
        )}

        <div className="relative">
          <button
            ref={buttonRef}
            id={selectId}
            type="button"
            className={`
              relative w-full px-3.5 py-2.5 min-h-[44px] text-[14px] text-left border rounded-control
              focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent
              transition-colors duration-150
              ${hasError
                ? "border-danger focus:ring-danger/20 focus:border-danger"
                : "border-border-ui-strong hover:border-[#B2BBD0]"
              }
              ${disabled
                ? "bg-canvas text-ink-muted cursor-not-allowed"
                : "bg-surface text-ink cursor-pointer"
              }
              ${className}
            `}
            onClick={() => !disabled && setIsOpen(!isOpen)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-invalid={hasError}
            aria-describedby={
              error
                ? `${selectId}-error`
                : helperText
                  ? `${selectId}-helper`
                  : undefined
            }
          >
            <span
              className={`block truncate pr-6 ${selectedOption ? "text-ink" : "text-[#8A95AA]"}`}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
            <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <svg
                className={`h-4 w-4 text-ink-muted transition-transform duration-150 ${isOpen ? "rotate-180" : ""
                  }`}
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
          </button>

          {isOpen && (
            <div className="absolute z-50 w-full mt-1.5 bg-surface border border-border-ui rounded-control shadow-lg overflow-hidden">
              {searchable && (
                <div className="p-2 border-b border-border-ui">
                  <input
                    ref={searchRef}
                    type="text"
                    className="w-full px-3 py-1.5 text-[13px] border border-border-ui-strong rounded-control focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    onKeyDown={handleKeyDown}
                  />
                </div>
              )}

              <ul
                ref={listRef}
                className="max-h-60 overflow-auto py-1"
                role="listbox"
                aria-label={label}
              >
                {filteredOptions.length === 0 ? (
                  <li className="px-3.5 py-2 text-[14px] text-ink-muted">
                    No options found
                  </li>
                ) : (
                  filteredOptions.map((option, index) => (
                    <li
                      key={option.value}
                      className={`
                        px-3.5 py-2.5 text-[14px] cursor-pointer transition-colors duration-100
                        ${index === focusedIndex || option.value === value
                          ? "bg-accent-soft text-accent font-medium"
                          : "text-ink hover:bg-canvas"
                        }
                        ${option.disabled ? "opacity-50 cursor-not-allowed" : ""
                        }
                      `}
                      onClick={() =>
                        !option.disabled && handleSelect(option.value)
                      }
                      role="option"
                      aria-selected={option.value === value}
                    >
                      {option.label}
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </div>

        {error && (
          <p
            id={`${selectId}-error`}
            className="text-[13px] text-danger"
            role="alert"
          >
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

Select.displayName = "Select";
