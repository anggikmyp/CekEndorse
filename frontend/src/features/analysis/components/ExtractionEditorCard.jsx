import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatSafeRawText } from "../utils/safeTextFormat";

function renderHighlightedRawText(text, highlightQuote) {
  if (!highlightQuote || !text) return text;
  const idx = text.toLowerCase().indexOf(highlightQuote.toLowerCase());
  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + highlightQuote.length);
  const after = text.slice(idx + highlightQuote.length);

  return (
    <>
      {before}
      <mark className="rounded bg-amber-200/90 px-1 py-0.5 font-semibold text-fg-primary">
        {match}
      </mark>
      {after}
    </>
  );
}

function ExtractionInputTile({
  label,
  name,
  value,
  onChange,
  tone = "default",
  disabled = false,
}) {
  const [isFocused, setIsFocused] = useState(false);
  const isNullValue = value === null || value === undefined || value === "";

  const tileClasses =
    tone === "warning"
      ? "bg-amber-100/75 hover:bg-amber-100"
      : tone === "danger"
        ? "bg-red-100/70 hover:bg-red-100/90"
        : isFocused
          ? "bg-bg-surface ring-2 ring-brand-primary/25 shadow-bento"
          : "bg-brand-primary/6 hover:bg-brand-primary/10";

  const labelClasses =
    tone === "warning"
      ? "text-status-warning"
      : tone === "danger"
        ? "text-status-destructive"
        : "text-fg-muted";

  const valueClasses =
    tone === "warning"
      ? "text-status-warning font-bold"
      : tone === "danger"
        ? "text-status-destructive font-bold"
        : "text-fg-primary font-semibold";

  return (
    <label
      className={`block rounded-2xl px-4 py-3 transition-all cursor-text ${tileClasses}`}
    >
      <span className={`block text-[11.5px] font-medium mb-1 ${labelClasses}`}>
        {label}
      </span>

      {isNullValue && !isFocused ? (
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[12px] font-semibold text-fg-secondary">
            Tidak ditemukan
          </span>
          <input
            name={name}
            type="text"
            value=""
            disabled={disabled}
            onFocus={() => setIsFocused(true)}
            onChange={(e) => onChange(name, e.target.value || null)}
            aria-label={label}
            className="w-4 bg-transparent text-transparent focus:outline-none"
          />
        </div>
      ) : (
        <input
          name={name}
          type="text"
          value={value ?? ""}
          disabled={disabled}
          placeholder="Kosongkan untuk Tidak ditemukan"
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => {
            const next = e.target.value;
            onChange(name, next.trim() === "" ? null : next);
          }}
          className={`w-full bg-transparent text-[14px] tabular-nums focus:outline-none placeholder:text-slate-400 placeholder:font-normal ${valueClasses}`}
        />
      )}
    </label>
  );
}

/**
 * 8-Field Structured Extraction Editor (F3.2):
 * - Desktop: Full 2-column editable grid + Safe Monospace Raw Text Box ([URL Non-Aktif]).
 * - Mobile: Compact summary box with expandable 8-field editor + Batal/Simpan Koreksi.
 */
