import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Bento Soft-Filled Input with stacked inner label (radius: 16px).
 */
export function BentoField({
  label,
  name,
  type = "text",
  value,
  onChange,
  onBlur,
  placeholder,
  helperText,
  error,
  disabled = false,
  autoComplete,
  maxLength,
  labelAction,
  className = "",
}) {
  const inputId = useId();
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  const containerState = error
    ? "bg-red-50/90 ring-1 ring-red-300"
    : isFocused
      ? "bg-white lg:bg-[#E9EFF6] ring-2 ring-brand-primary/20"
      : "bg-white/90 hover:bg-white lg:bg-[#F1F5F9] lg:hover:bg-[#EAEFF5]";

  const labelColor = error
    ? "text-status-destructive"
    : isFocused
      ? "text-brand-primary"
      : "text-fg-secondary";

  return (
    <div className={`space-y-1.5 ${className}`}>
      {/* Mobile external label (matches clean mobile auth reference) */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <label
          htmlFor={inputId}
          className={`block text-[12px] font-medium leading-4 transition-colors ${
            error ? "text-status-destructive" : "text-fg-primary"
          }`}
        >
          {label}
        </label>
        {labelAction}
      </div>

      <div
        className={`rounded-xl lg:rounded-2xl px-4 py-3 transition-all duration-150 ${containerState} ${
          disabled ? "opacity-60 cursor-not-allowed" : ""
        }`}
      >
        {/* Desktop stacked inner label */}
        <div className="hidden lg:flex items-center justify-between gap-2 mb-0.5">
          <label
            htmlFor={inputId}
            className={`block text-[12px] font-medium leading-4 transition-colors ${labelColor}`}
          >
            {label}
          </label>
          {labelAction}
        </div>

        <div className="flex items-center gap-2">
          <input
            id={inputId}
            name={name}
            type={resolvedType}
            value={value}
            onChange={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={(e) => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            placeholder={placeholder}
            disabled={disabled}
            autoComplete={autoComplete}
            maxLength={maxLength}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error
                ? `${inputId}-error`
                : helperText
                  ? `${inputId}-helper`
                  : undefined
            }
            className="w-full bg-transparent text-[13px] lg:text-[15px] font-normal lg:font-medium text-fg-primary placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed"
          />

          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={disabled}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
              className="p-1 text-fg-muted hover:text-fg-primary transition-colors cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {error ? (
        <p id={`${inputId}-error`} className="px-1 text-[12px] font-medium text-status-destructive">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${inputId}-helper`} className="px-1 text-[12px] text-fg-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
