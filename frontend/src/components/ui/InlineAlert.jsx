import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

const TONE_MAP = {
  success: {
    Icon: CheckCircle2,
    card: "bg-gradient-to-r from-emerald-100/75 via-white to-white shadow-bento",
    well: "bg-emerald-200/80 text-status-success",
  },
  warning: {
    Icon: AlertTriangle,
    card: "bg-gradient-to-r from-amber-100/80 via-white to-white shadow-bento",
    well: "bg-amber-200/80 text-status-warning",
  },
  error: {
    Icon: XCircle,
    card: "bg-gradient-to-r from-red-100/80 via-white to-white shadow-bento",
    well: "bg-red-200/80 text-status-destructive",
  },
  info: {
    Icon: Info,
    card: "bg-gradient-to-r from-blue-100/80 via-white to-white shadow-bento",
    well: "bg-blue-200/80 text-status-info",
  },
};

/**
 * Stroke-free Left-Wash Inline Alert Card/Pill with circular Lucide icon well and shadow.
 */
export function InlineAlert({ tone = "info", title, message, className = "" }) {
  const config = TONE_MAP[tone] || TONE_MAP.info;
  const { Icon } = config;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${config.card} ${className}`}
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
