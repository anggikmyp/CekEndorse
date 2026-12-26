import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

/**
 * Desktop White Bento Card: Tawaran Terevaluasi with SVG Donut Progress Ring.
 */
export function EvaluationProgressCard({ evaluatedCount = 0, target = 10 }) {
  const safeTarget = Math.max(target, 1);
  const ratio = Math.min(1, Math.max(0, evaluatedCount / safeTarget));
  const percent = Math.round(ratio * 100);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - ratio);

  return (
    <section
      aria-label="Tawaran Terevaluasi"
      className="rounded-[24px] border border-border-default/80 bg-bg-surface p-6 shadow-bento flex items-center justify-between gap-4"
    >
      <div className="flex flex-col justify-between self-stretch min-w-0">
        <div>
          <h2 className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
            Tawaran Terevaluasi
          </h2>
          <p className="mt-0.5 text-[12.5px] text-fg-muted">
            Ekstraksi &amp; cek risiko selesai
          </p>
        </div>

        <Link
          to="/creator/offers"
          className="mt-5 inline-flex items-center gap-2 text-[13.5px] font-semibold text-fg-primary hover:text-brand-primary transition-colors w-fit"
        >
          <span>Buka Daftar</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary text-white shadow-blue-cta">
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </div>

      {/* SVG Donut Chart */}
      <div className="relative flex h-[112px] w-[112px] shrink-0 items-center justify-center">
        <svg
          className="h-full w-full -rotate-90"
          viewBox="0 0 112 112"
          aria-hidden="true"
        >
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="10"
          />
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="#2563EB"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-500"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-medium text-fg-muted">Target</span>
          <span className="text-[18px] font-bold text-fg-primary tabular-nums leading-tight">
            {evaluatedCount} / {safeTarget}
          </span>
        </div>

        <span className="absolute -right-1 top-1 rounded-full bg-bg-bento-tint border border-white px-2 py-0.5 text-[11px] font-bold text-brand-primary shadow-sm tabular-nums">
          {percent}%
        </span>
      </div>
    </section>
  );
}
