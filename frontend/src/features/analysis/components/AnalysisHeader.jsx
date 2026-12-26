import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";

function getAnalysisStatusBadge(status) {
  switch (status) {
    case "succeeded":
      return { tone: "success", label: "Analisis Berhasil" };
    case "running":
      return { tone: "info", label: "Sedang Menganalisis" };
    case "failed":
      return { tone: "destructive", label: "Analisis Gagal" };
    default:
      return { tone: "neutral", label: "Belum Dianalisis" };
  }
}

/**
 * Header for Tinjau Ekstraksi & Risiko (/creator/offers/:id):
 * - Desktop: Brand · Tinjau Ekstraksi & Risiko + StatusBadge + "Perubahan belum disimpan" + Batal & Simpan Koreksi.
 * - Mobile: Brand name + Risk count pill badge.
 */
export function AnalysisHeader({
  brandName,
  analysisStatus,
  riskSummary,
  isDirty = false,
  isSaving = false,
  onCancel,
  onSave,
}) {
  const statusBadge = getAnalysisStatusBadge(analysisStatus);
  const displayBrand = brandName || "Tawaran Endorse";
  const highCount = riskSummary?.highCount ?? 0;
  const mediumCount = riskSummary?.mediumCount ?? 0;

  const mobileBadge =
    highCount > 0
      ? { tone: "destructive", label: `${highCount} Risiko Tinggi` }
      : mediumCount > 0
        ? { tone: "warning", label: `${mediumCount} Risiko Sedang` }
        : { tone: statusBadge.tone, label: statusBadge.label };

  return (
    <header className="mb-4 lg:mb-5 rounded-[24px] lg:rounded-[28px] border border-white/90 bg-bg-surface px-4 py-3.5 sm:px-5 lg:px-6 lg:py-4 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <h1 className="truncate text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
          {displayBrand}
        </h1>
        <StatusBadge
          tone={mobileBadge.tone}
          label={mobileBadge.label}
          className="shrink-0"
        />
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              {displayBrand} · Tinjau Ekstraksi &amp; Risiko
            </h1>
            <StatusBadge tone={statusBadge.tone} label={statusBadge.label} />
            {isDirty && (
              <StatusBadge tone="warning" label="Perubahan belum disimpan" />
            )}
          </div>
          <p className="mt-0.5 text-[13.5px] text-fg-muted">
            Koreksi manual 8 field ekstraksi (nilai kosong tampil &quot;Tidak
            ditemukan&quot;) &amp; tinjau kutipan pemicu risiko.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="white"
            size="sm"
            disabled={!isDirty || isSaving}
            onClick={onCancel}
            className="px-5 py-2.5 min-h-[42px]"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isSaving}
            loadingText="Menyimpan..."
            disabled={!isDirty || isSaving}
            onClick={onSave}
            className="px-5 py-2.5 min-h-[42px]"
          >
            Simpan Koreksi
          </Button>
        </div>
      </div>
    </header>
  );
}
