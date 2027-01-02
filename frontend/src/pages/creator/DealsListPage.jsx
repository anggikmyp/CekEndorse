import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Bell, Plus, RefreshCw, Search } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { AnimatedRupiah } from "@/components/ui/AnimatedRupiah";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRupiah } from "@/features/dashboard/utils/dashboardMetrics";
import { fetchCreatorDeals } from "@/features/deals/services/dealsApi";
import {
  DEAL_STATUS_META,
  DEAL_STATUS_ORDER,
} from "@/features/deals/services/dealsMock";
import { ApiClientError } from "@/lib/apiClient";

function formatFriendlySubtitle(subtitle) {
  if (!subtitle) return "";
  return String(subtitle)
    .replace(/^DL-\d{4}-\d+\s*·\s*/i, "")
    .replace(/Menunggu Approval\s+APR-\d{4}-\d+/i, "Menunggu persetujuan Anda")
    .replace(/\(WIB\)/g, "WIB");
}

export function DealsListPage() {
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [deals, setDeals] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeStatus, setActiveStatus] = useState("all");
  const [chartPeriod, setChartPeriod] = useState("monthly");
  const [hoveredPointIdx, setHoveredPointIdx] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetchCreatorDeals({ simulateState })
      .then((items) => {
        if (!active) return;
        setDeals(items);
        setLoadError(null);
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memuat daftar kerja sama.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [simulateState, reloadTick]);

  const counts = useMemo(() => {
    const map = Object.fromEntries(DEAL_STATUS_ORDER.map((k) => [k, 0]));
    for (const deal of deals) {
      if (map[deal.status] !== undefined) map[deal.status] += 1;
    }
    return map;
  }, [deals]);

  const totalActiveAndDoneValue = useMemo(() => {
    return deals
      .filter(
        (d) =>
          d.status === "deal" ||
          d.status === "selesai" ||
          d.status === "nego",
      )
      .reduce((sum, d) => sum + (d.amount || 0), 0);
  }, [deals]);

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deals.filter((deal) => {
      if (activeStatus !== "all" && deal.status !== activeStatus) return false;
      if (!q) return true;
      const hay = `${deal.id} ${deal.brandName} ${deal.title} ${deal.subtitle}`.toLowerCase();
      return hay.includes(q);
    });
  }, [deals, activeStatus, searchQuery]);

  const dealAndDoneCount = (counts.deal || 0) + (counts.selesai || 0);
  const negoAndWaitingCount =
    (counts.nego || 0) + (counts.menunggu_persetujuan || 0);

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Consistent CekEndorse Bento Header */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <h1 className="text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Kerja Sama Saya
            </h1>
            <span className="rounded-full bg-brand-primary/10 px-3 py-1 text-[11.5px] font-semibold text-brand-primary tabular-nums">
              {deals.length} Tercatat
            </span>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-6">
            <div className="min-w-0">
              <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                Daftar Kerja Sama
              </h1>
              <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
                Pantau perkembangan seluruh kerja sama Anda mulai dari tawaran
                baru hingga selesai tayang.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <label className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-4 h-4 w-4 text-fg-muted"
                  aria-hidden="true"
                />
                <input
                  id="deals-search"
                  name="dealsSearch"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama brand atau konten..."
                  aria-label="Cari nama brand atau konten"
                  className="h-11 w-[260px] xl:w-[290px] rounded-full border border-border-default/70 bg-bg-subtle pl-10 pr-4 text-[14px] text-fg-primary placeholder:text-fg-muted outline-none transition-all focus:bg-bg-surface focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
                />
              </label>

              <Link to="/creator/offers/new">
                <Button
                  variant="primary"
                  leftIcon={Plus}
                  className="min-h-11 py-2 px-5 text-[14px]"
                >
                  Tambah Tawaran
                </Button>
              </Link>

              <Link
                to="/creator/approvals"
                title="Daftar Persetujuan"
                aria-label="Daftar Persetujuan"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell
                  className="h-[19px] w-[19px]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </header>

        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Daftar kerja sama belum dapat dimuat"
              message={loadError}
            />
            <Button
              type="button"
              variant="white"
              size="sm"
              leftIcon={RefreshCw}
              onClick={() => {
                setIsLoading(true);
                setLoadError(null);
                setReloadTick((prev) => prev + 1);
              }}
              className="border-0"
            >
              Coba Lagi
            </Button>
          </div>
        ) : isLoading ? (
          <div className="space-y-4 animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 h-32 rounded-3xl bg-bg-surface shadow-bento" />
              <div className="lg:col-span-7 h-32 rounded-3xl bg-blue-200/60" />
            </div>
            <div className="h-80 rounded-3xl bg-bg-surface shadow-bento" />
          </div>
        ) : (
          <>
            {/* Mobile View */}
            <div className="lg:hidden space-y-4 pb-8">
              <section
                aria-label="Total Nilai Kerja Sama"
                className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-5 text-white shadow-bento space-y-1.5"
              >
                <p className="text-[12.5px] font-medium text-white/85">
                  Total Nilai Kerja Sama
                </p>
                <p className="text-[28px] font-bold tracking-[-0.025em] text-white tabular-nums leading-tight">
                  <AnimatedRupiah value={totalActiveAndDoneValue} />
                </p>
                <p className="text-[12px] text-white/85 tabular-nums">
                  {dealAndDoneCount} Sepakat &amp; Selesai ·{" "}
                  {negoAndWaitingCount} Dalam Negosiasi
                </p>
              </section>

              {filteredDeals.length === 0 ? (
                <div className="rounded-3xl bg-bg-surface p-6 text-center shadow-bento">
                  <p className="text-[14.5px] font-bold text-fg-primary">
                    Belum ada kerja sama yang cocok
                  </p>
                </div>
              ) : (
                <div className="rounded-3xl bg-bg-surface px-4 py-2 shadow-bento divide-y divide-border-default/60">
                  {filteredDeals.map((deal) => {
                    const meta =
                      DEAL_STATUS_META[deal.status] || DEAL_STATUS_META.baru;
                    return (
                      <Link
                        key={deal.id}
                        to={`/creator/deals/${encodeURIComponent(deal.id)}`}
                        className="block py-3.5 space-y-1.5 transition-colors hover:opacity-85"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="truncate text-[14.5px] font-bold text-fg-primary">
                            {deal.brandName}
                          </h2>
                          <StatusBadge
                            tone={meta.tone}
                            label={meta.shortLabel}
                            className="shrink-0"
                          />
                        </div>
                        <p className="text-[12.5px] text-fg-secondary tabular-nums">
                          {deal.mobileMeta}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop Layout inside Clean White Bento Container */}
            <div className="hidden lg:flex flex-1 flex-col gap-5 rounded-[28px] bg-bg-surface p-5 xl:p-6 shadow-bento">
              {/* Row 1: Two Blue Bento Cards (Left: Monthly Total | Right: Monthly / Weekly Trend Graph) */}
              {(() => {
                const monthlySeries = [
                  { label: "Sep", fullLabel: "September 2026", value: 6_200_000 },
                  { label: "Okt", fullLabel: "Oktober 2026", value: 9_400_000 },
                  { label: "Nov", fullLabel: "November 2026", value: 7_800_000 },
                  {
                    label: "Des",
                    fullLabel: "Desember 2026",
                    value: totalActiveAndDoneValue,
                  },
                ];

                const weeklySeries = [
                  { label: "Mgg 1", fullLabel: "Minggu 1 (Des)", value: 1_800_000 },
                  { label: "Mgg 2", fullLabel: "Minggu 2 (Des)", value: 3_200_000 },
                  { label: "Mgg 3", fullLabel: "Minggu 3 (Des)", value: 4_800_000 },
                  {
                    label: "Mgg 4",
                    fullLabel: "Minggu 4 (Des)",
                    value: Math.max(
                      3_200_000,
                      totalActiveAndDoneValue - 9_800_000,
                    ),
                  },
                ];

                const activeSeries =
                  chartPeriod === "monthly" ? monthlySeries : weeklySeries;

                const svgW = 460;
                const svgH = 92;
                const padX = 28;
                const padY = 14;
                const maxVal = Math.max(
                  1,
                  ...activeSeries.map((pt) => pt.value),
                );

                const points = activeSeries.map((item, idx) => {
                  const x =
                    activeSeries.length === 1
                      ? svgW / 2
                      : padX +
                        (idx / (activeSeries.length - 1)) * (svgW - padX * 2);
                  const y =
                    svgH - padY - (item.value / maxVal) * (svgH - padY * 2);
                  return { x, y, ...item };
                });

                const buildSmoothPath = (pts) => {
                  if (pts.length === 0) return "";
                  if (pts.length === 1) {
                    return `M 0 ${pts[0].y} L ${svgW} ${pts[0].y}`;
                  }
                  const first = pts[0];
                  const last = pts[pts.length - 1];
                  // Gentle lead-in from left edge and lead-out to right edge so curve never ends abruptly
                  const leadInY = Math.min(svgH - 8, first.y + 8);
                  const leadOutY = Math.max(padY, last.y - 4);
                  const extended = [
                    { x: 0, y: leadInY },
                    ...pts,
                    { x: svgW, y: leadOutY },
                  ];

                  let d = `M ${extended[0].x} ${extended[0].y}`;
                  for (let i = 0; i < extended.length - 1; i += 1) {
                    const p0 = extended[i];
                    const p1 = extended[i + 1];
                    const cx = (p0.x + p1.x) / 2;
                    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
                  }
                  return d;
                };

                const linePath = buildSmoothPath(points);
                const areaPath =
                  points.length > 0
                    ? `${linePath} L ${svgW} ${svgH} L 0 ${svgH} Z`
                    : "";

                const activePoint =
                  hoveredPointIdx !== null && points[hoveredPointIdx]
                    ? points[hoveredPointIdx]
                    : points[points.length - 1];

                return (
                  <div className="grid grid-cols-12 gap-5 items-stretch">
                    {/* Left Card (6 cols — 50%): Monthly Total Value */}
                    <section
                      aria-label="Total Nilai Kerja Sama Bulan Ini"
                      className="col-span-6 rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] px-6 py-5 xl:px-7 xl:py-6 text-white shadow-bento flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13px] font-medium text-white/85">
                          Total Nilai Bulan Ini
                        </p>
                        <span className="rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-semibold text-white">
                          Desember 2026
                        </span>
                      </div>

                      <div className="my-2">
                        <p className="text-[32px] xl:text-[36px] font-bold tracking-[-0.025em] text-white tabular-nums leading-tight">
                          <AnimatedRupiah value={totalActiveAndDoneValue} />
                        </p>
                      </div>

                      <p className="text-[12.5px] text-white/85 tabular-nums">
                        {dealAndDoneCount} Sepakat &amp; Selesai ·{" "}
                        {negoAndWaitingCount} Dalam Negosiasi
                      </p>
                    </section>

                    {/* Right Card (6 cols — 50%): Monthly / Weekly Trend Graph */}
                    <section
                      aria-label="Tren Nilai Kerja Sama"
                      className="col-span-6 rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] px-6 py-5 xl:px-7 xl:py-5 text-white shadow-bento flex flex-col justify-between gap-2.5 overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-bold text-white">
                            Tren Nilai Kerja Sama
                          </p>
                          <p className="text-[12px] text-white/85 tabular-nums">
                            {activePoint
                              ? `${activePoint.fullLabel} · ${formatRupiah(
                                  activePoint.value,
                                )}`
                              : "Arahkan kursor ke titik grafik"}
                          </p>
                        </div>

                        {/* Monthly / Weekly Switcher */}
                        <div
                          className="inline-flex shrink-0 items-center rounded-full bg-white/15 p-1"
                          role="tablist"
                          aria-label="Rentang waktu grafik"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={chartPeriod === "monthly"}
                            onClick={() => {
                              setChartPeriod("monthly");
                              setHoveredPointIdx(null);
                            }}
                            className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors duration-200 ${
                              chartPeriod === "monthly"
                                ? "bg-white text-brand-primary shadow-btn"
                                : "text-white/85 hover:text-white"
                            }`}
                          >
                            Per Bulan
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={chartPeriod === "weekly"}
                            onClick={() => {
                              setChartPeriod("weekly");
                              setHoveredPointIdx(null);
                            }}
                            className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors duration-200 ${
                              chartPeriod === "weekly"
                                ? "bg-white text-brand-primary shadow-btn"
                                : "text-white/85 hover:text-white"
                            }`}
                          >
                            Per Minggu
                          </button>
                        </div>
                      </div>

                      <div>
                        <svg
                          key={chartPeriod}
                          viewBox={`0 0 ${svgW} ${svgH}`}
                          className="h-[84px] w-full overflow-visible"
                          role="img"
                          aria-label={
                            chartPeriod === "monthly"
                              ? "Grafik nilai kerja sama per bulan"
                              : "Grafik nilai kerja sama per minggu"
                          }
                          onMouseLeave={() => setHoveredPointIdx(null)}
                        >
                          <defs>
                            <linearGradient
                              id="dealsHeroAreaGrad"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="0%"
                                stopColor="#FFFFFF"
                                stopOpacity="0.26"
                              />
                              <stop
                                offset="100%"
                                stopColor="#FFFFFF"
                                stopOpacity="0"
                              />
                            </linearGradient>
                            <linearGradient
                              id="dealsEdgeFadeGrad"
                              x1="0"
                              y1="0"
                              x2="1"
                              y2="0"
                            >
                              <stop
                                offset="0%"
                                stopColor="#FFFFFF"
                                stopOpacity="0"
                              />
                              <stop
                                offset="7%"
                                stopColor="#FFFFFF"
                                stopOpacity="1"
                              />
                              <stop
                                offset="93%"
                                stopColor="#FFFFFF"
                                stopOpacity="1"
                              />
                              <stop
                                offset="100%"
                                stopColor="#FFFFFF"
                                stopOpacity="0"
                              />
                            </linearGradient>
                            <mask id="dealsEdgeFadeMask">
                              <rect
                                x="0"
                                y="0"
                                width={svgW}
                                height={svgH}
                                fill="url(#dealsEdgeFadeGrad)"
                              />
                            </mask>
                            <clipPath id="dealsGraphRevealClip">
                              <rect
                                x="0"
                                y="-6"
                                width={svgW}
                                height={svgH + 12}
                                className="graph-reveal-rect"
                              />
                            </clipPath>
                          </defs>

                          <line
                            x1="0"
                            y1={padY}
                            x2={svgW}
                            y2={padY}
                            stroke="rgba(255,255,255,0.14)"
                            strokeDasharray="3 4"
                          />
                          <line
                            x1="0"
                            y1={svgH / 2}
                            x2={svgW}
                            y2={svgH / 2}
                            stroke="rgba(255,255,255,0.12)"
                            strokeDasharray="3 4"
                          />
                          <line
                            x1="0"
                            y1={svgH - padY}
                            x2={svgW}
                            y2={svgH - padY}
                            stroke="rgba(255,255,255,0.18)"
                          />

                          <g clipPath="url(#dealsGraphRevealClip)">
                            <g mask="url(#dealsEdgeFadeMask)">
                              {areaPath && (
                                <path
                                  d={areaPath}
                                  fill="url(#dealsHeroAreaGrad)"
                                />
                              )}
                              {linePath && (
                                <path
                                  d={linePath}
                                  fill="none"
                                  stroke="#FFFFFF"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              )}
                            </g>
                          </g>

                          {points.map((pt, idx) => {
                            const isHovered =
                              hoveredPointIdx === idx ||
                              (hoveredPointIdx === null &&
                                idx === points.length - 1);
                            return (
                              <g
                                key={pt.label}
                                onMouseEnter={() => setHoveredPointIdx(idx)}
                                className="cursor-pointer"
                              >
                                <circle
                                  cx={pt.x}
                                  cy={pt.y}
                                  r={16}
                                  fill="transparent"
                                />
                                <circle
                                  cx={pt.x}
                                  cy={pt.y}
                                  r={isHovered ? 5.5 : 4}
                                  fill="#FFFFFF"
                                  stroke={
                                    isHovered
                                      ? "rgba(255,255,255,0.45)"
                                      : "#2563EB"
                                  }
                                  strokeWidth={isHovered ? 4 : 2}
                                />
                              </g>
                            );
                          })}
                        </svg>

                        {/* X-Axis Labels */}
                        <div className="mt-1 flex items-center justify-between px-3 text-[11px] font-medium text-white/80">
                          {points.map((pt, idx) => (
                            <span
                              key={pt.label}
                              className={
                                hoveredPointIdx === idx ||
                                (hoveredPointIdx === null &&
                                  idx === points.length - 1)
                                  ? "font-bold text-white"
                                  : ""
                              }
                            >
                              {pt.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                );
              })()}

              {/* Row 2: White Bento Deal List Card with Filter Buttons (AgentLogs style) */}
              <section
                aria-label="Daftar Kerja Sama"
                className="flex-1 rounded-3xl bg-white p-5 xl:p-6 shadow-bento flex flex-col"
              >
                {/* Filter Bar matching Riwayat Bantuan Asisten */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default/60 pb-4">
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="tablist"
                    aria-label="Saring berdasarkan tahap kerja sama"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeStatus === "all"}
                      onClick={() => setActiveStatus("all")}
                      className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors duration-200 ${
                        activeStatus === "all"
                          ? "bg-brand-primary text-white shadow-btn"
                          : "bg-white text-fg-secondary shadow-btn hover:text-brand-primary"
                      }`}
                    >
                      Semua ({deals.length})
                    </button>

                    {DEAL_STATUS_ORDER.map((statusKey) => {
                      const meta = DEAL_STATUS_META[statusKey];
                      const isSelected = activeStatus === statusKey;
                      return (
                        <button
                          key={statusKey}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() =>
                            setActiveStatus(isSelected ? "all" : statusKey)
                          }
                          className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold tabular-nums transition-colors duration-200 ${
                            isSelected
                              ? "bg-brand-primary text-white shadow-btn"
                              : "bg-white text-fg-secondary shadow-btn hover:text-brand-primary"
                          }`}
                        >
                          {meta.shortLabel} ({counts[statusKey] || 0})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Column Header */}
                <div className="grid grid-cols-[minmax(0,1fr)_160px_196px_24px] items-center gap-4 border-b border-border-default/60 px-3 py-3 text-[11.5px] font-semibold uppercase tracking-wider text-fg-muted">
                  <span>Brand &amp; Rincian</span>
                  <span className="text-center">Nilai</span>
                  <span className="text-center">Tahap</span>
                  <span aria-hidden="true" />
                </div>

                {filteredDeals.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center px-6 py-14 text-center">
                    <p className="text-[15px] font-bold text-fg-primary">
                      Belum ada kerja sama yang cocok
                    </p>
                    <p className="mt-1 text-[13px] text-fg-muted">
                      Coba pilih tahap lain atau ubah kata kunci pencarian Anda.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-border-default/60">
                    {filteredDeals.map((deal) => {
                      const meta =
                        DEAL_STATUS_META[deal.status] || DEAL_STATUS_META.baru;
                      const isPositive =
                        deal.status === "deal" || deal.status === "selesai";
                      const isRejected = deal.status === "ditolak";

                      return (
                        <Link
                          key={deal.id}
                          to={`/creator/deals/${encodeURIComponent(deal.id)}`}
                          className="group grid grid-cols-[minmax(0,1fr)_160px_196px_24px] items-center gap-4 px-3 py-4 transition-colors hover:bg-brand-primary/4"
                        >
                          {/* Column 1: Brand, Deliverable & Friendly Summary */}
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-bold text-fg-primary transition-colors group-hover:text-brand-primary">
                              {deal.title}
                            </p>
                            <p className="mt-0.5 truncate text-[12.5px] text-fg-secondary tabular-nums">
                              {formatFriendlySubtitle(deal.subtitle)}
                            </p>
                          </div>

                          {/* Column 2: Deal Value (Centered) */}
                          <div
                            className={`text-center text-[14px] font-bold tabular-nums ${
                              isPositive
                                ? "text-status-success"
                                : isRejected
                                  ? "text-fg-muted line-through"
                                  : "text-fg-primary"
                            }`}
                          >
                            {formatRupiah(deal.amount)}
                          </div>

                          {/* Column 3: Uniform-Width Centered Status Badge */}
                          <div className="flex justify-center">
                            <StatusBadge
                              tone={meta.tone}
                              label={meta.label}
                              className="w-full justify-center"
                            />
                          </div>

                          {/* Column 4: Subtle Arrow */}
                          <div className="flex justify-end text-fg-muted transition-colors group-hover:text-brand-primary">
                            <ArrowUpRight
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </CreatorWorkspaceLayout>
  );
}
