import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Bento Soft-Filled Select with custom Bento Card dropdown menu (radius: 16px / 20px).
 * Always opens downward and caps list height to available viewport space to prevent page shift.
 */
export function BentoSelect({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder = "Pilih opsi...",
  helperText,
  error,
  disabled = false,
  className = "",
}) {
  const triggerId = useId();
  const listboxId = useId();
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [listMaxHeight, setListMaxHeight] = useState(192);

  const selectedOption = options.find((opt) => opt.value === value) || null;

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function handleToggle() {
    if (disabled) return;
    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const available = window.innerHeight - rect.bottom - 28;
      setListMaxHeight(Math.max(120, Math.min(200, available)));
    }
    setIsOpen((prev) => !prev);
  }

  function handleSelect(optionValue) {
    onChange?.({
      target: {
        name,
        value: optionValue,
      },
    });
    setIsOpen(false);
  }

  const triggerState = error
    ? "bg-red-50/90 ring-1 ring-red-300"
    : isOpen
      ? "bg-white lg:bg-[#E9EFF6] ring-2 ring-brand-primary/20"
      : "bg-white/90 hover:bg-white lg:bg-[#F1F5F9] lg:hover:bg-[#EAEFF5]";

  const labelColor = error
    ? "text-status-destructive"
    : isOpen
      ? "text-brand-primary"
      : "text-fg-secondary";

  return (
    <div ref={wrapperRef} className={`space-y-1.5 ${className}`}>
      {/* Mobile external label */}
      <label
        htmlFor={triggerId}
        className={`block text-[12px] font-medium leading-4 transition-colors lg:hidden ${
          error ? "text-status-destructive" : "text-fg-primary"
        }`}
      >
        {label}
      </label>

      <div className="relative">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-invalid={Boolean(error)}
          onClick={handleToggle}
          className={`w-full rounded-xl lg:rounded-2xl px-4 py-3 text-left transition-all duration-150 cursor-pointer focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed ${triggerState}`}
        >
          {/* Desktop stacked inner label */}
          <span
            className={`hidden lg:block text-[12px] font-medium leading-4 mb-0.5 transition-colors ${labelColor}`}
          >
            {label}
          </span>

          <span className="flex items-center justify-between gap-2">
            <span
              className={`truncate text-[13px] lg:text-[15px] font-normal lg:font-medium ${
                selectedOption ? "text-fg-primary" : "text-slate-400"
              }`}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-fg-secondary transition-transform duration-150 ${
                isOpen ? "rotate-180 text-brand-primary" : ""
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {/* Bento Card Dropdown Menu (always below) */}
        {isOpen && (
          <div
            id={listboxId}
            role="listbox"
            aria-labelledby={triggerId}
            className="absolute left-0 right-0 top-full z-30 mt-2 rounded-[20px] border border-border-default bg-bg-surface p-2 shadow-obsidian"
          >
            <div
              style={{ maxHeight: `${listMaxHeight}px` }}
              className="overflow-y-auto space-y-1"
            >
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[14px] transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-bg-bento-tint/80 text-brand-primary font-semibold"
                        : "text-fg-primary hover:bg-bg-subtle font-medium"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary text-white">
                        <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {error ? (
        <p className="px-1 text-[12px] font-medium text-status-destructive">
          {error}
        </p>
      ) : helperText ? (
        <p className="hidden lg:block px-1 text-[12px] text-fg-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
