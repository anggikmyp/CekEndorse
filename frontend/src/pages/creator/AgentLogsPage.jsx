import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bell, Lock, RefreshCw } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { fetchCreatorAgentLogs } from "@/features/agentLogs/services/agentLogsApi";
import { ApiClientError } from "@/lib/apiClient";

export function AgentLogsPage() {
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchCreatorAgentLogs({ simulateState, signal: controller.signal })
      .then((items) => {
        if (!active) return;
        setLogs(items);
        setLoadError(null);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        setLoadError(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memuat log aktivitas agen.",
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

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Header aligned with Dashboard & Offer List */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <h1 className="text-[19px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Log Aktivitas Agen
            </h1>
            <span className="shrink-0 rounded-full bg-brand-primary px-3 py-1 text-[11px] font-semibold text-white shadow-btn">
              Privat
            </span>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="min-w-0">
              <h1 className="text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                Log Aktivitas Agen (Milik Anda)
              </h1>
              <p className="mt-0.5 text-[13.5px] text-fg-muted">
                Riwayat pemanggilan tool agen pada akun Anda. Secret, token API,
                dan kredensial tidak pernah ditampilkan.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2.5 text-[13px] font-semibold text-white shadow-btn">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Privat · Tidak Terlihat Brand</span>
              </span>

              <Link
                to="/creator/approvals"
                title="Approval Queue"
                aria-label="Approval Queue"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        {/* Safe Input & Automatic Redaction Banner */}
        <div className="mb-4 rounded-2xl bg-bg-surface/90 ring-1 ring-inset ring-brand-primary/15 px-4 py-3.5 sm:px-5 shadow-bento flex items-start sm:items-center gap-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold text-fg-primary">
              Ringkasan Input Aman &amp; Redaksi Otomatis Aktif
            </p>
            <p className="mt-0.5 text-[12.5px] text-fg-muted leading-5">
              Log ini hanya menampilkan aktivitas agen milik akun Anda sendiri.
              Token sesi, secret kunci, dan data sensitif otomatis disaring oleh
              backend.
            </p>
          </div>
        </div>

        {/* Main Content */}
        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Gagal memuat log aktivitas agen"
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
          <section
            aria-label="Daftar Log Aktivitas Agen"
            className="flex-1 rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento flex flex-col gap-3 pb-8 lg:pb-6"
          >
            {/* Desktop Column Header */}
            <div className="hidden lg:flex items-center justify-between gap-4 px-2 pb-1 text-[11.5px] font-bold uppercase tracking-wider text-fg-muted">
              <span>Nama Tool &amp; Ringkasan Input Aman</span>
              <span>Status · Ref Approval · Waktu (WIB)</span>
            </div>

            {logs.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center rounded-2xl bg-brand-primary/4 px-6 py-12 text-center space-y-2">
                <p className="text-[15px] font-bold text-fg-primary">
                  Belum ada aktivitas agen tercatat
                </p>
                <p className="text-[13px] text-fg-muted">
                  Riwayat analisis ekstraksi, deteksi risiko, kalkulasi harga,
                  dan pengiriman balasan akan tampil di sini.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((item) => {
                  const isFailed = item.status === "failed";
                  return (
                    <article
                      key={item.id}
                      className={`rounded-2xl px-4 py-3.5 lg:px-5 lg:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors ${
                        isFailed
                          ? "bg-red-50/90 ring-1 ring-inset ring-red-200"
                          : "bg-brand-primary/6 hover:bg-brand-primary/10"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-mono text-[13.5px] font-bold ${
                            isFailed
                              ? "text-status-destructive"
                              : "text-brand-primary"
                          }`}
                        >
                          {item.toolName}
                        </p>
                        <p
                          className={`mt-0.5 text-[12.5px] leading-5 ${
                            isFailed
                              ? "text-status-destructive/90 font-medium"
                              : "text-fg-secondary"
                          }`}
                        >
                          {item.safeSummary}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 lg:gap-3 shrink-0">
                        <StatusBadge
                          tone={isFailed ? "destructive" : "success"}
                          label={isFailed ? "Failed" : "Succeeded"}
                        />

                        {item.approvalRef ? (
                          <Link
                            to={`/creator/approvals/${encodeURIComponent(
                              item.approvalRef,
                            )}`}
                            className={`rounded-full px-3 py-1 font-mono text-[11.5px] font-semibold transition-colors ${
                              isFailed
                                ? "bg-red-100/90 text-status-destructive hover:bg-red-200/80"
                                : "bg-bg-surface text-brand-primary shadow-sm hover:bg-blue-50"
                            }`}
                          >
                            {item.approvalRef}
                          </Link>
                        ) : (
                          <span className="hidden lg:inline-block w-[104px] text-center text-[11.5px] text-fg-muted">
                            —
                          </span>
                        )}

                        <span className="text-[12px] font-medium text-fg-muted tabular-nums min-w-[116px] lg:text-right">
                          {item.timestampWib}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </CreatorWorkspaceLayout>
  );
}
