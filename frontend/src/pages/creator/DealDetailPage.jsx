import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Bell,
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
            : "Gagal memuat detail deal.",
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
      dealShort: `Deal ${deal?.id || formData.dealCode.split(" ")[0]}`,
      status: "scheduled",
    };
    saveMockReminders([created, ...existing]);
    setReminderModalOpen(false);
    setAlert({
      tone: "success",
      title: "Pengingat Deal Ditambahkan",
      message: `Pengingat "${formData.title}" tersimpan untuk ${dateDisplay}.`,
    });
  }

  const statusMeta =
    DEAL_STATUS_META[deal?.status] || DEAL_STATUS_META.baru;

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Header aligned with Dashboard & Offer Detail */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                to="/creator/deals"
                aria-label="Kembali ke Daftar Deal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <h1 className="truncate text-[18px] font-bold tracking-[-0.02em] text-fg-primary">
                {deal?.brandName || "Detail Deal"}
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
                title="Kembali ke Daftar Deal"
                aria-label="Kembali ke Daftar Deal"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <ArrowLeft className="h-[19px] w-[19px]" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                    Detail Deal: {deal?.brandName || id}
                  </h1>
                  {deal && (
                    <StatusBadge
                      tone={statusMeta.tone}
                      label={statusMeta.label}
                    />
                  )}
                </div>
                {deal && (
                  <p className="mt-0.5 text-[13.5px] text-fg-muted tabular-nums">
                    ID Deal: {deal.id} · {deal.deliverable} · Diperbarui{" "}
                    {deal.updatedAtLabel}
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
                Tambah Pengingat Deal
              </Button>
              <Link
                to="/creator/schedule/reminders"
                title="Lihat Semua Pengingat"
                aria-label="Lihat Semua Pengingat"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <Bell className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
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
              title="Gagal memuat detail deal"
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch pb-8 lg:pb-0">
            {/* Left Column (7 cols): Timeline Perubahan Status */}
            <section
              aria-label="Timeline Perubahan Status"
              className="lg:col-span-7 rounded-3xl bg-bg-surface p-5 lg:p-6 shadow-bento flex flex-col gap-4"
            >
              <h2 className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
                Timeline Perubahan Status (Sumber Backend)
              </h2>

              <div className="space-y-3.5">
                {deal.timeline.map((event) => {
                  const style = getTimelineIconStyle(event.tone);
                  const { Icon } = style;
                  return (
                    <article
                      key={event.id}
                      className="flex items-start gap-3.5 rounded-2xl bg-brand-primary/6 p-4"
                    >
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style.well}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[14px] font-bold text-fg-primary leading-snug">
                          {event.title}
                        </h3>
                        <p className="mt-1 text-[12.5px] text-fg-secondary leading-5">
                          {event.description}
                        </p>
                        <p className="mt-1.5 text-[11.5px] font-medium text-fg-muted tabular-nums">
                          {event.timestamp}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Right Column (5 cols): Blue Schedule/Reminders + White Terms Summary */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              {/* Top Blue Card: Jadwal & Pengingat Terkait (WIB) */}
              <section
                aria-label="Jadwal dan Pengingat Terkait WIB"
                className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento space-y-4"
              >
                <h2 className="text-[18px] font-bold tracking-[-0.015em] text-white">
                  Jadwal &amp; Pengingat Terkait (WIB)
                </h2>

                <div className="rounded-2xl bg-white/14 p-4 space-y-1">
                  <p className="text-[11.5px] font-medium text-white/80">
                    {deal.scheduleTitle}
                  </p>
                  <p className="text-[15.5px] font-bold text-white tabular-nums">
                    {deal.scheduleDisplay}
                  </p>
                  <p className="text-[12px] font-medium text-emerald-200">
                    {deal.scheduleNote}
                  </p>
                </div>

                <Link
                  to="/creator/schedule/reminders"
                  className="block rounded-2xl bg-white/14 p-4 space-y-1 transition-colors hover:bg-white/20"
                >
                  <p className="text-[11.5px] font-medium text-white/80">
                    Pengingat Aktif (FR-12)
                  </p>
                  <p className="text-[14px] font-bold text-white tabular-nums">
                    {deal.activeReminder}
                  </p>
                </Link>
              </section>

              {/* Bottom White Card: Ringkasan Ketentuan Diajukan */}
              <section
                aria-label="Ringkasan Ketentuan Diajukan"
                className="flex-1 rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <h2 className="text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
                    Ringkasan Ketentuan Diajukan
                  </h2>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-primary/6 px-4 py-3 text-[13px]">
                      <span className="font-medium text-fg-secondary">
                        Tarif Penawaran Balik
                      </span>
                      <span className="font-bold text-fg-primary tabular-nums">
                        {deal.terms.priceLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-primary/6 px-4 py-3 text-[13px]">
                      <span className="font-medium text-fg-secondary">
                        Hak Pakai Iklan Berbayar
                      </span>
                      <span className="font-bold text-fg-primary">
                        {deal.terms.usageRights}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-primary/6 px-4 py-3 text-[13px]">
                      <span className="font-medium text-fg-secondary">
                        Termin &amp; Revisi
                      </span>
                      <span className="font-bold text-fg-primary">
                        {deal.terms.paymentAndRevisions}
                      </span>
                    </div>
                  </div>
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
                    Tambah Pengingat Deal
                  </Button>
                </div>
              </section>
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
