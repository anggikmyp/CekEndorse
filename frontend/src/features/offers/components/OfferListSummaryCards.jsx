import { useMemo } from "react";
import { AnimatedNumber } from "@/components/ui/AnimatedRupiah";

function toDateKey(rawDate) {
  if (!rawDate) return null;
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Generates a smooth cubic Bezier SVG path through normalized points
 * inside viewBox 0..180 x 0..68, clamping control points so spikes never overshoot bounds.
 */
function buildSmoothCurvePath(points) {
  if (!points.length) return "";
  if (points.length === 1) {
    return `M 2 ${points[0].y.toFixed(2)} L 174 ${points[0].y.toFixed(2)}`;
  }

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.min(Math.max(p1.y + (p2.y - p0.y) / 6, 8), 60);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.min(Math.max(p2.y - (p3.y - p1.y) / 6, 8), 60);

    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

function buildSparklineGeometry(series) {
  const safeSeries = series.length >= 2 ? series : [0, ...(series.length ? series : [0])];
  const maxVal = Math.max(...safeSeries, 1);
  const allZero = safeSeries.every((v) => v === 0);

  const count = safeSeries.length;
  const points = safeSeries.map((val, idx) => {
    const x = 4 + (idx / (count - 1)) * 170;
    const y = allZero ? 58 : 58 - (val / maxVal) * 46;
    return { x, y };
  });

  const curvePath = buildSmoothCurvePath(points);
  const first = points[0];
  const last = points[points.length - 1];
  const areaPath = `${curvePath} L ${last.x.toFixed(2)} 68 L ${first.x.toFixed(2)} 68 Z`;

  return {
    curvePath,
    areaPath,
    endPoint: last,
  };
}

function SmoothSparkline({ id, geometry, stroke, fill }) {
  const clipId = `${id}-clip`;
  return (
    <svg
      key={geometry.curvePath}
      viewBox="0 0 180 68"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-14 [@media(min-width:1280px)_and_(min-height:860px)]:h-22 w-full overflow-visible"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity="0.34" />
          <stop offset="85%" stopColor={fill} stopOpacity="0.05" />
          <stop offset="100%" stopColor={fill} stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect
            x="0"
            y="-4"
            width="184"
            height="76"
            className="graph-reveal-rect"
          />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <path d={geometry.areaPath} fill={`url(#${id})`} />
        <path
          d={geometry.curvePath}
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <circle
        cx={geometry.endPoint.x}
        cy={geometry.endPoint.y}
        r="3.25"
        fill={stroke}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="2"
        className="sparkline-draw-dot"
      />
    </svg>
  );
}

/**
 * 4 Data-Driven Blue-Gradient KPI Smooth-Curve Cards for Daftar Tawaran Endorse:
 * - Curves dynamically reflect simultaneous incoming offer spikes per day for each category
 * - Compact height on laptop, taller on large desktop (>= 1280x860)
 */
export function OfferListSummaryCards({
  offers = [],
  totalCount = 0,
  newCount = 0,
  riskCount = 0,
  approvalCount = 0,
}) {
  const seriesByMetric = useMemo(() => {
    const datedOffers = offers
      .map((item) => ({ item, key: toDateKey(item.createdAt) }))
      .filter((entry) => Boolean(entry.key));

    if (datedOffers.length === 0) {
      return {
        total: [0, 0, 0, 0],
        risk: [0, 0, 0, 0],
        approval: [0, 0, 0, 0],
        unanalyzed: [0, 0, 0, 0],
      };
    }

    const sortedKeys = Array.from(
      new Set(datedOffers.map((entry) => entry.key)),
    ).sort();

    // Build continuous daily timeline from earliest to latest offer date (capped at last 10 days)
    const startDate = new Date(`${sortedKeys[0]}T00:00:00`);
    const endDate = new Date(`${sortedKeys[sortedKeys.length - 1]}T00:00:00`);
    const timelineKeys = [];
    const cursor = new Date(startDate);
    while (cursor <= endDate && timelineKeys.length < 14) {
      timelineKeys.push(toDateKey(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    if (timelineKeys.length < 2) {
      const prev = new Date(startDate);
      prev.setDate(prev.getDate() - 1);
      timelineKeys.unshift(toDateKey(prev));
    }

    const buckets = Object.fromEntries(
      timelineKeys.map((k) => [
        k,
        { total: 0, risk: 0, approval: 0, unanalyzed: 0 },
      ]),
    );

    for (const { item, key } of datedOffers) {
      const bucket = buckets[key];
      if (!bucket) continue;
      bucket.total += 1;
      if (item.category === "risk") bucket.risk += 1;
      if (item.category === "approval") bucket.approval += 1;
      if (!item.isAnalyzed) bucket.unanalyzed += 1;
    }

    return {
      total: timelineKeys.map((k) => buckets[k].total),
      risk: timelineKeys.map((k) => buckets[k].risk),
      approval: timelineKeys.map((k) => buckets[k].approval),
      unanalyzed: timelineKeys.map((k) => buckets[k].unanalyzed),
    };
  }, [offers]);

  const cards = useMemo(
    () => [
      {
        key: "total",
        label: "Total Tawaran",
        value: totalCount,
        sparkId: "offer-kpi-total-green",
        stroke: "#6EE7B7",
        fill: "#34D399",
        geometry: buildSparklineGeometry(seriesByMetric.total),
      },
      {
        key: "risk",
        label: "Yang Berisiko",
        value: riskCount,
        sparkId: "offer-kpi-risk-red",
        stroke: "#FCA5A5",
        fill: "#F87171",
        geometry: buildSparklineGeometry(seriesByMetric.risk),
      },
      {
        key: "approval",
        label: "Menunggu Approval",
        value: approvalCount,
        sparkId: "offer-kpi-approval-amber",
        stroke: "#FCD34D",
        fill: "#FBBF24",
        geometry: buildSparklineGeometry(seriesByMetric.approval),
      },
      {
        key: "unanalyzed",
        label: "Belum Dianalisis",
        value: newCount,
        sparkId: "offer-kpi-new-white",
        stroke: "#FFFFFF",
        fill: "#FFFFFF",
        geometry: buildSparklineGeometry(seriesByMetric.unanalyzed),
      },
    ],
    [totalCount, riskCount, approvalCount, newCount, seriesByMetric],
  );

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
      {cards.map((card) => (
        <section
          key={card.key}
          aria-label={card.label}
          className="min-h-[100px] [@media(min-width:1280px)_and_(min-height:860px)]:min-h-[144px] rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] px-4 py-4 [@media(min-width:1280px)_and_(min-height:860px)]:px-6 [@media(min-width:1280px)_and_(min-height:860px)]:py-6 text-white shadow-bento flex items-center justify-between gap-3.5 overflow-hidden"
        >
          <div className="shrink-0 max-w-[46%]">
            <p className="text-[12px] [@media(min-width:1280px)_and_(min-height:860px)]:text-[13.5px] font-medium text-white/85 leading-snug">
              {card.label}
            </p>
            <p className="mt-1.5 [@media(min-width:1280px)_and_(min-height:860px)]:mt-2.5 text-[26px] [@media(min-width:1280px)_and_(min-height:860px)]:text-[34px] font-bold tracking-[-0.025em] text-white tabular-nums leading-none">
              <AnimatedNumber value={card.value} />
            </p>
          </div>

          <div className="flex-1 min-w-0">
            <SmoothSparkline
              id={card.sparkId}
              geometry={card.geometry}
              stroke={card.stroke}
              fill={card.fill}
            />
          </div>
        </section>
      ))}
    </div>
  );
}
