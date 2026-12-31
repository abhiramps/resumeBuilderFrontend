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
  /** Accessible label when no visible label is rendered */
  "aria-label"?: string;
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
  /** Optional explicit id */
  id?: string;
}

/**
 * Reusable Select component with dropdown, keyboard navigation, upward viewport flip, and search
 */
export const Select = forwardRef<HTMLDivElement, SelectProps>(
  (
    {
      label,
      "aria-label": ariaLabel,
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
      id,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [openUpward, setOpenUpward] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const generatedId = useId();
    const selectId = id || `select-${generatedId}`;
    const listboxId = `${selectId}-listbox`;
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

    const filteredOptions = searchable
      ? options.filter((option) =>
          option.label.toLowerCase().includes(searchTerm.toLowerCase())
        )
      : options;

    const selectedOption = options.find((option) => option.value === value);

    const findNextEnabledIndex = useCallback(
      (start: number, direction: 1 | -1) => {
        const len = filteredOptions.length;
        if (len === 0) return -1;
        for (let step = 0; step < len; step++) {
          const idx = (start + direction * step + len) % len;
          if (!filteredOptions[idx].disabled) return idx;
        }
        return -1;
      },
      [filteredOptions]
    );

    const closeDropdown = useCallback((restoreFocus = false) => {
      setIsOpen(false);
      setSearchTerm("");
      setFocusedIndex(-1);
      if (restoreFocus) {
        buttonRef.current?.focus();
      }
    }, []);

    const openDropdown = useCallback(() => {
      if (disabled) return;
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setOpenUpward(spaceBelow < 260 && spaceAbove > spaceBelow);
      }
      setIsOpen(true);
      const selectedIdx = filteredOptions.findIndex(
        (opt) => opt.value === value && !opt.disabled
      );
      setFocusedIndex(
        selectedIdx >= 0 ? selectedIdx : findNextEnabledIndex(0, 1)
      );
    }, [disabled, filteredOptions, value, findNextEnabledIndex]);

    const handleSelect = (optionValue: string) => {
      onChange?.(optionValue);
      closeDropdown(true);
    };

    // Focus search input once the dropdown actually mounts
    useEffect(() => {
      if (isOpen && searchable) {
        const raf = window.requestAnimationFrame(() => {
          searchRef.current?.focus();
        });
        return () => window.cancelAnimationFrame(raf);
      }
    }, [isOpen, searchable]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          openDropdown();
        }
        return;
      }

      switch (e.key) {
        case "Escape":
          e.preventDefault();
          closeDropdown(true);
          break;
        case "Tab":
          closeDropdown(false);
          break;
        case "ArrowDown":
          e.preventDefault();
          setFocusedIndex((prev) =>
            findNextEnabledIndex(prev < 0 ? 0 : prev + 1, 1)
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setFocusedIndex((prev) =>
            findNextEnabledIndex(
              prev < 0 ? filteredOptions.length - 1 : prev - 1,
              -1
            )
          );
          break;
        case "Home":
          e.preventDefault();
          setFocusedIndex(findNextEnabledIndex(0, 1));
          break;
        case "End":
          e.preventDefault();
          setFocusedIndex(findNextEnabledIndex(filteredOptions.length - 1, -1));
          break;
        case "Enter":
          e.preventDefault();
          if (
            focusedIndex >= 0 &&
            focusedIndex < filteredOptions.length &&
            !filteredOptions[focusedIndex].disabled
          ) {
            handleSelect(filteredOptions[focusedIndex].value);
          }
          break;
        case " ":
          if (document.activeElement !== searchRef.current) {
            e.preventDefault();
            if (
              focusedIndex >= 0 &&
              focusedIndex < filteredOptions.length &&
              !filteredOptions[focusedIndex].disabled
            ) {
              handleSelect(filteredOptions[focusedIndex].value);
            }
          }
          break;
      }
    };

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchTerm(e.target.value);
      setFocusedIndex(-1);
    };

    useEffect(() => {
      if (!isOpen) return;
      const handleClickOutside = (event: MouseEvent) => {
        if (
          internalContainerRef.current &&
          !internalContainerRef.current.contains(event.target as Node)
        ) {
          closeDropdown(false);
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen, closeDropdown]);

    useEffect(() => {
      if (focusedIndex >= 0 && listRef.current) {
        const focusedElement = listRef.current.children[
          focusedIndex
        ] as HTMLElement | undefined;
        if (focusedElement) {
          focusedElement.scrollIntoView({
            block: "nearest",
          });
        }
      }
    }, [focusedIndex]);

    const activeOptionId =
      isOpen && focusedIndex >= 0 && focusedIndex < filteredOptions.length
        ? `${selectId}-opt-${focusedIndex}`
        : undefined;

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
              relative w-full px-3.5 py-2.5 min-h-[44px] text-[16px] sm:text-[14px] text-left border rounded-control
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
            onClick={() => (isOpen ? closeDropdown(false) : openDropdown())}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            aria-label={!label ? ariaLabel : undefined}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            aria-activedescendant={activeOptionId}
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
                className={`h-4 w-4 text-ink-muted transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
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
            <div
              className={`absolute z-50 w-full bg-surface border border-border-ui rounded-control shadow-lg overflow-hidden ${
                openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
              }`}
            >
              {searchable && (
                <div className="p-2 border-b border-border-ui">
                  <input
                    ref={searchRef}
                    type="text"
                    aria-label="Filter options"
                    className="w-full px-3 py-1.5 text-[16px] sm:text-[13px] border border-border-ui-strong rounded-control focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    onKeyDown={handleKeyDown}
                  />
                </div>
              )}

              <ul
                ref={listRef}
                id={listboxId}
                className="max-h-60 overflow-auto py-1"
                role="listbox"
                aria-label={label || ariaLabel}
              >
                {filteredOptions.length === 0 ? (
                  <li className="px-3.5 py-2 text-[14px] text-ink-muted">
                    No options found
                  </li>
                ) : (
                  filteredOptions.map((option, index) => (
                    <li
                      key={option.value}
                      id={`${selectId}-opt-${index}`}
                      className={`
                        px-3.5 py-2.5 text-[14px] cursor-pointer transition-colors duration-100
                        ${index === focusedIndex || option.value === value
                          ? "bg-accent-soft text-accent font-medium"
                          : "text-ink hover:bg-canvas"
                        }
                        ${option.disabled ? "opacity-50 cursor-not-allowed" : ""}
                      `}
                      onMouseEnter={() => {
                        if (!option.disabled) setFocusedIndex(index);
                      }}
                      onClick={() =>
                        !option.disabled && handleSelect(option.value)
                      }
                      role="option"
                      aria-selected={option.value === value}
                      aria-disabled={option.disabled || undefined}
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
