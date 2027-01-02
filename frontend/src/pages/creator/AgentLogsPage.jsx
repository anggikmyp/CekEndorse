import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Bell, Lock, RefreshCw } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { fetchCreatorAgentLogs } from "@/features/agentLogs/services/agentLogsApi";
import { ApiClientError } from "@/lib/apiClient";

const FRIENDLY_ACTION_LABELS = {
  send_brand_reply: "Kirim Balasan ke Brand",
  kirim_email: "Kirim Balasan ke Brand",
  calculate_offer_pricing: "Hitung Perkiraan Harga",
  hitung_harga: "Hitung Perkiraan Harga",
  detect_risk_flags: "Cek Tanda Bahaya Tawaran",
  cek_risiko: "Cek Tanda Bahaya Tawaran",
  extract_offer_fields: "Rangkum Isi Tawaran",
  ekstrak_tawaran: "Rangkum Isi Tawaran",
  check_schedule: "Cek Bentrok Jadwal",
  cek_jadwal: "Cek Bentrok Jadwal",
  save_deal: "Simpan Kerja Sama",
  simpan_deal: "Simpan Kerja Sama",
  create_reminder: "Buat Pengingat",
  buat_pengingat: "Buat Pengingat",
};

function getFriendlyActionLabel(toolName) {
  if (!toolName) return "Bantuan Asisten";
  const key = String(toolName).trim().toLowerCase();
  if (FRIENDLY_ACTION_LABELS[key]) return FRIENDLY_ACTION_LABELS[key];
  return key
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function cleanFriendlySummary(summary) {
  if (!summary) return "Tidak ada catatan tambahan.";
  return String(summary).replace(/^Input aman:\s*/i, "");
}

const FILTER_TABS = [
  { id: "all", label: "Semua" },
  { id: "succeeded", label: "Berhasil" },
  { id: "failed", label: "Gagal" },
];

export function AgentLogsPage() {
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [logs, setLogs] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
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
            : "Gagal memuat riwayat bantuan asisten.",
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

  const filteredLogs = useMemo(() => {
    if (activeFilter === "all") return logs;
    return logs.filter((item) => item.status === activeFilter);
  }, [logs, activeFilter]);

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Consistent CekEndorse Bento Header */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <h1 className="text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Riwayat Bantuan Asisten
            </h1>
            <span className="shrink-0 rounded-full bg-brand-primary px-3 py-1 text-[11px] font-semibold text-white shadow-btn">
              Pribadi
            </span>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="min-w-0">
              <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                Riwayat Bantuan Asisten
              </h1>
              <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
                Catatan seluruh langkah bantuan CekEndorse pada akun Anda. Data
                pribadi dan informasi rahasia tidak pernah ditampilkan.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2.5 text-[13px] font-semibold text-white shadow-btn">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hanya Terlihat oleh Anda</span>
              </span>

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

        {/* Main Content */}
        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Riwayat belum dapat dimuat"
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
          <section
            aria-label="Daftar Riwayat Bantuan Asisten"
            className="flex-1 rounded-3xl lg:rounded-[28px] bg-bg-surface p-5 sm:p-6 lg:p-7 shadow-bento flex flex-col pb-8 lg:pb-6"
          >
            {/* Top Bar: Quiet Privacy Note + Clean Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-default/60 pb-4">
              <div className="flex items-start gap-2.5 min-w-0">
                <Lock
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                  aria-hidden="true"
                />
                <p className="text-[13px] leading-snug text-fg-secondary">
                  <strong className="font-semibold text-fg-primary">
                    Catatan pribadi &amp; otomatis disaring.
                  </strong>{" "}
                  Nomor telepon, email, dan data akses tidak disimpan di riwayat
                  ini.
                </p>
              </div>

              <div
                className="flex items-center gap-1.5 shrink-0"
                role="tablist"
                aria-label="Saring status riwayat"
              >
                {FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveFilter(tab.id)}
                      className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors duration-200 ${
                        isActive
                          ? "bg-brand-primary text-white shadow-btn"
                          : "bg-white text-fg-secondary shadow-btn hover:text-brand-primary"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Aligned 4-Column Desktop Header */}
            <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_120px_150px_140px] items-center gap-4 border-b border-border-default/60 px-3 py-3 text-[11.5px] font-semibold uppercase tracking-wider text-fg-muted">
              <span>Kegiatan &amp; Ringkasan</span>
              <span>Status</span>
              <span>Persetujuan</span>
              <span className="text-right">Waktu (WIB)</span>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-6 py-14 text-center">
                <p className="text-[15px] font-bold text-fg-primary">
                  Belum ada riwayat bantuan
                </p>
                <p className="mt-1 max-w-md text-[13px] text-fg-muted">
                  Saat CekEndorse membantu merangkum tawaran, mengecek tanda
                  bahaya, menghitung harga, atau mengirim balasan, catatannya
                  akan muncul di sini.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border-default/60">
                {filteredLogs.map((item) => {
                  const isFailed = item.status === "failed";
                  const actionLabel = getFriendlyActionLabel(item.toolName);
                  const summaryText = cleanFriendlySummary(item.safeSummary);

                  return (
                    <article
                      key={item.id}
                      className={`grid grid-cols-1 gap-2.5 px-3 py-4 transition-colors lg:grid-cols-[minmax(0,1fr)_120px_150px_140px] lg:items-center lg:gap-4 ${
                        isFailed
                          ? "my-1.5 rounded-2xl bg-red-100/70 ring-1 ring-inset ring-red-300/80"
                          : "hover:bg-brand-primary/4"
                      }`}
                    >
                      {/* Column 1: Friendly Action Name & Summary */}
                      <div className="min-w-0">
                        <p
                          className={`text-[14px] font-bold leading-snug ${
                            isFailed
                              ? "text-status-destructive"
                              : "text-fg-primary"
                          }`}
                        >
                          {actionLabel}
                        </p>
                        <p
                          className={`mt-0.5 text-[13px] leading-relaxed ${
                            isFailed
                              ? "text-status-destructive/90"
                              : "text-fg-secondary"
                          }`}
                        >
                          {summaryText}
                        </p>
                      </div>

                      {/* Column 2: Status Badge */}
                      <div className="flex items-center">
                        <StatusBadge
                          tone={isFailed ? "destructive" : "success"}
                          label={isFailed ? "Gagal" : "Berhasil"}
                        />
                      </div>

                      {/* Column 3: Approval Reference or Automatic */}
                      <div className="flex items-center">
                        {item.approvalRef ? (
                          <Link
                            to={`/creator/approvals/${encodeURIComponent(
                              item.approvalRef,
                            )}`}
                            className={`inline-flex items-center gap-1 text-[12.5px] font-semibold transition-colors duration-200 ${
                              isFailed
                                ? "text-status-destructive hover:text-red-800"
                                : "text-brand-primary hover:text-brand-primary/70"
                            }`}
                          >
                            <span>Lihat Persetujuan</span>
                            <ArrowUpRight
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          </Link>
                        ) : (
                          <span className="text-[12.5px] text-fg-muted">
                            Pemeriksaan otomatis
                          </span>
                        )}
                      </div>

                      {/* Column 4: WIB Timestamp */}
                      <div className="text-[12.5px] font-medium text-fg-muted tabular-nums lg:text-right">
                        {item.timestampWib}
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
