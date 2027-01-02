import { Link } from "react-router-dom";
import { ArrowLeft, Bell } from "lucide-react";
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
 * Header for Tinjau Detail (/creator/offers/:id) — aligned 1:1 with Dashboard & Offer List headers:
 * - Circular white Back button + Brand title + StatusBadge + Batal/Simpan Koreksi + Circular Bell button.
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
    <header className="mb-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
      {/* Mobile Header */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to="/creator/offers"
            aria-label="Kembali ke daftar tawaran"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn hover:bg-blue-50/70 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <h1 className="truncate text-[19px] sm:text-[20px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
            {displayBrand}
          </h1>
        </div>
        <StatusBadge
          tone={mobileBadge.tone}
          label={mobileBadge.label}
          className="shrink-0"
        />
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-5">
        <div className="flex items-center gap-8 min-w-0">
          <Link
            to="/creator/offers"
            title="Kembali ke Daftar Tawaran"
            aria-label="Kembali ke daftar tawaran"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
          >
            <ArrowLeft className="h-[19px] w-[19px]" aria-hidden="true" />
          </Link>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                {displayBrand}
              </h1>
              <StatusBadge tone={statusBadge.tone} label={statusBadge.label} />
              {isDirty && (
                <StatusBadge tone="warning" label="Perubahan belum disimpan" />
              )}
            </div>
            <p className="mt-1 text-[13px] xl:text-[13.5px] text-fg-muted leading-snug">
              Tinjau detail kerja sama dan potensi risiko sebelum menyusun
              balasan.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            type="button"
            variant="white"
            size="sm"
            disabled={!isDirty || isSaving}
            onClick={onCancel}
            className="min-h-11 px-5 py-2 text-[14px] border-0"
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
            className="min-h-11 px-5 py-2 text-[14px]"
          >
            Simpan Koreksi
          </Button>

          <Link
            to="/creator/approvals"
            title="Notifikasi & Pengingat"
            aria-label="Notifikasi dan pengingat"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70"
          >
            <Bell
              className="h-[19px] w-[19px]"
              strokeWidth={2}
              aria-hidden="true"
            />
            {(highCount > 0 || mediumCount > 0) && (
              <span
                aria-hidden="true"
                className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand-primary ring-2 ring-bg-surface"
              />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
