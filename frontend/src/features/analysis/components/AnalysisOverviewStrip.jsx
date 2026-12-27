import { Calendar, Layers, Wallet } from "lucide-react";

const TOTAL_RISK_CATEGORIES = 6;

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startAngleDeg, endAngleDeg) {
  const start = polarToCartesian(cx, cy, r, startAngleDeg);
  const end = polarToCartesian(cx, cy, r, endAngleDeg);
  const sweep = startAngleDeg - endAngleDeg;
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * Segmented Semi-Donut Gauge inspired by the reference:
 * - Two thick arc segments with clean gap (Risk % vs Safe %)
 * - Floating white circular percentage pills centered on each arc segment
 * - Large centered count + label inside the arch
 */
function RiskSegmentedGauge({ highCount = 0, mediumCount = 0 }) {
  const totalFlags = Math.min(highCount + mediumCount, TOTAL_RISK_CATEGORIES);
  const riskPct = Math.round((totalFlags / TOTAL_RISK_CATEGORIES) * 100);
  const safePct = 100 - riskPct;

  const cx = 115;
  const cy = 106;
  const r = 76;
  const strokeW = 19;

  // Angles: 180 deg = far left, 0 deg = far right
  const splitAngle = 180 - (riskPct / 100) * 180;
  const gapDeg = riskPct > 0 && safePct > 0 ? 5 : 0;

  const riskStart = 180;
  const riskEnd = Math.max(splitAngle + gapDeg / 2, 0);
  const safeStart = Math.min(splitAngle - gapDeg / 2, 180);
  const safeEnd = 0;

  const riskMidAngle = (riskStart + riskEnd) / 2;
  const safeMidAngle = (safeStart + safeEnd) / 2;

  const riskBadgePos = polarToCartesian(cx, cy, r, riskMidAngle);
  const safeBadgePos = polarToCartesian(cx, cy, r, safeMidAngle);

  const riskArcColor =
    highCount > 0 ? "#FCA5A5" : mediumCount > 0 ? "#FCD34D" : "#6EE7B7";

  return (
    <div className="relative h-[108px] w-[190px] xl:h-[120px] xl:w-[210px] shrink-0 select-none">
      <svg
        viewBox="0 0 230 124"
        aria-hidden="true"
        className="h-full w-full overflow-visible"
      >
        {/* Left Segment: Risk */}
        {riskPct > 0 && (
          <path
            d={describeArc(cx, cy, r, riskStart, riskEnd)}
            fill="none"
            stroke={riskArcColor}
            strokeWidth={strokeW}
            strokeLinecap="butt"
          />
        )}

        {/* Right Segment: Safe */}
        {safePct > 0 && (
          <path
            d={describeArc(cx, cy, r, safeStart, safeEnd)}
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth={strokeW}
            strokeLinecap="butt"
          />
        )}
      </svg>

      {/* Floating White Circular Percentage Badge — Risk Segment */}
      {riskPct > 0 && (
        <span
          aria-hidden="true"
          style={{
            left: `${(riskBadgePos.x / 230) * 100}%`,
            top: `${(riskBadgePos.y / 124) * 100}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-bg-surface text-[11px] font-bold text-fg-primary shadow-btn tabular-nums"
        >
          {riskPct}%
        </span>
      )}

      {/* Floating White Circular Percentage Badge — Safe Segment */}
      {safePct > 0 && (
        <span
          aria-hidden="true"
          style={{
            left: `${(safeBadgePos.x / 230) * 100}%`,
            top: `${(safeBadgePos.y / 124) * 100}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-bg-surface text-[11px] font-bold text-fg-primary shadow-btn tabular-nums"
        >
          {safePct}%
        </span>
      )}

      {/* Center Value & Label */}
      <div className="absolute inset-x-0 bottom-2 flex flex-col items-center text-center">
        <p className="text-[28px] xl:text-[32px] font-bold leading-none text-white tabular-nums">
          {totalFlags}
          <span className="text-[14px] font-semibold text-white/75">
            /{TOTAL_RISK_CATEGORIES}
          </span>
        </p>
        <p className="mt-1 text-[11px] font-medium text-white/80">
          Indikasi Risiko
        </p>
      </div>
    </div>
  );
}

function buildRiskSentence(highCount, mediumCount) {
  if (highCount > 0 && mediumCount > 0) {
    return `Terdapat indikasi ${highCount} risiko tinggi dan ${mediumCount} risiko sedang yang perlu ditinjau sebelum membalas tawaran.`;
  }
  if (highCount > 0) {
    return `Terdapat indikasi ${highCount} risiko tinggi yang perlu ditinjau sebelum membalas tawaran.`;
  }
  if (mediumCount > 0) {
    return `Terdapat indikasi ${mediumCount} risiko sedang yang perlu diklarifikasi sebelum membalas tawaran.`;
  }
  return "Tidak terdapat indikasi risiko mencolok pada pesan tawaran ini.";
}

/**
 * Top Overview Strip for Tinjau Detail — styled like Dashboard Calendar / Agenda Bulan Ini:
 * - Both cards use blue gradient (#2563EB -> #5492FF) + shadow-bento with generous balanced height
 * - Left (6 cols): Indikasi Risiko + Segmented Semi-Donut Gauge with floating % bubbles
 * - Right (6 cols): Ringkasan Tawaran (Anggaran, Deliverable, Jadwal Tayang) in frosted translucent cards
 */
export function AnalysisOverviewStrip({ extracted, riskSummary }) {
  const highCount = riskSummary?.highCount ?? 0;
  const mediumCount = riskSummary?.mediumCount ?? 0;

  const riskHeadline =
    highCount > 0
      ? "Perlu Perhatian Sebelum Balas"
      : mediumCount > 0
        ? "Ada Hal yang Perlu Diklarifikasi"
        : "Tidak Ada Tanda Bahaya Utama";

  const dealItems = [
    {
      key: "budget",
      label: "Anggaran",
      value: extracted?.budgetDisplay || "Tidak ditemukan",
      icon: Wallet,
      isConflict: false,
    },
    {
      key: "deliverable",
      label: "Deliverable",
      value:
        [extracted?.contentQuantity, extracted?.contentType]
          .filter(Boolean)
          .join(" · ") || "Tidak ditemukan",
      icon: Layers,
      isConflict: false,
    },
    {
      key: "deadline",
      label: "Jadwal Tayang",
      value: extracted?.deadline || "Tidak ditemukan",
      icon: Calendar,
      isConflict: Boolean(extracted?.hasScheduleConflict),
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5 items-stretch">
      {/* Left Card (6 cols): Indikasi Risiko + Segmented Semi-Donut Gauge */}
      <section
        aria-label="Indikasi Risiko"
        className="lg:col-span-6 min-h-[132px] xl:min-h-[148px] rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] px-6 py-4 xl:py-4.5 text-white shadow-bento flex items-center justify-between gap-5"
      >
        <div className="min-w-0 space-y-2">
          <h2 className="text-[19px] xl:text-[21px] font-bold tracking-[-0.02em] leading-snug text-white">
            {riskHeadline}
          </h2>
          <p className="text-[12.5px] xl:text-[13px] text-white/85 leading-relaxed">
            {buildRiskSentence(highCount, mediumCount)}
          </p>
        </div>

        <RiskSegmentedGauge highCount={highCount} mediumCount={mediumCount} />
      </section>

      {/* Right Card (6 cols): Anggaran, Deliverable, Jadwal Tayang (Agenda Bulan Ini style) */}
      <section
        aria-label="Ringkasan Anggaran, Deliverable, dan Jadwal Tayang"
        className="lg:col-span-6 min-h-[132px] xl:min-h-[148px] rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] px-5 py-4 xl:px-6 xl:py-4.5 text-white shadow-bento flex flex-col justify-between gap-2.5"
      >
        <p className="text-[12px] font-bold uppercase tracking-wider text-white/85">
          Ringkasan Tawaran
        </p>

        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
          {dealItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className={`rounded-2xl px-4 py-3 flex flex-col justify-between gap-2 ${
                  item.isConflict
                    ? "bg-amber-400/20 ring-1 ring-inset ring-amber-300/70"
                    : "bg-white/12"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11.5px] font-semibold ${
                      item.isConflict ? "text-amber-200" : "text-white/80"
                    }`}
                  >
                    {item.label}
                  </span>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      item.isConflict ? "text-amber-200" : "text-white/80"
                    }`}
                    aria-hidden="true"
                  />
                </div>

                <p
                  className={`truncate text-[14px] xl:text-[15px] font-bold tabular-nums ${
                    item.isConflict ? "text-amber-100" : "text-white"
                  }`}
                >
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
