import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { ScheduleCalendarPanel } from "@/features/schedule/components/ScheduleCalendarPanel";
import { ScheduleHeader } from "@/features/schedule/components/ScheduleHeader";
import { ScheduleRightColumn } from "@/features/schedule/components/ScheduleRightColumn";
import {
  createCreatorScheduleEvent,
  fetchCreatorSchedule,
} from "@/features/schedule/services/scheduleApi";
import { ApiClientError } from "@/lib/apiClient";

export function SchedulePage() {
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [schedule, setSchedule] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);
  const [proposedSlotId, setProposedSlotId] = useState(null);
  const [addSlotOpen, setAddSlotOpen] = useState(false);
  const [isCreatingSlot, setIsCreatingSlot] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchCreatorSchedule({ simulateState, signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setSchedule(data);
        setLoadError(null);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        setLoadError(
          error instanceof ApiClientError
            ? error.message
            : "Terjadi kesalahan saat memuat jadwal WIB Anda.",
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

  function handleProposeSlot(slot) {
    setProposedSlotId(slot.id);
    setSelectedDay(slot.day);
    setAlert({
      tone: "success",
      title: "Tanggal Pengganti Dipilih",
      message: `Tanggal ${slot.dateLabel} siap dimasukkan ke draf balasan Anda (belum dikirim ke brand).`,
    });
  }

  async function handleCreateSlot(payload) {
    setAlert(null);
    setIsCreatingSlot(true);
    try {
      const updated = await createCreatorScheduleEvent(payload);
      setSchedule(updated);
      setAlert({
        tone: "success",
        title: "Jadwal Berhasil Ditambahkan",
        message: `${payload.title} pada ${payload.date} (${payload.time} WIB) sudah tercatat di kalender Anda.`,
      });
    } catch (error) {
      setAlert({
        tone: "error",
        title: "Gagal menambahkan jadwal",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Tidak dapat menyimpan jadwal saat ini.",
      });
    } finally {
      setIsCreatingSlot(false);
    }
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        <ScheduleHeader
          onOpenAddSlot={() => setAddSlotOpen((prev) => !prev)}
          conflictCount={schedule?.conflicts?.length ?? 0}
        />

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

        {loadError ? (
          <div className="rounded-3xl bg-bg-surface p-6 shadow-bento flex flex-wrap items-center justify-between gap-4">
            <InlineAlert
              tone="error"
              title="Gagal memuat jadwal tayang"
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
            <div className="lg:col-span-7 h-[420px] rounded-3xl bg-blue-200/60 animate-pulse" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-28 rounded-3xl bg-amber-100/70 animate-pulse" />
              <div className="h-72 rounded-3xl bg-bg-surface animate-pulse shadow-bento" />
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col rounded-3xl lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento pb-8 lg:pb-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch">
              <div className="lg:col-span-7 flex flex-col">
                <ScheduleCalendarPanel
                  schedule={schedule}
                  selectedDay={selectedDay}
                  onSelectDay={setSelectedDay}
                />
              </div>

              <div className="lg:col-span-5 flex flex-col">
                <ScheduleRightColumn
                  conflicts={schedule?.conflicts || []}
                  alternatives={schedule?.alternatives || []}
                  proposedSlotId={proposedSlotId}
                  onProposeSlot={handleProposeSlot}
                  addSlotOpen={addSlotOpen}
                  onCloseAddSlot={() => setAddSlotOpen(false)}
                  onCreateSlot={handleCreateSlot}
                  isCreatingSlot={isCreatingSlot}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </CreatorWorkspaceLayout>
  );
}
