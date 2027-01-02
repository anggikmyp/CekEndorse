import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Calendar,
  Clock,
  Inbox,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { fetchCreatorDealDetail } from "@/features/deals/services/dealsApi";
import { DEAL_STATUS_META } from "@/features/deals/services/dealsMock";
import { ReminderFormModal } from "@/features/schedule/components/ReminderFormModal";
import {
  formatReminderDateDisplay,
  loadMockReminders,
  saveMockReminders,
} from "@/features/schedule/services/remindersMock";
import { ApiClientError } from "@/lib/apiClient";

function getTimelineIconStyle(tone) {
  if (tone === "warning") {
    return {
      Icon: ArrowLeftRight,
      well: "bg-amber-100 text-status-warning",
    };
  }
  if (tone === "success") {
    return {
      Icon: ShieldCheck,
      well: "bg-emerald-100 text-status-success",
    };
  }
  if (tone === "destructive") {
    return {
      Icon: AlertTriangle,
      well: "bg-red-100 text-status-destructive",
    };
  }
  return {
    Icon: Inbox,
    well: "bg-blue-100 text-brand-primary",
  };
}

function formatFriendlyEventText(text) {
  if (!text) return "";
  return String(text)
    .replace(/\s*\(APR-\d{4}-\d+\)/gi, "")
    .replace(/\s*via Approval\s+APR-\d{4}-\d+/gi, "")
    .replace(/Approval Gate Disetujui Creator/gi, "Balasan Disetujui Anda")
    .replace(/di Approval Gate/gi, "untuk Anda tinjau")
    .replace(/Payload revisi #\d+\s*/gi, "Isi balasan ")
    .replace(/sebelum dieksekusi backend/gi, "sebelum dikirim")
    .replace(/Ekstraksi & Indikasi Risiko Selesai/gi, "Pemeriksaan Tawaran Selesai")
    .replace(/\(URL otomatis dinonaktifkan\)/gi, "(tautan tidak dibuka otomatis)")
    .replace(/tautan publik kreator/gi, "tautan terima tawaran Anda");
}

export function DealDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [deal, setDeal] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    let active = true;
    fetchCreatorDealDetail(id, { simulateState })
      .then((data) => {
        if (!active) return;
        setDeal(data);
        setLoadError(null);
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memuat detail kerja sama.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, simulateState, reloadTick]);

  function handleSaveDealReminder(formData) {
    const existing = loadMockReminders();
    const dateDisplay = formatReminderDateDisplay(formData.date, formData.time);
    const created = {
      id: `rem-${Date.now()}`,
      title: formData.title,
      shortTitle: formData.title.split(" · ")[0],
      date: formData.date,
      time: formData.time,
      dateDisplay,
      nextDisplay: dateDisplay.replace(" (UTC+7)", ""),
      dealCode: formData.dealCode,
      dealShort: deal?.brandName || formData.dealCode,
      status: "scheduled",
    };
    saveMockReminders([created, ...existing]);
    setReminderModalOpen(false);
    setAlert({
      tone: "success",
      title: "Pengingat berhasil dibuat",
      message: `Pengingat "${formData.title}" sudah dijadwalkan untuk ${dateDisplay}.`,
    });
  }

  const statusMeta =
    DEAL_STATUS_META[deal?.status] || DEAL_STATUS_META.baru;

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Consistent CekEndorse Bento Header */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                to="/creator/deals"
                aria-label="Kembali ke Daftar Kerja Sama"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <h1 className="truncate text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                {deal?.brandName || "Detail Kerja Sama"}
              </h1>
            </div>
            {deal && (
              <StatusBadge
                tone={statusMeta.tone}
                label={statusMeta.shortLabel}
                className="shrink-0"
              />
            )}
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="flex items-center gap-3.5 min-w-0">
              <Link
                to="/creator/deals"
                title="Kembali ke Daftar Kerja Sama"
                aria-label="Kembali ke Daftar Kerja Sama"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <ArrowLeft className="h-[19px] w-[19px]" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                    {deal?.brandName || "Detail Kerja Sama"}
                  </h1>
                  {deal && (
                    <StatusBadge
                      tone={statusMeta.tone}
                      label={statusMeta.label}
                    />
                  )}
                </div>
                {deal && (
                  <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug tabular-nums">
                    {deal.deliverable} · Diperbarui {deal.updatedAtLabel}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Button
                type="button"
                variant="primary"
                leftIcon={Plus}
                onClick={() => setReminderModalOpen(true)}
                className="min-h-11 py-2 px-5 text-[14px]"
              >
                Buat Pengingat
              </Button>
              <Link
                to="/creator/schedule/reminders"
                title="Lihat Semua Pengingat"
                aria-label="Lihat Semua Pengingat"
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

        {alert && (
          <div className="mb-4">
            <InlineAlert
              tone={alert.tone}
              title={alert.title}
              message={alert.message}
            />
          </div>
        )}

        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Detail kerja sama belum dapat dimuat"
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
        ) : isLoading || !deal ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
            <div className="lg:col-span-7 h-96 rounded-3xl bg-bg-surface shadow-bento" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-52 rounded-3xl bg-blue-200/60" />
              <div className="h-44 rounded-3xl bg-bg-surface shadow-bento" />
            </div>
          </div>
        ) : (
          /* Main White Bento Container */
          <div className="flex-1 flex flex-col rounded-3xl lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento pb-8 lg:pb-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch">
              {/* Left Column (7 cols): Clean Vertical Editorial Timeline */}
              <section
                aria-label="Riwayat Perkembangan"
                className="lg:col-span-7 rounded-3xl bg-white p-5 sm:p-6 shadow-bento flex flex-col"
              >
                <div className="border-b border-border-default/60 pb-4">
                  <h2 className="text-[16.5px] font-bold tracking-[-0.015em] text-fg-primary">
                    Riwayat Perkembangan
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-fg-muted">
                    Urutan seluruh langkah yang sudah berjalan untuk kerja sama
                    ini.
                  </p>
                </div>

                <ol className="relative mt-5 flex-1 space-y-6 before:absolute before:top-4 before:bottom-4 before:left-[17px] before:w-[2px] before:bg-border-default/70">
                  {deal.timeline.map((event) => {
                    const style = getTimelineIconStyle(event.tone);
                    const { Icon } = style;
                    return (
                      <li
                        key={event.id}
                        className="relative flex items-start gap-4 pl-1"
                      >
                        <span
                          className={`relative z-10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${style.well}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1 pb-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-[14px] font-bold text-fg-primary leading-snug">
                              {formatFriendlyEventText(event.title)}
                            </h3>
                            <span className="shrink-0 text-[12px] font-medium text-fg-muted tabular-nums">
                              {event.timestamp}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] text-fg-secondary leading-relaxed">
                            {formatFriendlyEventText(event.description)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {/* Right Column (5 cols): Blue Schedule & Reminder + White Terms Summary */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                {/* Top Blue Card: Jadwal & Pengingat */}
                <section
                  aria-label="Jadwal dan Pengingat"
                  className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento"
                >
                  <h2 className="text-[16.5px] font-bold tracking-[-0.015em] text-white">
                    Jadwal &amp; Pengingat
                  </h2>

                  <div className="mt-4 divide-y divide-white/15 border-t border-white/15">
                    <div className="py-4">
                      <div className="flex items-center gap-2 text-[12px] font-medium text-white/80">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{deal.scheduleTitle}</span>
                      </div>
                      <p className="mt-1 text-[16px] font-bold text-white tabular-nums">
                        {deal.scheduleDisplay}
                      </p>
                      <p className="mt-1 text-[12.5px] font-medium text-emerald-200">
                        {deal.scheduleNote}
                      </p>
                    </div>

                    <Link
                      to="/creator/schedule/reminders"
                      className="group flex items-start justify-between gap-3 pt-4 transition-opacity hover:opacity-90"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[12px] font-medium text-white/80">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pengingat Terjadwal</span>
                        </div>
                        <p className="mt-1 text-[14.5px] font-bold text-white tabular-nums">
                          {deal.activeReminder}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="mt-1 h-4 w-4 shrink-0 text-white/80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </section>

                {/* Bottom White Card: Ringkasan Kesepakatan (Clean Hairlined List) */}
                <section
                  aria-label="Ringkasan Kesepakatan"
                  className="flex-1 rounded-3xl bg-white p-6 shadow-bento flex flex-col justify-between gap-4"
                >
                  <div>
                    <h2 className="text-[16.5px] font-bold tracking-[-0.015em] text-fg-primary">
                      Ringkasan Kesepakatan
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-fg-muted">
                      Rincian utama yang sedang diajukan atau disepakati.
                    </p>

                    <dl className="mt-4 divide-y divide-border-default/60 border-t border-border-default/60">
                      <div className="flex items-center justify-between gap-4 py-3.5 text-[13.5px]">
                        <dt className="text-fg-secondary">
                          Harga yang Diajukan
                        </dt>
                        <dd className="font-bold text-fg-primary tabular-nums text-right">
                          {deal.terms.priceLabel}
                        </dd>
                      </div>

                      <div className="flex items-center justify-between gap-4 py-3.5 text-[13.5px]">
                        <dt className="text-fg-secondary">Hak Pakai Konten</dt>
                        <dd className="font-bold text-fg-primary text-right">
                          {deal.terms.usageRights}
                        </dd>
                      </div>

                      <div className="flex items-center justify-between gap-4 py-3.5 pb-0 text-[13.5px]">
                        <dt className="text-fg-secondary">
                          Pembayaran &amp; Revisi
                        </dt>
                        <dd className="font-bold text-fg-primary text-right">
                          {deal.terms.paymentAndRevisions}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Mobile quick CTA to add deal reminder */}
                  <div className="lg:hidden pt-1">
                    <Button
                      type="button"
                      variant="primary"
                      fullWidth
                      leftIcon={Plus}
                      onClick={() => setReminderModalOpen(true)}
                    >
                      Buat Pengingat
                    </Button>
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}
      </div>

      {reminderModalOpen && (
        <ReminderFormModal
          key={`deal-rem-${deal?.id || "new"}`}
          isOpen={reminderModalOpen}
          initialReminder={{
            id: null,
            title: `Follow-up ${deal?.brandName || "Brand"}`,
            date: "2026-12-24",
            time: "10:00",
            dealCode: `${deal?.id || "DL-2026-042"} (${deal?.brandName || "Brand"})`,
            status: "scheduled",
          }}
          onCancel={() => setReminderModalOpen(false)}
          onSave={handleSaveDealReminder}
        />
      )}
    </CreatorWorkspaceLayout>
  );
}
