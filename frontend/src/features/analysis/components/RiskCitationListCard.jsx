import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

function getSeverityStyles(severity, isSelected = false) {
  if (severity === "high") {
    return {
      Icon: AlertTriangle,
      levelLabel: "Tinggi",
      card: isSelected
        ? "bg-red-200/85 ring-2 ring-inset ring-red-500"
        : "bg-red-100/70 ring-1 ring-inset ring-red-300/80 hover:bg-red-100",
      accentText: isSelected ? "text-red-900" : "text-status-destructive",
      divider: isSelected ? "border-red-400/50" : "border-red-300/50",
    };
  }

  if (severity === "medium") {
    return {
      Icon: AlertTriangle,
      levelLabel: "Sedang",
      card: isSelected
        ? "bg-amber-200/85 ring-2 ring-inset ring-amber-500"
        : "bg-amber-100/75 ring-1 ring-inset ring-amber-300/80 hover:bg-amber-100",
      accentText: isSelected ? "text-amber-900" : "text-status-warning",
      divider: isSelected ? "border-amber-400/50" : "border-amber-300/50",
    };
  }

  return {
    Icon: CheckCircle2,
    levelLabel: "Aman",
    card: isSelected
      ? "bg-emerald-200/85 ring-2 ring-inset ring-emerald-500"
      : "bg-emerald-100/70 ring-1 ring-inset ring-emerald-300/80 hover:bg-emerald-100",
    accentText: isSelected ? "text-emerald-900" : "text-status-success",
    divider: isSelected ? "border-emerald-400/50" : "border-emerald-300/50",
  };
}

function stripSeverityPrefix(title) {
  if (!title) return "";
  return String(title)
    .replace(/^Indikasi\s+(?:Tinggi|Sedang|Rendah)\s*·\s*/i, "")
    .replace(/^Perlu\s+(?:Diwaspadai|Diklarifikasi)\s*·\s*/i, "")
    .replace(/^Catatan\s*·\s*/i, "")
    .trim();
}

/**
 * Risk Flags & Verbatim Trigger Quotes Card (F3.3):
 * - Clean editorial white Bento card aligned with ExtractionEditorCard
 * - Ring-inset red/amber indicator cards intensifying on click
 * - Concise title + right-aligned severity cue + inline verbatim quote without inner box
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
        aria-label="Poin Penting dalam Tawaran"
        className="lg:hidden rounded-3xl bg-bg-surface p-4 sm:p-5 shadow-bento space-y-4"
      >
        <h2 className="text-[16px] font-bold tracking-[-0.015em] text-fg-primary">
          Poin Penting dalam Tawaran
        </h2>

        {riskFlags.length === 0 ? (
          <div className="rounded-2xl bg-emerald-100/70 ring-1 ring-inset ring-emerald-300/80 p-4">
            <p className="text-[14px] font-bold text-fg-primary">
              Tidak ada tanda bahaya menonjol
            </p>
            <p className="mt-1 text-[12.5px] text-fg-secondary">
              Tetap tinjau syarat kerja sama secara manual sebelum membalas.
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
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[14px] font-bold text-fg-primary leading-snug">
                      {stripSeverityPrefix(flag.mobileTitle || flag.title)}
                    </h3>
                    <span
                      className={`shrink-0 text-[11.5px] font-bold ${style.accentText}`}
                    >
                      {style.levelLabel}
                    </span>
                  </div>
                  {flag.quote && (
                    <p
                      className={`pt-2 border-t text-[12.5px] font-medium leading-relaxed ${style.divider} ${style.accentText}`}
                    >
                      &ldquo;{flag.quote}&rdquo;
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <Link to={pricingPath} className="block pt-1">
          <Button variant="primary" fullWidth rightIcon={ArrowRight}>
            Hitung Harga &amp; Buat Balasan
          </Button>
        </Link>
      </section>

      {/* Desktop View */}
      <section
        aria-label="Poin Penting dalam Tawaran"
        className="hidden lg:flex flex-1 flex-col justify-between rounded-3xl bg-bg-surface p-6 shadow-bento gap-5"
      >
        <div className="space-y-4">
          <div className="border-b border-border-default/60 pb-3.5">
            <h2 className="text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
              Poin Penting dalam Tawaran
            </h2>
            <p className="mt-0.5 text-[12.5px] text-fg-muted">
              {riskFlags.length > 0
                ? "Klik salah satu poin untuk menyorot bagian pesannya di sebelah kiri."
                : "Tetap pastikan seluruh rincian kerja sama sesuai sebelum membalas."}
            </p>
          </div>

          {riskFlags.length === 0 ? (
            <div className="rounded-2xl bg-emerald-100/70 ring-1 ring-inset ring-emerald-300/80 p-4">
              <p className="text-[14px] font-bold text-fg-primary">
                Tidak ada tanda bahaya menonjol
              </p>
              <p className="mt-1 text-[12.5px] text-fg-secondary leading-relaxed">
                Tetap periksa kembali harga, jadwal tayang, dan syarat kerja
                sama sebelum menyetujui.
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
                const cleanTitle = stripSeverityPrefix(flag.title);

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
                    {/* Header Row: Icon + Crisp Title | Right-Aligned Level Label */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2 min-w-0">
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${style.accentText}`}
                          aria-hidden="true"
                        />
                        <h3 className="text-[14px] font-bold text-fg-primary leading-snug">
                          {cleanTitle}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 text-[11.5px] font-bold ${style.accentText}`}
                      >
                        {isSelected ? "Tersorot" : style.levelLabel}
                      </span>
                    </div>

                    {/* Concise Explanation */}
                    <p className="pl-6 text-[12.5px] text-fg-secondary leading-relaxed">
                      {flag.reason}
                    </p>

                    {/* Clean Inline Quote (No Inner Box) */}
                    {flag.quote && (
                      <p
                        className={`ml-6 pt-2.5 border-t text-[12.5px] font-semibold leading-relaxed ${style.divider} ${style.accentText}`}
                      >
                        &ldquo;{flag.quote}&rdquo;
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-border-default/60 pt-4">
          <Link to={pricingPath} className="block">
            <Button variant="primary" fullWidth rightIcon={ArrowRight}>
              Hitung Harga &amp; Buat Balasan
            </Button>
          </Link>
        </div>
      </section>
    </>
  );
}
