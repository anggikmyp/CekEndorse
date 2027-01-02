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
 * Refined Semi-Donut Risk Gauge:
 * - Smooth rounded-cap progress arc over subtle translucent track (no cluttered floating bubbles)
 * - Clean centered count + label aligned inside the arch
 */
function RiskSegmentedGauge({ highCount = 0, mediumCount = 0 }) {
  const totalFlags = Math.min(highCount + mediumCount, TOTAL_RISK_CATEGORIES);
  const riskPct = Math.round((totalFlags / TOTAL_RISK_CATEGORIES) * 100);

  const cx = 100;
  const cy = 92;
  const r = 72;
  const strokeW = 14;

  // Angles: 180 deg = far left, 0 deg = far right
  const riskEnd = Math.max(180 - (riskPct / 100) * 180, 0);

  const riskArcColor =
    highCount > 0 ? "#FCA5A5" : mediumCount > 0 ? "#FCD34D" : "#6EE7B7";

  return (
    <div className="relative h-[104px] w-[172px] xl:h-[112px] xl:w-[186px] shrink-0 select-none">
      <svg
        viewBox="0 0 200 108"
        aria-hidden="true"
        className="h-full w-full overflow-visible"
      >
        {/* Full Subtle Track Arc */}
        <path
          d={describeArc(cx, cy, r, 180, 0)}
          fill="none"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={strokeW}
          strokeLinecap="round"
        />

        {/* Active Risk Progress Arc */}
        {riskPct > 0 && (
          <path
            d={describeArc(cx, cy, r, 180, riskEnd)}
            fill="none"
            stroke={riskArcColor}
            strokeWidth={strokeW}
            strokeLinecap="round"
            pathLength="1"
            className="gauge-arc-draw"
          />
        )}
      </svg>

      {/* Center Value & Label */}
      <div className="absolute inset-x-0 bottom-1.5 flex flex-col items-center text-center">
        <p className="text-[28px] xl:text-[31px] font-bold leading-none text-white tabular-nums">
          {totalFlags}
          <span className="text-[14px] font-semibold text-white/70">
            /{TOTAL_RISK_CATEGORIES}
          </span>
        </p>
        <p className="mt-1 text-[11px] font-medium text-white/80">
          Perlu Dicek
        </p>
      </div>
    </div>
  );
}

function buildRiskSentence(highCount, mediumCount) {
  if (highCount > 0 && mediumCount > 0) {
    return `Ada ${highCount} hal penting dan ${mediumCount} hal tambahan yang sebaiknya Anda periksa sebelum membalas.`;
  }
  if (highCount > 0) {
    return `Ada ${highCount} hal penting yang sebaiknya Anda periksa sebelum membalas tawaran ini.`;
  }
  if (mediumCount > 0) {
    return `Ada ${mediumCount} hal yang sebaiknya Anda pastikan dulu ke brand sebelum membalas.`;
  }
  return "Tidak ada tanda bahaya menonjol pada pesan tawaran ini.";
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
      label: "Konten",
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
      {/* Left Card (6 cols): Indikasi Risiko + Clean Semi-Donut Gauge */}
      <section
        aria-label="Indikasi Risiko"
        className="lg:col-span-6 min-h-[140px] xl:min-h-[152px] rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] px-6 py-5 text-white shadow-bento flex items-center justify-between gap-6"
      >
        <div className="min-w-0 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <h2 className="text-[18px] xl:text-[20px] font-bold tracking-[-0.02em] leading-snug text-white">
              {riskHeadline}
            </h2>
            <p className="text-[12.5px] xl:text-[13px] text-white/85 leading-relaxed">
              {buildRiskSentence(highCount, mediumCount)}
            </p>
          </div>

          {/* Clean Minimal Inline Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-medium text-white/90 tabular-nums">
            {highCount > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-red-300" />
                <span>{highCount} Penting</span>
              </span>
            )}
            {mediumCount > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-300" />
                <span>{mediumCount} Perlu Klarifikasi</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-white/40" />
              <span>
                {Math.max(0, TOTAL_RISK_CATEGORIES - highCount - mediumCount)}{" "}
                Aman
              </span>
            </span>
          </div>
        </div>

        <RiskSegmentedGauge highCount={highCount} mediumCount={mediumCount} />
      </section>

      {/* Right Card (6 cols): Anggaran, Konten, Jadwal Tayang */}
      <section
        aria-label="Ringkasan Anggaran, Konten, dan Jadwal Tayang"
        className="lg:col-span-6 min-h-[140px] xl:min-h-[152px] rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] px-6 py-5 text-white shadow-bento flex flex-col justify-between gap-3"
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
