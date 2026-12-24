import { AlertTriangle, Check, Info, XCircle } from "lucide-react";

const STATUS_STYLES = {
  success: {
    Icon: Check,
    pill: "bg-emerald-50 border-emerald-200",
    well: "bg-emerald-100 text-status-success",
  },
  warning: {
    Icon: AlertTriangle,
    pill: "bg-amber-50 border-amber-200",
    well: "bg-amber-100 text-status-warning",
  },
  destructive: {
    Icon: XCircle,
    pill: "bg-red-50 border-red-200",
    well: "bg-red-100 text-status-destructive",
  },
  info: {
    Icon: Info,
    pill: "bg-blue-50 border-blue-200",
    well: "bg-blue-100 text-status-info",
  },
  neutral: {
    Icon: Info,
    pill: "bg-slate-100 border-slate-200",
    well: "bg-slate-200 text-status-neutral",
  },
};

/**
 * Semantic Status Badge: Soft Pastel Pill + Circular Lucide Icon Well + #0B1220 text.
 */
export function StatusBadge({ tone = "neutral", label, className = "" }) {
  const style = STATUS_STYLES[tone] || STATUS_STYLES.neutral;
  const { Icon } = style;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold text-fg-primary ${style.pill} ${className}`}
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full ${style.well}`}
      >
        <Icon className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <span>{label}</span>
    </span>
  );
}
