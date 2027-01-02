import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bell, FilePenLine, RefreshCw, ShieldCheck } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { fetchApprovalsList } from "@/features/approvals/services/approvalsApi";
import { APPROVAL_STATUS_META } from "@/features/approvals/services/approvalsMock";
import { ApiClientError } from "@/lib/apiClient";

const FILTER_TABS = [
  { id: "all", label: "Semua" },
  { id: "pending", label: "Menunggu" },
  { id: "approved", label: "Disetujui" },
  { id: "executing", label: "Diproses" },
  { id: "succeeded", label: "Berhasil" },
  { id: "rejected", label: "Ditolak" },
  { id: "failed", label: "Gagal" },
  { id: "expired", label: "Kedaluwarsa" },
];

const FRIENDLY_STATUS_LABELS = {
  pending: "Menunggu",
  approved: "Disetujui",
  executing: "Diproses",
  succeeded: "Berhasil",
  rejected: "Ditolak",
  failed: "Gagal",
  expired: "Kedaluwarsa",
};

function formatFriendlyApprovalText(text) {
  if (!text) return "";
  return String(text)
    .replace(/\s*\(?APR-\d{4}-\d+\)?/gi, "")
    .replace(/Terkonfirmasi terkirim oleh backend/gi, "Balasan berhasil terkirim")
    .replace(/oleh backend/gi, "oleh sistem")
    .replace(/payload/gi, "isi balasan")
    .replace(/timeout server/gi, "gangguan koneksi");
}

