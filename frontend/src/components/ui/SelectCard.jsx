import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Reusable CekEndorse Card-Style Dropdown Select:
 * - Clean inset chevron (right-3.5) so arrow never crowds the right border
 * - Soft rounded-2xl white floating card menu with shadow-bento
 * - Supports keyboard Escape, click-outside dismiss, disabled state, and string/number values
 */
export function SelectCard({
  id,
  name,
  value,
  onChange,
  options = [],
  placeholder = "Pilih...",
  disabled = false,
  ariaLabel,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const normalizedOptions = options.map((opt) =>
    typeof opt === "string" || typeof opt === "number"
      ? { value: opt, label: String(opt) }
      : { value: opt.value, label: opt.label },
  );

  const selectedOption = normalizedOptions.find(
    (opt) => String(opt.value) === String(value),
  );

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleSelect(optValue) {
    onChange(optValue);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {/* Hidden input preserves form semantics & DevTools name/id */}
      {name && <input type="hidden" name={name} value={value ?? ""} />}

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl bg-brand-primary/6 pl-3.5 pr-3.5 text-left text-[13.5px] font-semibold text-fg-primary transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? "bg-white ring-2 ring-brand-primary/25" : "hover:bg-brand-primary/10"
        }`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-fg-secondary transition-transform duration-200 ${
            open ? "rotate-180 text-brand-primary" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-labelledby={id}
          className="absolute left-0 right-0 z-40 mt-1.5 max-h-56 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-bento ring-1 ring-inset ring-border-default/70"
        >
          {normalizedOptions.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <li key={String(opt.value)} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => handleSelect(opt.value)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
                    isSelected
                      ? "bg-brand-primary/10 font-semibold text-brand-primary"
                      : "font-medium text-fg-primary hover:bg-brand-primary/6"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-brand-primary"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
