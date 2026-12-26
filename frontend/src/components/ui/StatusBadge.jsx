import { AlertTriangle, Check, Info, XCircle } from "lucide-react";

const STATUS_STYLES = {
  success: {
    Icon: Check,
    pill: "bg-emerald-100/80",
    well: "bg-emerald-200/80 text-status-success",
  },
  warning: {
    Icon: AlertTriangle,
    pill: "bg-amber-100/85",
    well: "bg-amber-200/80 text-status-warning",
  },
  destructive: {
    Icon: XCircle,
    pill: "bg-red-100/80",
    well: "bg-red-200/80 text-status-destructive",
  },
  info: {
    Icon: Info,
    pill: "bg-blue-100/80",
    well: "bg-blue-200/80 text-status-info",
  },
  neutral: {
    Icon: Info,
    pill: "bg-slate-200/75",
    well: "bg-slate-300/80 text-status-neutral",
  },
};

/**
 * Semantic Status Badge: Stroke-free Soft Pastel Pill + Circular Lucide Icon Well + #0B1220 text.
 */
export function StatusBadge({ tone = "neutral", label, className = "" }) {
  const style = STATUS_STYLES[tone] || STATUS_STYLES.neutral;
  const { Icon } = style;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold text-fg-primary whitespace-nowrap ${style.pill} ${className}`}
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
