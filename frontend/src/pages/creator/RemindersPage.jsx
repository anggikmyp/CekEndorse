import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Bell, Plus, Trash2 } from "lucide-react";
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

export function RemindersPage() {
  const [reminders, setReminders] = useState(loadMockReminders);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [alert, setAlert] = useState(null);

  const activeReminders = reminders.filter((r) => r.status !== "done");
  const doneCount = reminders.length - activeReminders.length;
  const nextReminder = activeReminders[0] || null;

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
    const dealShort = formData.dealCode.split(" (")[0].startsWith("Deal")
      ? formData.dealCode.split(" (")[0]
      : `Deal ${formData.dealCode.split(" (")[0]}`;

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
        title: "Pengingat Diperbarui",
        message: `Pengingat "${formData.title}" berhasil diperbarui (WIB).`,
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
        title: "Pengingat Baru Ditambahkan",
        message: `Pengingat internal "${formData.title}" tersimpan untuk ${dateDisplay}.`,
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
      title: "Pengingat Dihapus",
      message: `Pengingat "${reminder.title}" telah dihapus dari daftar Anda.`,
    });
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        {/* Header aligned with Schedule & Dashboard */}
        <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
          {/* Mobile Header */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                to="/creator/schedule"
                aria-label="Kembali ke Kalender Jadwal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                <h1 className="truncate text-[18px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                  Pengingat (WIB)
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-primary px-3.5 py-2 text-[12px] font-semibold text-white shadow-btn hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Baru</span>
            </button>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center justify-between gap-5">
            <div className="flex items-center gap-3.5 min-w-0">
              <Link
                to="/creator/schedule"
                title="Kembali ke Kalender Jadwal"
                aria-label="Kembali ke Kalender Jadwal"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
              >
                <ArrowLeft className="h-[19px] w-[19px]" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                <h1 className="text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                  Pengingat &amp; Tindak Lanjut (Reminders)
                </h1>
                <p className="mt-0.5 text-[13.5px] text-fg-muted">
                  Kelola pengingat produksi, tenggat tayang, dan follow-up
                  pembayaran dalam zona waktu WIB (UTC+7).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Button
                type="button"
                variant="primary"
                leftIcon={Plus}
                onClick={handleOpenCreate}
                className="min-h-11 py-2 px-5 text-[14px]"
              >
                Buat Pengingat Baru
              </Button>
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

        {alert && (
          <div className="mb-4">
            <InlineAlert
              tone={alert.tone}
              title={alert.title}
              message={alert.message}
            />
          </div>
        )}

        {/* Split Bento (4 cols Blue Summary + 8 cols White Reminders List) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch pb-8 lg:pb-0">
          {/* Left Column (4 cols): Blue Gradient Summary Card */}
          <section
            aria-label="Ringkasan Pengingat Aktif WIB"
            className="lg:col-span-4 rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12.5px] font-medium text-white/85">
                  Pengingat Aktif (WIB)
                </p>
                <span className="rounded-full bg-white/18 px-3 py-0.5 text-[11px] font-semibold text-white">
                  Asia/Jakarta
                </span>
              </div>

              <p className="text-[30px] xl:text-[34px] font-bold tracking-[-0.025em] text-white tabular-nums leading-tight">
                {activeReminders.length} Aktif · {doneCount} Selesai
              </p>

              {/* Next Reminder Frosted Box */}
              <div className="rounded-2xl bg-white/14 p-4 space-y-1">
                <p className="text-[11px] font-medium text-white/75">
                  Pengingat Berikutnya
                </p>
                {nextReminder ? (
                  <>
                    <p className="text-[15px] font-bold text-white leading-snug">
                      {nextReminder.shortTitle}
                    </p>
                    <p className="text-[12.5px] text-white/85 tabular-nums">
                      {nextReminder.nextDisplay}
                    </p>
                  </>
                ) : (
                  <p className="text-[13px] font-semibold text-white/90">
                    Semua pengingat sudah selesai
                  </p>
                )}
              </div>

              <p className="text-[12.5px] text-white/80 leading-relaxed">
                Pengingat bersifat internal hanya untuk akun Anda dan tidak
                mengirim pesan apa pun ke Brand.
              </p>
            </div>
          </section>

          {/* Right Column (8 cols): White Bento Reminders List */}
          <section
            aria-label="Daftar Pengingat Anda"
            className="lg:col-span-8 rounded-3xl bg-bg-surface p-5 lg:p-6 shadow-bento flex flex-col gap-4"
          >
            <h2 className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
              Daftar Pengingat Anda
            </h2>

            {reminders.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center rounded-2xl bg-brand-primary/4 px-6 py-12 text-center space-y-3">
                <p className="text-[15px] font-bold text-fg-primary">
                  Belum ada pengingat tersimpan
                </p>
                <p className="text-[13px] text-fg-muted">
                  Tambahkan pengingat produksi, tenggat tayang, atau follow-up
                  pembayaran dalam WIB.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  leftIcon={Plus}
                  onClick={handleOpenCreate}
                >
                  Buat Pengingat Pertama
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {reminders.map((item) => {
                  const meta =
                    REMINDER_STATUS_META[item.status] ||
                    REMINDER_STATUS_META.scheduled;
                  const isDone = item.status === "done";

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl px-4 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
                        isDone
                          ? "bg-brand-primary/4 opacity-75"
                          : "bg-brand-primary/6 hover:bg-brand-primary/10"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[14.5px] font-bold ${
                            isDone ? "text-fg-secondary" : "text-fg-primary"
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-fg-muted tabular-nums">
                          {item.dateDisplay} · {item.dealShort}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <StatusBadge tone={meta.tone} label={meta.label} />

                        {!isDone && (
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="rounded-full bg-bg-surface px-4 py-1.5 text-[12.5px] font-semibold text-fg-primary shadow-btn hover:bg-blue-50/70 hover:text-brand-primary transition-colors cursor-pointer"
                          >
                            Ubah
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteReminder(item)}
                          title={`Hapus pengingat ${item.title}`}
                          aria-label={`Hapus pengingat ${item.title}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-fg-muted shadow-btn hover:bg-red-50 hover:text-status-destructive transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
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
