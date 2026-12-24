import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

const TONE_MAP = {
  success: {
    Icon: CheckCircle2,
    card: "border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-white to-white",
    well: "bg-emerald-100 text-status-success",
  },
  warning: {
    Icon: AlertTriangle,
    card: "border-amber-200 bg-gradient-to-r from-amber-50/90 via-white to-white",
    well: "bg-amber-100 text-status-warning",
  },
  error: {
    Icon: XCircle,
    card: "border-red-200 bg-gradient-to-r from-red-50/90 via-white to-white",
    well: "bg-red-100 text-status-destructive",
  },
  info: {
    Icon: Info,
    card: "border-blue-200 bg-gradient-to-r from-blue-50/90 via-white to-white",
    well: "bg-blue-100 text-status-info",
  },
};

/**
 * Left-Wash Inline Alert Card/Pill with circular Lucide icon well.
 */
export function InlineAlert({ tone = "info", title, message, className = "" }) {
  const config = TONE_MAP[tone] || TONE_MAP.info;
  const { Icon } = config;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${config.card} ${className}`}
    >
      <span
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${config.well}`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 text-left">
        {title && (
          <p className="text-[13px] font-semibold text-fg-primary leading-5">
            {title}
          </p>
        )}
        {message && (
          <p className="text-[13px] text-fg-secondary leading-5">{message}</p>
        )}
      </div>
    </div>
  );
}
