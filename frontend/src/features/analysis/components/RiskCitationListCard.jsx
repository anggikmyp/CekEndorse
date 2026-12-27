import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Translucent ring-inset indicator cards on white Bento surface:
 * - Default: soft red / amber / emerald tint with crisp inset ring (Agenda Bulan Ini model)
 * - Selected (clicked to highlight quote): intensifies in the same indicator hue
 */
function getSeverityStyles(severity, isSelected = false) {
  if (severity === "high") {
    return {
      Icon: AlertTriangle,
      card: isSelected
        ? "bg-red-200/85 ring-2 ring-inset ring-red-500"
        : "bg-red-100/70 ring-1 ring-inset ring-red-300/80 hover:bg-red-100",
      well: isSelected
        ? "bg-red-300/80 text-red-900"
        : "bg-red-200/80 text-status-destructive",
      quoteText: isSelected ? "text-red-900" : "text-status-destructive",
      divider: isSelected ? "border-red-400/50" : "border-red-300/50",
    };
  }

  if (severity === "medium") {
    return {
      Icon: AlertTriangle,
      card: isSelected
        ? "bg-amber-200/85 ring-2 ring-inset ring-amber-500"
        : "bg-amber-100/75 ring-1 ring-inset ring-amber-300/80 hover:bg-amber-100",
      well: isSelected
        ? "bg-amber-300/80 text-amber-900"
        : "bg-amber-200/80 text-status-warning",
      quoteText: isSelected ? "text-amber-900" : "text-status-warning",
      divider: isSelected ? "border-amber-400/50" : "border-amber-300/50",
    };
  }

  return {
    Icon: CheckCircle2,
    card: isSelected
      ? "bg-emerald-200/85 ring-2 ring-inset ring-emerald-500"
      : "bg-emerald-100/70 ring-1 ring-inset ring-emerald-300/80 hover:bg-emerald-100",
    well: isSelected
      ? "bg-emerald-300/80 text-emerald-900"
      : "bg-emerald-200/80 text-status-success",
    quoteText: isSelected ? "text-emerald-900" : "text-status-success",
    divider: isSelected ? "border-emerald-400/50" : "border-emerald-300/50",
  };
}

/**
 * Risk Flags & Verbatim Trigger Quotes Card (F3.3):
 * - White Bento card matching ExtractionEditorCard beside it
 * - Ring-inset red/amber indicator cards; quote rendered cleanly as inline text without box wrapper
 * - Clicking intensifies the card's own indicator hue and highlights the quote in Pesan Asli
 */
export function RiskCitationListCard({
  offerId,
  riskFlags = [],
  selectedQuote = null,
  onSelectQuote,
}) {
  const pricingPath = `/creator/pricing?offerId=${encodeURIComponent(offerId)}`;

  return (
    <>
      {/* Mobile View */}
      <section
        aria-label="Tanda Bahaya dan Kutipan Pemicu"
        className="lg:hidden rounded-3xl bg-bg-surface p-4 sm:p-5 shadow-bento space-y-4"
      >
        <h2 className="text-[16px] font-bold tracking-[-0.015em] text-fg-primary">
          Poin Penting dalam Tawaran
        </h2>

        {riskFlags.length === 0 ? (
          <div className="rounded-2xl bg-emerald-100/70 ring-1 ring-inset ring-emerald-300/80 p-4">
            <p className="text-[14px] font-bold text-fg-primary">
              Tidak ada indikasi risiko tinggi terdeteksi
            </p>
            <p className="mt-1 text-[12.5px] text-fg-secondary">
              Alat bantu penilaian, tetap tinjau syarat kerja sama secara
              manual.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {riskFlags.map((flag) => {
              const style = getSeverityStyles(flag.severity, false);
              return (
                <article
                  key={flag.id}
                  className={`rounded-2xl p-4 space-y-2 ${style.card}`}
                >
                  <h3 className="text-[14.5px] font-bold text-fg-primary">
                    {flag.mobileTitle || flag.title}
                  </h3>
                  {flag.quote && (
                    <p
                      className={`text-[12.5px] font-medium leading-5 ${style.quoteText}`}
                    >
                      Pesan yang Perlu Diperhatikan: &quot;{flag.quote}&quot;
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <Link to={pricingPath} className="block pt-1">
          <Button variant="primary" fullWidth rightIcon={ArrowRight}>
            Lanjut Kalkulator Harga
          </Button>
        </Link>
      </section>

      {/* Desktop View */}
      <section
        aria-label="Tanda Bahaya dan Kutipan Pemicu Utuh"
        className="hidden lg:flex flex-1 flex-col justify-between rounded-3xl bg-bg-surface p-6 shadow-bento space-y-5"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary">
              Poin Penting dalam Tawaran
            </h2>
            {riskFlags.length > 0 && (
              <span className="text-[11.5px] font-medium text-fg-muted">
                Klik setiap poin untuk melihat detail pesannya.
              </span>
            )}
          </div>

          {riskFlags.length === 0 ? (
            <div className="rounded-2xl bg-emerald-100/70 ring-1 ring-inset ring-emerald-300/80 p-4">
              <p className="text-[14px] font-bold text-fg-primary">
                Belum ada indikasi risiko mencolok
              </p>
              <p className="mt-1 text-[12.5px] text-fg-secondary">
                Hasil ini adalah alat bantu peninjauan. Pastikan seluruh detail
                kerja sama tetap diverifikasi sebelum disetujui.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {riskFlags.map((flag) => {
                const isSelected = Boolean(
                  selectedQuote && flag.quote && selectedQuote === flag.quote,
                );
                const style = getSeverityStyles(flag.severity, isSelected);
                const { Icon } = style;

                return (
                  <button
                    key={flag.id}
                    type="button"
                    disabled={!flag.quote}
                    aria-pressed={flag.quote ? isSelected : undefined}
                    onClick={() =>
                      flag.quote &&
                      onSelectQuote?.(isSelected ? null : flag.quote)
                    }
                    className={`w-full text-left rounded-2xl p-4 space-y-2.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${style.card} ${
                      flag.quote ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${style.well}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-bold text-fg-primary leading-snug">
                          {flag.title}
                        </h3>
                        <p className="mt-1 text-[12.5px] text-fg-secondary leading-5">
                          {flag.reason}
                        </p>
                      </div>
                    </div>

                    {flag.quote && (
                      <p
                        className={`pt-2 border-t text-[12.5px] font-semibold leading-5 ${style.divider} ${style.quoteText}`}
                      >
                        Pesan yang Perlu Diperhatikan: &quot;{flag.quote}&quot;
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <Link to={pricingPath} className="block pt-2">
          <Button variant="primary" fullWidth rightIcon={ArrowRight}>
            Hitung Harga &amp; Susun Draf Balasan
          </Button>
        </Link>
      </section>
    </>
  );
}