export function ApprovalQueuePage() {
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [approvals, setApprovals] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchApprovalsList({ simulateState, signal: controller.signal })
      .then((items) => {
        if (!active) return;
        setApprovals(items);
        setLoadError(null);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        setLoadError(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memuat daftar persetujuan.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [simulateState, reloadTick]);

  const filteredItems = useMemo(() => {
    if (activeFilter === "all") return approvals;
    return approvals.filter((item) => item.status === activeFilter);
  }, [approvals, activeFilter]);

  const pendingCount = approvals.filter((i) => i.status === "pending").length;

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Consistent CekEndorse Bento Header */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <h1 className="text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Daftar Persetujuan
            </h1>
            <Link
              to="/creator/approvals/draft"
              className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-3.5 py-2 text-[12px] font-semibold text-white shadow-btn hover:bg-blue-700 transition-colors"
            >
              <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Buat Draf</span>
            </Link>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="min-w-0">
              <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                Daftar Persetujuan
              </h1>
              <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
                Semua balasan dan tindakan penting hanya akan dijalankan setelah
                Anda menyetujuinya di sini.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/creator/approvals/draft"
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-brand-primary bg-white px-4 text-[13px] font-semibold text-brand-primary shadow-btn transition-colors duration-200 hover:bg-brand-primary/8"
              >
                <FilePenLine className="h-4 w-4" aria-hidden="true" />
                <span>Buat Draf Balasan</span>
              </Link>

              <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-brand-primary px-4 text-[13px] font-semibold text-white shadow-btn">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Persetujuan Manual Aktif</span>
              </span>

              <Link
                to="/creator/approvals"
                title="Daftar Persetujuan"
                aria-label="Daftar Persetujuan"
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell
                  className="h-[19px] w-[19px]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                {pendingCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand-primary ring-2 ring-bg-surface"
                  />
                )}
              </Link>
            </div>
          </div>
        </header>

        {/* Error State */}
        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Daftar persetujuan belum dapat dimuat"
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
          <div className="flex-1 rounded-[28px] bg-bg-surface p-6 shadow-bento space-y-3 animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-14 rounded-2xl bg-brand-primary/6" />
            ))}
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="lg:hidden space-y-3.5 pb-8">
              {filteredItems.length === 0 ? (
                <div className="rounded-3xl bg-bg-surface p-6 text-center shadow-bento space-y-2">
                  <p className="text-[15px] font-bold text-fg-primary">
                    Belum ada yang menunggu persetujuan
                  </p>
                  <p className="text-[12.5px] text-fg-muted">
                    Buat draf balasan terlebih dahulu untuk meninjau dan
                    menyetujuinya di sini.
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const meta =
                    APPROVAL_STATUS_META[item.status] ||
                    APPROVAL_STATUS_META.pending;
                  const statusLabel =
                    FRIENDLY_STATUS_LABELS[item.status] || meta.mobileLabel;
                  const isFailed = item.status === "failed";
                  const isPending = item.status === "pending";

                  return (
                    <article
                      key={item.id}
                      className={`rounded-3xl p-4 shadow-bento space-y-3 ${
                        isFailed
                          ? "bg-red-100/70 ring-1 ring-inset ring-red-300/80"
                          : "bg-bg-surface"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate text-[15px] font-bold text-fg-primary">
                            {item.mobileTitle}
                          </h2>
                          <p
                            className={`mt-0.5 text-[12.5px] leading-snug ${
                              isFailed
                                ? "text-status-destructive font-medium"
                                : "text-fg-secondary"
                            }`}
                          >
                            {formatFriendlyApprovalText(item.mobileSummary)}
                          </p>
                        </div>
                        <StatusBadge
                          tone={meta.tone}
                          label={statusLabel}
                          className="shrink-0"
                        />
                      </div>

                      <Link
                        to={`/creator/approvals/${encodeURIComponent(item.id)}`}
                        className={`flex w-full items-center justify-center rounded-full py-2.5 text-[13px] font-semibold shadow-btn transition-colors ${
                          isPending
                            ? "bg-brand-primary text-white hover:bg-brand-primary/90"
                            : "bg-white text-brand-primary hover:bg-blue-50/70"
                        }`}
                      >
                        {isPending ? "Tinjau & Setujui" : "Lihat Detail"}
                      </Link>
                    </article>
                  );
                })
              )}
            </div>

            {/* Desktop Clean Aligned Bento Table Card */}
            <section
              aria-label="Daftar Persetujuan"
              className="hidden lg:flex flex-1 flex-col rounded-[28px] bg-bg-surface p-6 xl:p-7 shadow-bento"
            >
              {/* Status Filter Pills */}
              <div
                role="tablist"
                aria-label="Saring berdasarkan status persetujuan"
                className="flex flex-wrap items-center gap-1.5 border-b border-border-default/60 pb-4"
              >
                {FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab.id;
                  const count =
                    tab.id === "all"
                      ? approvals.length
                      : approvals.filter((a) => a.status === tab.id).length;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveFilter(tab.id)}
                      className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold shadow-btn transition-colors duration-200 tabular-nums ${
                        isActive
                          ? "bg-brand-primary text-white"
                          : "bg-white text-fg-secondary hover:text-brand-primary"
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Aligned 3-Column Header */}
              <div className="grid grid-cols-[minmax(0,1fr)_168px_152px] items-center gap-4 border-b border-border-default/60 px-3 py-3 text-[11.5px] font-semibold uppercase tracking-wider text-fg-muted">
                <span>Tindakan &amp; Ringkasan</span>
                <span className="text-center">Status</span>
                <span className="text-center">Aksi</span>
              </div>

              {filteredItems.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center px-6 py-14 text-center">
                  <p className="text-[15px] font-bold text-fg-primary">
                    Tidak ada daftar pada status ini
                  </p>
                  <p className="mt-1 text-[13px] text-fg-muted">
                    Pilih filter lain atau buat draf balasan baru untuk ditinjau
                    di sini.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border-default/60">
                  {filteredItems.map((item) => {
                    const meta =
                      APPROVAL_STATUS_META[item.status] ||
                      APPROVAL_STATUS_META.pending;
                    const statusLabel =
                      FRIENDLY_STATUS_LABELS[item.status] || meta.label;
                    const isFailed = item.status === "failed";
                    const isPending = item.status === "pending";

                    return (
                      <div
                        key={item.id}
                        className={`grid grid-cols-[minmax(0,1fr)_168px_152px] items-center gap-4 px-3 py-4 transition-colors ${
                          isFailed
                            ? "my-1.5 rounded-2xl bg-red-100/70 ring-1 ring-inset ring-red-300/80"
                            : "hover:bg-brand-primary/4"
                        }`}
                      >
                        <Link
                          to={`/creator/approvals/${encodeURIComponent(item.id)}`}
                          className="group min-w-0"
                        >
                          <p
                            className={`truncate text-[14px] font-bold transition-colors ${
                              isFailed
                                ? "text-status-destructive"
                                : "text-fg-primary group-hover:text-brand-primary"
                            }`}
                          >
                            {item.actionTitle}
                          </p>
                          <p
                            className={`mt-0.5 truncate text-[12.5px] tabular-nums ${
                              isFailed
                                ? "text-status-destructive/90 font-medium"
                                : "text-fg-secondary"
                            }`}
                          >
                            {formatFriendlyApprovalText(item.impactSummary)}
                          </p>
                        </Link>

                        {/* Uniform Centered Status Badge */}
                        <div className="flex justify-center">
                          <StatusBadge
                            tone={meta.tone}
                            label={statusLabel}
                            className="w-full justify-center"
                          />
                        </div>

                        {/* Uniform Centered Action Button */}
                        <div className="flex justify-center">
                          <Link
                            to={`/creator/approvals/${encodeURIComponent(item.id)}`}
                            className={`inline-flex w-full items-center justify-center rounded-full px-4 py-2 text-[12.5px] font-semibold shadow-btn transition-colors duration-200 ${
                              isPending
                                ? "bg-brand-primary text-white hover:bg-brand-primary/90"
                                : "bg-white text-fg-primary hover:text-brand-primary"
                            }`}
                          >
                            {isPending ? "Tinjau & Setujui" : "Lihat Detail"}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </CreatorWorkspaceLayout>
  );
}
