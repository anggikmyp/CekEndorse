import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary:
    "bg-brand-primary text-white shadow-btn hover:bg-blue-700 active:bg-blue-800 focus-visible:ring-2 focus-visible:ring-brand-primary/40",
  obsidian:
    "bg-bg-obsidian text-white shadow-btn hover:bg-slate-800 active:bg-slate-900 focus-visible:ring-2 focus-visible:ring-bg-obsidian/40",
  white:
    "bg-bg-surface text-fg-primary border border-border-default shadow-btn hover:bg-slate-50 active:bg-slate-100 focus-visible:ring-2 focus-visible:ring-brand-primary/30",
  subtle:
    "bg-bg-subtle text-fg-secondary shadow-btn hover:bg-slate-200/70 active:bg-slate-200 focus-visible:ring-2 focus-visible:ring-slate-300",
  destructive:
    "bg-status-destructive text-white shadow-btn hover:bg-red-700 active:bg-red-800 focus-visible:ring-2 focus-visible:ring-red-400",
  strokePrimary:
    "bg-bg-surface text-brand-primary border border-brand-primary shadow-btn hover:bg-brand-primary/10 active:bg-brand-primary/20 focus-visible:ring-2 focus-visible:ring-brand-primary/30",
};

/**
 * All-Pill Button System (radius: 999px) per CekEndorse Design System v2.0 Bento.
 */
export function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  fullWidth = false,
  isLoading = false,
  loadingText,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = "",
  ...rest
}) {
  const isDisabled = disabled || isLoading;
  const sizeClass =
    size === "sm"
      ? "px-4 py-2 text-[13px] min-h-[36px]"
      : "px-5 py-2.5 text-[13.5px] min-h-[44px] lg:px-6 lg:py-3.5 lg:text-[15px] lg:min-h-[50px]";

  const baseClass =
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 cursor-pointer select-none outline-none disabled:cursor-not-allowed";

  const stateClass = isLoading
    ? "bg-bg-obsidian-elevated text-white opacity-95"
    : isDisabled
      ? "bg-border-default text-slate-400 shadow-none border-transparent"
      : VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`${baseClass} ${sizeClass} ${stateClass} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...rest}
    >
      {isLoading ? (
        <>
          <Loader2
            className="h-4 w-4 animate-spin shrink-0"
            aria-hidden="true"
          />
          <span>{loadingText || children}</span>
        </>
      ) : (
        <>
          {LeftIcon && (
            <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{children}</span>
          {RightIcon && (
            <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
        </>
      )}
    </button>
  );
}