export function ExtractionEditorCard({
  extracted,
  rawText,
  highlightedQuote = null,
  onFieldChange,
  isDirty,
  isSaving,
  onCancel,
  onSave,
}) {
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);

  const safeRawText = formatSafeRawText(rawText);

  const fields = [
    {
      name: "brandName",
      label: "Nama Brand",
      tone: "default",
    },
    {
      name: "contentType",
      label: "Jenis Konten",
      tone: "default",
    },
    {
      name: "contentQuantity",
      label: "Jumlah Konten",
      tone: "default",
    },
    {
      name: "budgetDisplay",
      label: "Anggaran Ditawarkan",
      tone: "default",
    },
    {
      name: "deadline",
      label: "Tanggal Tayang (WIB)",
      tone: extracted?.hasScheduleConflict ? "warning" : "default",
    },
    {
      name: "usageRights",
      label: "Hak Pakai (Usage Rights)",
      tone: extracted?.hasUsageRisk ? "danger" : "default",
    },
    {
      name: "revisions",
      label: extracted?.revisions ? "Batas Revisi" : "Batas Revisi (Null)",
      tone: "default",
    },
    {
      name: "paymentTerms",
      label: extracted?.paymentTerms
        ? "Termin Pembayaran"
        : "Termin Pembayaran (Null)",
      tone: "default",
    },
  ];

  return (
    <section
      aria-label="Editor Ekstraksi Terstruktur 8 Field Wajib"
      className="rounded-3xl bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento flex flex-col h-full"
    >
      {/* Mobile Compact Summary + Expandable Editor */}
      <div className="lg:hidden space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-fg-primary">
            Ekstraksi (Koreksi Manual)
          </h2>
          <button
            type="button"
            onClick={() => setMobileEditorOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-full bg-bg-bento-tint px-3 py-1 text-[12px] font-semibold text-brand-primary shadow-btn cursor-pointer"
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            <span>{mobileEditorOpen ? "Tutup Edit" : "Koreksi"}</span>
          </button>
        </div>

        {!mobileEditorOpen ? (
          <div className="rounded-2xl bg-brand-primary/6 px-4 py-3.5 space-y-1 text-[13px] tabular-nums">
            <p className="text-fg-secondary">
              Anggaran:{" "}
              <span className="font-semibold text-fg-primary">
                {extracted?.budgetDisplay || "Tidak ditemukan"}
              </span>{" "}
              ·{" "}
              <span className="font-semibold text-fg-primary">
                {extracted?.contentQuantity ||
                  extracted?.contentType ||
                  "Tidak ditemukan"}
              </span>
            </p>
            <p className="text-fg-primary font-medium">
              Revisi: {extracted?.revisions || "Tidak ditemukan"} · Bayar:{" "}
              {extracted?.paymentTerms || "Tidak ditemukan"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5">
              {fields.map((f) => (
                <ExtractionInputTile
                  key={f.name}
                  label={f.label}
                  name={f.name}
                  value={extracted?.[f.name]}
                  tone={f.tone}
                  disabled={isSaving}
                  onChange={onFieldChange}
                />
              ))}
            </div>

            {isDirty && (
              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="white"
                  size="sm"
                  disabled={isSaving}
                  onClick={onCancel}
                  className="flex-1"
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={isSaving}
                  loadingText="Menyimpan..."
                  onClick={onSave}
                  className="flex-1"
                >
                  Simpan Koreksi
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Desktop Full 8-Field Editor + Safe Raw Text */}
      <div className="hidden lg:flex lg:flex-col space-y-6">
        <div className="space-y-4">
          <div>
            <h2 className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
              Detail Tawaran Kerja Sama
            </h2>
            <p className="mt-0.5 text-[12.5px] text-fg-muted">
              Ringkasan informasi kerja sama untuk membantu Anda meninjau
              tawaran sebelum mengambil keputusan.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {fields.map((f) => (
              <ExtractionInputTile
                key={f.name}
                label={f.label}
                name={f.name}
                value={extracted?.[f.name]}
                tone={f.tone}
                disabled={isSaving}
                onChange={onFieldChange}
              />
            ))}
          </div>
        </div>

        {/* Safe Raw Offer Text Section (Heading outside box matching Editor heading) */}
        <div className="space-y-3">
          <div>
            <h2 className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
              Detail Pesan Brand
            </h2>
            <p className="mt-0.5 text-[12.5px] text-fg-muted">
              Tinjau kembali isi pesan untuk memastikan semua detail tawaran
              sudah sesuai sebelum memberikan balasan.
            </p>
          </div>

          <div className="rounded-2xl bg-brand-primary/6 p-4">
            <p className="text-[13px] text-fg-primary leading-relaxed whitespace-pre-wrap wrap-break-word select-text">
              &quot;{renderHighlightedRawText(safeRawText, highlightedQuote)}
              &quot;
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
