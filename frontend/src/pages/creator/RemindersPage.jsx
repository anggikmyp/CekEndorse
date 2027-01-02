import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Bell, Clock, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ReminderFormModal } from "@/features/schedule/components/ReminderFormModal";
import {
  formatReminderDateDisplay,
  loadMockReminders,
  REMINDER_STATUS_META,
  saveMockReminders,
} from "@/features/schedule/services/remindersMock";

const FILTER_TABS = [
  { id: "all", label: "Semua" },
  { id: "active", label: "Aktif" },
  { id: "done", label: "Selesai" },
];

function formatFriendlyReminderMeta(dateDisplay, dealShort) {
  const cleanDate = String(dateDisplay || "").replace(/\s*\(UTC\+7\)/gi, "");
  const cleanDeal = String(dealShort || "").replace(/^Deal\s+DL-\d{4}-\d+$/i, "");
  return [cleanDate, cleanDeal].filter(Boolean).join(" · ");
}

export function RemindersPage() {
  const [reminders, setReminders] = useState(loadMockReminders);
  const [activeFilter, setActiveFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [alert, setAlert] = useState(null);

  const activeReminders = reminders.filter((r) => r.status !== "done");
  const doneCount = reminders.length - activeReminders.length;
  const nextReminder = activeReminders[0] || null;

  const filteredReminders = useMemo(() => {
    if (activeFilter === "active") {
      return reminders.filter((r) => r.status !== "done");
    }
    if (activeFilter === "done") {
      return reminders.filter((r) => r.status === "done");
    }
    return reminders;
  }, [reminders, activeFilter]);

  function handleOpenCreate() {
    setEditingReminder(null);
    setModalOpen(true);
  }

  function handleOpenEdit(reminder) {
    setEditingReminder(reminder);
    setModalOpen(true);
  }

  function handleSaveReminder(formData) {
    const dateDisplay = formatReminderDateDisplay(formData.date, formData.time);
    const dealShort = formData.dealCode.trim();

    let updated;
    if (formData.id) {
      updated = reminders.map((item) =>
        item.id === formData.id
          ? {
              ...item,
              title: formData.title,
              shortTitle: formData.title.split(" · ")[0],
              date: formData.date,
              time: formData.time,
              dateDisplay,
              nextDisplay: dateDisplay.replace(" (UTC+7)", ""),
              dealCode: formData.dealCode,
              dealShort,
              status: formData.status,
            }
          : item,
      );
      setAlert({
        tone: "success",
        title: "Pengingat berhasil diperbarui",
        message: `Pengingat "${formData.title}" sudah disimpan untuk ${dateDisplay.replace(" (UTC+7)", "")}.`,
      });
    } else {
      const created = {
        id: `rem-${Date.now()}`,
        title: formData.title,
        shortTitle: formData.title.split(" · ")[0],
        date: formData.date,
        time: formData.time,
        dateDisplay,
        nextDisplay: dateDisplay.replace(" (UTC+7)", ""),
        dealCode: formData.dealCode,
        dealShort,
        status: "scheduled",
      };
      updated = [created, ...reminders];
      setAlert({
        tone: "success",
        title: "Pengingat baru berhasil dibuat",
        message: `Pengingat "${formData.title}" sudah dijadwalkan untuk ${dateDisplay.replace(" (UTC+7)", "")}.`,
      });
    }

    setReminders(updated);
    saveMockReminders(updated);
    setModalOpen(false);
    setEditingReminder(null);
  }

  function handleDeleteReminder(reminder) {
    const updated = reminders.filter((item) => item.id !== reminder.id);
    setReminders(updated);
    saveMockReminders(updated);
    setAlert({
      tone: "info",
      title: "Pengingat dihapus",
      message: `Pengingat "${reminder.title}" telah dihapus dari daftar Anda.`,
    });
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Consistent CekEndorse Bento Header */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                to="/creator/schedule"
                aria-label="Kembali ke Jadwal Tayang"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <h1 className="truncate text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                Pengingat Saya
              </h1>
            </div>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-primary px-3.5 py-2 text-[12px] font-semibold text-white shadow-btn transition-colors hover:bg-brand-primary/90"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Buat</span>
            </button>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="flex items-center gap-3.5 min-w-0">
              <Link
                to="/creator/schedule"
                title="Kembali ke Jadwal Tayang"
                aria-label="Kembali ke Jadwal Tayang"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <ArrowLeft className="h-[19px] w-[19px]" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                <h1 className="text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                  Pengingat &amp; Tindak Lanjut
                </h1>
                <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
                  Catat pengingat produksi, tenggat tayang, dan jadwal penagihan
                  pembayaran dalam Waktu Indonesia Barat (WIB).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-brand-primary px-4 text-[13px] font-semibold text-white shadow-btn transition-colors duration-200 hover:bg-brand-primary/90"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Buat Pengingat</span>
              </button>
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

        {alert && (
          <div className="mb-4">
            <InlineAlert
              tone={alert.tone}
              title={alert.title}
              message={alert.message}
              className={
                alert.tone === "success"
                  ? "bg-none! bg-emerald-100/85 ring-1 ring-inset ring-emerald-300/80"
                  : ""
              }
            />
          </div>
        )}

        {/* Main White Bento Wrapper matching Creator Workspace */}
        <div className="flex-1 flex flex-col rounded-3xl lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento pb-8 lg:pb-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch">
            {/* Left Column (4 cols): Blue Gradient Summary Card with Editorial Stat Hierarchy */}
            <section
              aria-label="Ringkasan Pengingat Aktif"
              className="lg:col-span-4 rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 xl:p-7 text-white shadow-bento flex flex-col justify-between gap-6"
            >
              <div className="space-y-6">
                {/* Top Header */}
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14px] font-bold tracking-[-0.01em] text-white">
                    Ringkasan Pengingat
                  </h2>
                  <span className="rounded-full bg-white/18 px-3 py-0.5 text-[11px] font-semibold text-white">
                    WIB
                  </span>
                </div>

                {/* Split 2-Column Big Metric Hierarchy */}
                <div className="grid grid-cols-2 divide-x divide-white/20">
                  <div className="pr-4">
                    <p className="text-[38px] xl:text-[42px] font-bold tracking-[-0.03em] text-white tabular-nums leading-none">
                      {activeReminders.length}
                    </p>
                    <p className="mt-2 text-[12.5px] font-medium text-white/80">
                      Sedang Aktif
                    </p>
                  </div>
                  <div className="pl-5">
                    <p className="text-[38px] xl:text-[42px] font-bold tracking-[-0.03em] text-white/90 tabular-nums leading-none">
                      {doneCount}
                    </p>
                    <p className="mt-2 text-[12.5px] font-medium text-white/80">
                      Sudah Selesai
                    </p>
                  </div>
                </div>

                {/* Next Reminder Spotlight */}
                <div className="border-t border-white/15 pt-5">
                  <div className="rounded-2xl bg-white/14 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                        Pengingat Terdekat
                      </p>
                      {nextReminder && (
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                          Segera
                        </span>
                      )}
                    </div>

                    {nextReminder ? (
                      <div className="space-y-2.5">
                        <p className="text-[15px] font-bold text-white leading-snug">
                          {nextReminder.title}
                        </p>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/16 px-3 py-1 text-[12px] font-semibold text-white tabular-nums">
                          <Clock
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{nextReminder.nextDisplay}</span>
                        </span>
                      </div>
                    ) : (
                      <p className="text-[13.5px] font-semibold text-white/90">
                        Semua pengingat sudah selesai
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Privacy Note */}
              <div className="border-t border-white/15 pt-4 flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200"
                  aria-hidden="true"
                />
                <p className="text-[12px] text-white/85 leading-relaxed">
                  Pengingat ini hanya untuk akun Anda dan tidak mengirim pesan
                  apa pun ke brand.
                </p>
              </div>
            </section>

            {/* Right Column (8 cols): Clean Hairlined Reminders Table */}
            <section
              aria-label="Daftar Pengingat Saya"
              className="lg:col-span-8 rounded-3xl bg-white p-5 lg:p-6 shadow-bento flex flex-col"
            >
              {/* Top Bar: Title + Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default/60 pb-4">
                <h2 className="text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
                  Daftar Pengingat
                </h2>

                <div
                  role="tablist"
                  aria-label="Saring status pengingat"
                  className="flex items-center gap-1.5"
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
                        className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold shadow-btn transition-colors duration-200 ${
                          isActive
                            ? "bg-brand-primary text-white"
                            : "bg-white text-fg-secondary hover:text-brand-primary"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desktop Column Header */}
              <div className="hidden sm:grid sm:grid-cols-[minmax(0,1fr)_168px_116px] items-center gap-4 border-b border-border-default/60 px-2 py-3 text-[11.5px] font-semibold uppercase tracking-wider text-fg-muted">
                <span>Pengingat &amp; Waktu</span>
                <span className="text-center">Status</span>
                <span className="text-center">Aksi</span>
              </div>

              {filteredReminders.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center px-6 py-14 text-center space-y-3">
                  <p className="text-[15px] font-bold text-fg-primary">
                    Belum ada pengingat di daftar ini
                  </p>
                  <p className="text-[13px] text-fg-muted">
                    Tambahkan pengingat produksi, tenggat tayang, atau jadwal
                    penagihan pembayaran Anda.
                  </p>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    leftIcon={Plus}
                    onClick={handleOpenCreate}
                  >
                    Buat Pengingat Baru
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-border-default/60">
                  {filteredReminders.map((item) => {
                    const meta =
                      REMINDER_STATUS_META[item.status] ||
                      REMINDER_STATUS_META.scheduled;
                    const isDone = item.status === "done";

                    return (
                      <div
                        key={item.id}
                        className={`grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_168px_116px] items-center gap-3 sm:gap-4 px-2 py-4 transition-colors ${
                          isDone ? "opacity-65" : "hover:bg-brand-primary/4"
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`truncate text-[14px] font-bold ${
                              isDone ? "text-fg-secondary" : "text-fg-primary"
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-[12.5px] text-fg-secondary tabular-nums">
                            {formatFriendlyReminderMeta(
                              item.dateDisplay,
                              item.dealShort,
                            )}
                          </p>
                        </div>

                        {/* Uniform Centered Status Badge */}
                        <div className="flex sm:justify-center">
                          <StatusBadge
                            tone={meta.tone}
                            label={meta.label}
                            className="sm:w-full justify-center"
                          />
                        </div>

                        {/* Aligned Action Controls */}
                        <div className="flex items-center sm:justify-end gap-2">
                          {!isDone && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(item)}
                              className="rounded-full bg-white px-3.5 py-1.5 text-[12px] font-semibold text-fg-primary shadow-btn transition-colors hover:text-brand-primary"
                            >
                              Ubah
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteReminder(item)}
                            title={`Hapus pengingat ${item.title}`}
                            aria-label={`Hapus pengingat ${item.title}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-fg-muted shadow-btn transition-colors hover:bg-red-50 hover:text-status-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {modalOpen && (
        <ReminderFormModal
          key={editingReminder?.id || "new-reminder"}
          isOpen={modalOpen}
          initialReminder={editingReminder}
          onCancel={() => {
            setModalOpen(false);
            setEditingReminder(null);
          }}
          onSave={handleSaveReminder}
        />
      )}
    </CreatorWorkspaceLayout>
  );
}
