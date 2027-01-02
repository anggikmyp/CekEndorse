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
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "executing", label: "Executing" },
  { id: "succeeded", label: "Succeeded" },
  { id: "rejected", label: "Rejected" },
  { id: "failed", label: "Failed" },
  { id: "expired", label: "Expired" },
];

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
            : "Gagal memuat daftar Approval Gate.",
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
        {/* Header aligned with Dashboard & Offer List */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <h1 className="text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Approval Queue
            </h1>
            <Link
              to="/creator/approvals/draft"
              className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-3.5 py-2 text-[12px] font-semibold text-white shadow-btn hover:bg-blue-700 transition-colors"
            >
              <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Draf</span>
            </Link>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="min-w-0">
              <h1 className="text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                Approval Queue (7 Status Wajib)
              </h1>
              <p className="mt-0.5 text-[13.5px] text-fg-muted">
                Gerbang kendali manual atas seluruh aksi eksternal. Status selalu
                mengikuti hasil aktual backend (non-optimistik).
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link to="/creator/approvals/draft">
                <Button
                  variant="strokePrimary"
                  leftIcon={FilePenLine}
                  className="min-h-11 py-2 px-5 text-[13.5px]"
                >
                  Rencana &amp; Draf Balasan
                </Button>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2.5 text-[13px] font-semibold text-white shadow-btn">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Manual Approval Gate Aktif</span>
              </span>

              <Link
                to="/creator/approvals"
                title="Notifikasi Approval"
                aria-label="Notifikasi Approval"
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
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
              title="Gagal memuat Approval Queue"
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
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento space-y-3 animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-16 rounded-2xl bg-brand-primary/6" />
            ))}
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards matching reference PNG */}
            <div className="lg:hidden space-y-3.5 pb-8">
              {filteredItems.length === 0 ? (
                <div className="rounded-3xl bg-bg-surface p-6 text-center shadow-bento space-y-2">
                  <p className="text-[15px] font-bold text-fg-primary">
                    Belum ada antrean approval
                  </p>
                  <p className="text-[12.5px] text-fg-muted">
                    Susun draf balasan terlebih dahulu sebelum mengajukan ke
                    Approval Gate.
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const meta =
                    APPROVAL_STATUS_META[item.status] ||
                    APPROVAL_STATUS_META.pending;
                  const isFailed = item.status === "failed";
                  const isPending = item.status === "pending";

                  return (
                    <article
                      key={item.id}
                      className={`rounded-3xl p-4 shadow-bento space-y-3 ${
                        isFailed
                          ? "bg-red-50/95 ring-1 ring-inset ring-red-200"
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
                                : "text-fg-muted"
                            }`}
                          >
                            {item.mobileSummary}
                          </p>
                        </div>
                        <StatusBadge
                          tone={meta.tone}
                          label={meta.mobileLabel}
                          className="shrink-0"
                        />
                      </div>

                      <Link
                        to={`/creator/approvals/${encodeURIComponent(item.id)}`}
                        className={`flex w-full items-center justify-center rounded-full py-2.5 text-[13px] font-semibold shadow-btn transition-colors ${
                          isPending
                            ? "bg-brand-primary text-white hover:bg-blue-700"
                            : "bg-brand-primary/8 text-brand-primary hover:bg-brand-primary/14"
                        }`}
                      >
                        {isPending
                          ? "Tinjau Payload & Setujui"
                          : "Lihat Detail Payload"}
                      </Link>
                    </article>
                  );
                })
              )}
            </div>

            {/* Desktop White Bento Card with 7-Status Rows */}
            <section
              aria-label="Daftar Antrean Approval Gate"
              className="hidden lg:flex flex-1 flex-col rounded-[28px] bg-bg-surface p-6 shadow-bento gap-4"
            >
              {/* Status Filter Pills */}
              <div
                role="tablist"
                aria-label="Filter status approval"
                className="flex flex-wrap items-center gap-2"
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
                      className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold shadow-btn transition-all cursor-pointer tabular-nums ${
                        isActive
                          ? "bg-brand-primary text-white"
                          : "bg-bg-surface text-fg-secondary hover:bg-bg-subtle hover:text-fg-primary"
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              {filteredItems.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center rounded-2xl bg-brand-primary/4 px-6 py-12 text-center space-y-2">
                  <p className="text-[15px] font-bold text-fg-primary">
                    Tidak ada approval pada status ini
                  </p>
                  <p className="text-[13px] text-fg-muted">
                    Pilih filter lain atau buat draf balasan baru untuk diajukan
                    ke Approval Gate.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredItems.map((item) => {
                    const meta =
                      APPROVAL_STATUS_META[item.status] ||
                      APPROVAL_STATUS_META.pending;
                    const isFailed = item.status === "failed";
                    const isPending = item.status === "pending";

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-4 rounded-2xl px-5 py-3.5 transition-colors ${
                          isFailed
                            ? "bg-red-50/90 ring-1 ring-inset ring-red-200 hover:bg-red-50"
                            : "bg-brand-primary/6 hover:bg-brand-primary/10"
                        }`}
                      >
                        <Link
                          to={`/creator/approvals/${encodeURIComponent(item.id)}`}
                          className="group min-w-0 flex-1"
                        >
                          <p className="truncate text-[14.5px] font-bold text-fg-primary group-hover:text-brand-primary transition-colors">
                            {item.actionTitle}
                          </p>
                          <p
                            className={`mt-0.5 truncate text-[12.5px] tabular-nums ${
                              isFailed
                                ? "text-status-destructive font-medium"
                                : "text-fg-muted"
                            }`}
                          >
                            {item.impactSummary}
                          </p>
                        </Link>

                        <div className="flex items-center gap-3 shrink-0">
                          <StatusBadge tone={meta.tone} label={meta.label} />

                          <Link
                            to={`/creator/approvals/${encodeURIComponent(item.id)}`}
                            className={`inline-flex items-center justify-center rounded-full px-4 py-2 text-[12.5px] font-semibold shadow-btn transition-colors ${
                              isPending
                                ? "bg-brand-primary text-white hover:bg-blue-700"
                                : "bg-bg-surface text-fg-primary hover:bg-blue-50/70 hover:text-brand-primary"
                            }`}
                          >
                            {isPending ? "Tinjau Payload" : "Detail"}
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
