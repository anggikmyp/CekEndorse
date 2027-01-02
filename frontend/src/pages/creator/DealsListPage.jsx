import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bell, Plus, RefreshCw, Search } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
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

export function DealsListPage() {
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [deals, setDeals] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeStatus, setActiveStatus] = useState("all");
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
            : "Gagal memuat daftar deal.",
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
        {/* Header aligned 1:1 with Dashboard & Offer List */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <h1 className="text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Deal &amp; Timeline
            </h1>
            <span className="rounded-full bg-brand-primary/8 px-3 py-1 text-[11.5px] font-semibold text-brand-primary tabular-nums">
              {deals.length} Status Aktif
            </span>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-6">
            <div className="min-w-0">
              <h1 className="text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                Daftar Deal &amp; Status Kesepakatan
              </h1>
              <p className="mt-0.5 text-[13.5px] text-fg-muted">
                Menampilkan seluruh 6 status deal milik Anda sesuai status
                backend (Baru s.d. Selesai).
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
                  placeholder="Cari brand atau ID deal..."
                  aria-label="Cari brand atau ID deal"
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
                title="Notifikasi & Approval"
                aria-label="Notifikasi dan Approval"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Gagal memuat daftar deal"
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
              <div className="lg:col-span-6 h-32 rounded-3xl bg-bg-surface shadow-bento" />
              <div className="lg:col-span-6 h-32 rounded-3xl bg-blue-200/60" />
            </div>
            <div className="h-80 rounded-3xl bg-bg-surface shadow-bento" />
          </div>
        ) : (
          <>
            {/* Mobile View matching reference PNG */}
            <div className="lg:hidden space-y-4 pb-8">
              <section
                aria-label="Nilai Deal Aktif dan Selesai"
                className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-5 text-white shadow-bento space-y-1.5"
              >
                <p className="text-[12.5px] font-medium text-white/85">
                  Nilai Deal Aktif &amp; Selesai
                </p>
                <p className="text-[30px] font-bold tracking-[-0.025em] text-white tabular-nums leading-tight">
                  {formatRupiah(totalActiveAndDoneValue)}
                </p>
              </section>

              {filteredDeals.length === 0 ? (
                <div className="rounded-3xl bg-bg-surface p-6 text-center shadow-bento">
                  <p className="text-[14.5px] font-bold text-fg-primary">
                    Belum ada deal yang cocok
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredDeals.map((deal) => {
                    const meta =
                      DEAL_STATUS_META[deal.status] || DEAL_STATUS_META.baru;
                    return (
                      <Link
                        key={deal.id}
                        to={`/creator/deals/${encodeURIComponent(deal.id)}`}
                        className="block rounded-3xl bg-bg-surface p-4 shadow-bento space-y-1.5 transition-colors hover:bg-blue-50/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="truncate text-[15px] font-bold text-fg-primary">
                            {deal.brandName}
                          </h2>
                          <StatusBadge
                            tone={meta.tone}
                            label={meta.shortLabel}
                            className="shrink-0"
                          />
                        </div>
                        <p className="text-[12.5px] text-fg-muted tabular-nums">
                          {deal.mobileMeta}
                        </p>
                        <p className="text-[12px] font-semibold text-brand-primary">
                          {deal.mobileTimelinePreview}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop Layout */}
            <div className="hidden lg:flex flex-1 flex-col gap-5">
              {/* Row 1: 2 KPI Cards (6:6) */}
              <div className="grid grid-cols-12 gap-4 items-stretch">
                <section
                  aria-label="Total Nilai Deal Aktif dan Selesai"
                  className="col-span-6 rounded-3xl bg-bg-surface px-6 py-5 shadow-bento flex flex-col justify-center"
                >
                  <p className="text-[12.5px] font-medium text-fg-muted">
                    Total Nilai Deal Aktif &amp; Selesai
                  </p>
                  <p className="mt-1 text-[30px] xl:text-[32px] font-bold tracking-[-0.025em] text-fg-primary tabular-nums leading-tight">
                    {formatRupiah(totalActiveAndDoneValue)}
                  </p>
                  <p className="mt-1.5 text-[12.5px] text-fg-muted tabular-nums">
                    {dealAndDoneCount} Deal &amp; Selesai ·{" "}
                    {negoAndWaitingCount} Dalam Negosiasi / Approval
                  </p>
                </section>

                <section
                  aria-label="6 Status Deal Wajib"
                  className="col-span-6 rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] px-6 py-5 text-white shadow-bento flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-bold text-white">
                      6 Status Deal Wajib
                    </p>
                    {activeStatus !== "all" && (
                      <button
                        type="button"
                        onClick={() => setActiveStatus("all")}
                        className="text-[11.5px] font-semibold text-white/90 underline underline-offset-2 hover:text-white cursor-pointer"
                      >
                        Tampilkan Semua
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {DEAL_STATUS_ORDER.map((statusKey) => {
                      const meta = DEAL_STATUS_META[statusKey];
                      const isSelected = activeStatus === statusKey;
                      return (
                        <button
                          key={statusKey}
                          type="button"
                          onClick={() =>
                            setActiveStatus(isSelected ? "all" : statusKey)
                          }
                          aria-pressed={isSelected}
                          className={`rounded-full px-3 py-1.5 text-[12px] font-semibold tabular-nums transition-all cursor-pointer ${
                            isSelected
                              ? "bg-bg-surface text-brand-primary shadow-btn"
                              : `${meta.pillClass} hover:bg-white/25`
                          }`}
                        >
                          {meta.shortLabel}: {counts[statusKey] || 0}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Row 2: White Bento Deal List Card */}
              <section
                aria-label="Daftar Deal"
                className="flex-1 rounded-[28px] bg-bg-surface p-6 shadow-bento flex flex-col gap-3"
              >
                {filteredDeals.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center rounded-2xl bg-brand-primary/4 px-6 py-12 text-center space-y-2">
                    <p className="text-[15px] font-bold text-fg-primary">
                      Tidak ada deal yang cocok
                    </p>
                    <p className="text-[13px] text-fg-muted">
                      Coba ubah filter status atau kata kunci pencarian Anda.
                    </p>
                  </div>
                ) : (
                  filteredDeals.map((deal) => {
                    const meta =
                      DEAL_STATUS_META[deal.status] || DEAL_STATUS_META.baru;
                    const isPositive =
                      deal.status === "deal" || deal.status === "selesai";
                    const isRejected = deal.status === "ditolak";

                    return (
                      <Link
                        key={deal.id}
                        to={`/creator/deals/${encodeURIComponent(deal.id)}`}
                        className="group flex items-center justify-between gap-4 rounded-2xl bg-brand-primary/6 px-5 py-4 transition-colors hover:bg-brand-primary/10"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14.5px] font-bold text-fg-primary group-hover:text-brand-primary transition-colors">
                            {deal.title}
                          </p>
                          <p className="mt-0.5 truncate text-[12.5px] text-fg-muted tabular-nums">
                            {deal.subtitle}
                          </p>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <span
                            className={`text-[14px] font-bold tabular-nums ${
                              isPositive
                                ? "text-status-success"
                                : isRejected
                                  ? "text-fg-muted line-through"
                                  : "text-fg-primary"
                            }`}
                          >
                            {formatRupiah(deal.amount)}
                          </span>

                          <div className="w-[172px] flex justify-end">
                            <StatusBadge
                              tone={meta.tone}
                              label={meta.label}
                              className="w-full justify-center"
                            />
                          </div>
                        </div>
                      </Link>
                    );
                  })
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </CreatorWorkspaceLayout>
  );
}
