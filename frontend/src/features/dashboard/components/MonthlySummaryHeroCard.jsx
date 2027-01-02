import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { AnimatedRupiah } from "@/components/ui/AnimatedRupiah";
import { formatRupiah, formatRupiahCompact } from "../utils/dashboardMetrics";

/**
 * Smooth cubic Bezier path through normalized points (0..100 x 0..100)
 * using Catmull-Rom conversion so the curve rises and falls naturally per project rate.
 */
function buildSmoothCurvePath(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.min(Math.max(p1.y + (p2.y - p0.y) / 6, 4), 98);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.min(Math.max(p2.y - (p3.y - p1.y) / 6, 4), 98);

    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

const DEFAULT_STATIC_PROJECTS = [
  {
    id: "static-1",
    brand: "Sora Beauty",
    deliverable: "1 IG Story",
    dateLabel: "04 Des",
    amount: 1_800_000,
  },
  {
    id: "static-2",
    brand: "Kopi Nalar",
    deliverable: "1 IG Reels",
    dateLabel: "09 Des",
    amount: 3_100_000,
  },
  {
    id: "static-3",
    brand: "Velo Drink",
    deliverable: "1 TikTok Video",
    dateLabel: "14 Des",
    amount: 2_200_000,
  },
  {
    id: "static-4",
    brand: "Loka Coffee",
    deliverable: "1 IG Reels Review",
    dateLabel: "19 Des",
    amount: 3_200_000,
  },
  {
    id: "static-5",
    brand: "Kopi Senja",
    deliverable: "2 IG Reels + 3 Story",
    dateLabel: "24 Des",
    amount: 4_800_000,
  },
  {
    id: "static-6",
    brand: "NusaWear Studio",
    deliverable: "1 TikTok + Whitelisting",
    dateLabel: "29 Des",
    amount: 3_300_000,
  },
];

/**
 * Single White Bento Card: Potensi Nilai Deal (per-project monthly rate curve).
 * - White background + shadow-bento matching other dashboard cards
 * - Smooth blue area curve rising & falling according to each project's rate
 * - Crisp HTML axes, perfect-circle active point, and interactive hover tooltip per project
 */
export function MonthlySummaryHeroCard({ summary }) {
  const rawProjects = summary?.dealProjects;
  const dealProjects =
    Array.isArray(rawProjects) && rawProjects.length > 0
      ? rawProjects
      : DEFAULT_STATIC_PROJECTS;

  const potentialDealValue =
    summary?.potentialDealValue > 0
      ? summary.potentialDealValue
      : dealProjects.reduce((acc, item) => acc + (item.amount || 0), 0);

  const monthLabel = summary?.monthLabel || "Desember 2026";
  const dateRangeLabel = summary?.dateRangeLabel || "1 Des 2026 – 31 Des 2026";

  const [hoveredIdx, setHoveredIdx] = useState(null);

  const chartModel = useMemo(() => {
    const maxAmount = Math.max(
      ...dealProjects.map((p) => p.amount || 0),
      1_000_000,
    );
    const yMax = Math.ceil((maxAmount * 1.15) / 1_000_000) * 1_000_000;

    // Top-to-bottom Y-axis labels
    const yTicks = [1, 0.66, 0.33, 0].map((ratio) => {
      const val = Math.round((yMax * ratio) / 100_000) * 100_000;
      return {
        value: val,
        label: val === 0 ? "0" : formatRupiahCompact(val).replace("Rp ", ""),
        yPct: (1 - ratio) * 100,
      };
    });

    const count = dealProjects.length;
    const points = dealProjects.map((proj, idx) => {
      // Pad slightly inside 3%..97% so first & last dots aren't clipped
      const x = count === 1 ? 50 : 3 + (idx / (count - 1)) * 94;
      const ratio = Math.min(Math.max((proj.amount || 0) / yMax, 0), 1);
      const y = 96 - ratio * 88;
      return {
        ...proj,
        x,
        y,
      };
    });

    const linePath = buildSmoothCurvePath(points);
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} 100 L ${points[0].x.toFixed(2)} 100 Z`
        : "";

    return {
      yTicks,
      points,
      linePath,
      areaPath,
    };
  }, [dealProjects]);

  const activePoint =
    hoveredIdx !== null && chartModel.points[hoveredIdx]
      ? chartModel.points[hoveredIdx]
      : null;

  return (
    <section
      aria-label="Potensi Nilai Deal"
      className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-4 sm:p-5 text-white shadow-bento flex flex-col h-full min-h-0"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3 mb-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] lg:text-[18px] font-bold tracking-[-0.015em] text-white">
              Potensi Nilai Deal
            </h2>
            <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
              {dealProjects.length} proyek
            </span>
          </div>
          <p className="mt-1 text-[22px] lg:text-[26px] font-bold tracking-[-0.025em] text-white tabular-nums leading-tight">
            <AnimatedRupiah value={potentialDealValue} />
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-semibold text-white">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{monthLabel}</span>
          </span>
          <p className="mt-1 text-[11px] text-white/75 tabular-nums">
            {dateRangeLabel}
          </p>
        </div>
      </div>

      {/* Interactive Smooth White Area Chart on Blue Gradient */}
      {dealProjects.length === 0 ? (
        <div className="flex-1 flex items-center justify-center rounded-2xl bg-white/10 px-4 py-8 text-center">
          <p className="text-[12.5px] text-white/80">
            Belum ada proyek dengan estimasi nilai deal bulan ini.
          </p>
        </div>
      ) : (
        <div className="flex-1 min-h-39 flex flex-col select-none">
          <div className="flex-1 min-h-0 flex gap-2.5">
            {/* Crisp HTML Y-Axis Labels */}
            <div className="flex flex-col justify-between py-0.5 text-right shrink-0 w-10">
              {chartModel.yTicks.map((tick) => (
                <span
                  key={tick.value}
                  className="text-[10.5px] font-medium text-white/70 tabular-nums leading-none"
                >
                  {tick.label}
                </span>
              ))}
            </div>

            {/* Plot Area */}
            <div
              className="relative flex-1 min-w-0"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Horizontal Dashed Gridlines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col justify-between"
              >
                {chartModel.yTicks.map((tick) => (
                  <div
                    key={tick.value}
                    className={`w-full border-t ${
                      tick.value === 0
                        ? "border-white/25"
                        : "border-dashed border-white/18"
                    }`}
                  />
                ))}
              </div>

              {/* Smooth White Curve + Translucent White Area Fill */}
              <svg
                key={chartModel.linePath}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                role="img"
                aria-label="Grafik nilai deal per proyek bulan ini"
                className="absolute inset-0 h-full w-full overflow-visible"
              >
                <defs>
                  <linearGradient
                    id="deal-curve-white-fill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.3" />
                    <stop offset="85%" stopColor="#FFFFFF" stopOpacity="0.05" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </linearGradient>
                  <clipPath id="dashboard-deal-curve-clip">
                    <rect
                      x="0"
                      y="-4"
                      width="104"
                      height="108"
                      className="graph-reveal-rect"
                    />
                  </clipPath>
                </defs>

                <g clipPath="url(#dashboard-deal-curve-clip)">
                  {chartModel.areaPath && (
                    <path
                      d={chartModel.areaPath}
                      fill="url(#deal-curve-white-fill)"
                    />
                  )}

                  {chartModel.linePath && (
                    <path
                      d={chartModel.linePath}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </g>
              </svg>

              {/* Vertical Hover Guide Line */}
              {activePoint && (
                <div
                  aria-hidden="true"
                  style={{ left: `${activePoint.x}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 border-l border-dashed border-white/60"
                />
              )}

              {/* Perfect-Circle Data Point Dots */}
              {chartModel.points.map((pt, idx) => {
                const isActive = hoveredIdx === idx;
                return (
                  <span
                    key={pt.id}
                    aria-hidden="true"
                    style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                    className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-all duration-150 ${
                      isActive
                        ? "h-3.5 w-3.5 bg-white ring-4 ring-white/30 z-10"
                        : "h-2 w-2 bg-brand-primary"
                    }`}
                  />
                );
              })}

              {/* Interactive Hover Hit Columns */}
              <div className="absolute inset-0 flex">
                {chartModel.points.map((pt, idx) => (
                  <button
                    key={pt.id}
                    type="button"
                    aria-label={`${pt.brand} (${pt.dateLabel}): ${formatRupiah(pt.amount)}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                    className="flex-1 h-full cursor-pointer bg-transparent outline-none"
                  />
                ))}
              </div>

              {/* Floating Project Rate Tooltip */}
              {activePoint && (
                <div
                  role="status"
                  style={{
                    left: `${Math.min(Math.max(activePoint.x, 18), 82)}%`,
                    top: `${Math.max(activePoint.y - 10, 4)}%`,
                  }}
                  className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-2xl bg-bg-surface px-3.5 py-2.5 shadow-bento min-w-43"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-bold text-fg-primary truncate">
                      {activePoint.brand}
                    </p>
                    <span className="text-[10.5px] font-medium text-fg-muted tabular-nums shrink-0">
                      {activePoint.dateLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-fg-secondary truncate">
                    {activePoint.deliverable}
                  </p>
                  <p className="mt-1 text-[13px] font-bold text-brand-primary tabular-nums">
                    {formatRupiah(activePoint.amount)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Crisp HTML X-Axis Date Labels */}
          <div className="mt-2 pl-12 flex items-center justify-between">
            {chartModel.points.map((pt, idx) => (
              <span
                key={pt.id}
                className={`text-[10.5px] tabular-nums transition-colors ${
                  hoveredIdx === idx
                    ? "font-bold text-white"
                    : "font-medium text-white/75"
                }`}
              >
                {pt.dateLabel}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
