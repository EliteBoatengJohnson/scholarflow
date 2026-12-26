"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Search, X } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { FAST_TRANSITION } from "@/components/motion/presets";

export interface SearchInputProps {
  /** Controlled value (optional; component also works uncontrolled via defaultValue). */
  value?: string;
  defaultValue?: string;
  /** Fires immediately on every keystroke if controlled state is needed. */
  onChange?: (value: string) => void;
  /** Fires after `delay` ms once typing settles (use for API/table queries). */
  onDebouncedChange?: (debouncedValue: string) => void;
  /** Debounce delay in ms. Defaults to 300ms. */
  delay?: number;
  /** Shows the subtle loading spinner even after debounce has settled (e.g. while fetching). */
  isLoading?: boolean;
  placeholder?: string;
  /** Pill style for global headers vs softly rounded field for forms/tables. */
  variant?: "pill" | "field";
  className?: string;
  inputClassName?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  "aria-label"?: string;
}

/**
 * Reusable debounced search input styled per ScholarFlow DESIGN.md:
 * borderless recessed surface (`bg-surface-container`) that lifts to
 * `bg-surface-container-lowest` with a ghost indigo focus ring on focus.
 */
export function SearchInput({
  value,
  defaultValue = "",
  onChange,
  onDebouncedChange,
  delay = 300,
  isLoading = false,
  placeholder = "Search students, teachers, or classes...",
  variant = "pill",
  className,
  inputClassName,
  autoFocus = false,
  disabled = false,
  "aria-label": ariaLabel,
}: SearchInputProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(
    isControlled ? value : defaultValue
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const currentValue = isControlled ? value : internalValue;
  const debouncedValue = useDebounce(currentValue, delay);
  const isDebouncing = currentValue !== debouncedValue;
  const showSpinner = isDebouncing || isLoading;

  // Track latest callback without re-triggering debounce effect on inline arrow functions
  const onDebouncedChangeRef = useRef(onDebouncedChange);
  useEffect(() => {
    onDebouncedChangeRef.current = onDebouncedChange;
  }, [onDebouncedChange]);

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    onDebouncedChangeRef.current?.(debouncedValue);
  }, [debouncedValue]);

  const handleChange = (nextValue: string) => {
    if (!isControlled) {
      setInternalValue(nextValue);
    }
    onChange?.(nextValue);
  };

  const handleClear = () => {
    handleChange("");
    onDebouncedChangeRef.current?.("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && currentValue) {
      event.preventDefault();
      handleClear();
    }
  };

  return (
    <div
      className={cn(
        "group relative flex items-center w-full transition-all duration-fast",
        "bg-surface-container hover:bg-surface-container-high/80",
        "focus-within:bg-surface-container-lowest focus-within:ring-2 focus-within:ring-primary/25 focus-within:shadow-ambient",
        variant === "pill" ? "rounded-pill px-4 h-11" : "rounded-xl px-3.5 h-10",
        disabled && "opacity-60 pointer-events-none",
        className
      )}
    >
      <Search
        className="w-4 h-4 shrink-0 text-outline group-focus-within:text-primary transition-colors duration-fast"
        aria-hidden="true"
      />

      <input
        ref={inputRef}
        type="text"
        value={currentValue}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-label={ariaLabel ?? placeholder}
        className={cn(
          "w-full bg-transparent border-none outline-none px-3 text-sm font-medium",
          "text-on-surface placeholder:text-text-muted",
          inputClassName
        )}
      />

      <div className="flex items-center gap-1.5 shrink-0">
        <AnimatePresence mode="wait" initial={false}>
          {showSpinner && (
            <motion.span
              key="spinner"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={FAST_TRANSITION}
              className="flex items-center justify-center text-primary"
              aria-label="Searching"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            </motion.span>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {currentValue.length > 0 && (
            <motion.button
              key="clear"
              type="button"
              onClick={handleClear}
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.75 }}
              transition={FAST_TRANSITION}
              aria-label="Clear search"
              className="flex items-center justify-center w-6 h-6 rounded-full text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface transition-colors active:scale-90"
            >
              <X className="w-3.5 h-3.5" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
