import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

function getSeverityStyles(severity) {
  if (severity === "high") {
    return {
      Icon: AlertTriangle,
      card: "bg-red-100/70 shadow-bento",
      well: "bg-red-200/80 text-status-destructive",
      quoteBox: "bg-white/95 text-status-destructive shadow-sm",
    };
  }
  if (severity === "medium") {
    return {
      Icon: AlertTriangle,
      card: "bg-amber-100/75 shadow-bento",
      well: "bg-amber-200/80 text-status-warning",
      quoteBox: "bg-white/95 text-status-warning shadow-sm",
    };
  }
  return {
    Icon: CheckCircle2,
    card: "bg-emerald-100/70 shadow-bento",
    well: "bg-emerald-200/80 text-status-success",
    quoteBox: "bg-white/95 text-status-success shadow-sm",
  };
}

/**
 * Risk Flags & Verbatim Trigger Quotes Card (F3.3):
 * - Desktop: White Bento Card containing Left-Wash Risk Citation Cards + CTA "Hitung Harga & Susun Draf Balasan ->".
 * - Mobile: Standalone Left-Wash Risk Citation Cards + CTA "Lanjut Kalkulator Harga ->".
 */
export function RiskCitationListCard({ offerId, riskFlags = [] }) {
  const pricingPath = `/creator/pricing?offerId=${encodeURIComponent(offerId)}`;

  return (
    <>
      {/* Mobile View */}
      <div className="lg:hidden space-y-4">
        {riskFlags.length === 0 ? (
          <div className="rounded-[24px] bg-gradient-to-r from-emerald-100/70 via-white to-white p-4 shadow-bento">
            <p className="text-[14.5px] font-bold text-fg-primary">
              Tidak ada indikasi risiko tinggi terdeteksi
            </p>
            <p className="mt-1 text-[12.5px] text-fg-secondary">
              Alat bantu penilaian, tetap tinjau syarat kerja sama secara manual.
            </p>
          </div>
        ) : (
          riskFlags.map((flag) => {
            const style = getSeverityStyles(flag.severity);
            return (
              <section
                key={flag.id}
                className={`rounded-[24px] p-4 space-y-2 ${style.card}`}
              >
                <h3 className="text-[15px] font-bold text-fg-primary">
                  {flag.mobileTitle || flag.title}
                </h3>
                {flag.quote && (
                  <p className="text-[13px] font-medium text-status-destructive leading-5">
                    Kutipan: &quot;{flag.quote}&quot;
                  </p>
                )}
                <p className="text-[12px] text-fg-muted">
                  Alat bantu penilaian, bukan vonis penipu.
                </p>
              </section>
            );
          })
        )}

        <Link to={pricingPath} className="block pt-1">
          <Button variant="primary" fullWidth rightIcon={ArrowRight}>
            Lanjut Kalkulator Harga
          </Button>
        </Link>
      </div>

      {/* Desktop View */}
      <section
        aria-label="Tanda Bahaya dan Kutipan Pemicu Utuh"
        className="hidden lg:flex flex-1 flex-col justify-between rounded-[24px] bg-bg-surface p-6 shadow-bento space-y-5"
      >
        <div className="space-y-4">
          <h2 className="text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
            Tanda Bahaya &amp; Kutipan Pemicu Utuh
          </h2>

          {riskFlags.length === 0 ? (
            <div className="rounded-2xl bg-linear-to-r from-emerald-100/70 via-emerald-50/50 to-white p-4 shadow-bento">
              <p className="text-[14px] font-bold text-fg-primary">
                Belum ada indikasi risiko mencolok
              </p>
              <p className="mt-1 text-[12.5px] text-fg-secondary">
                Hasil ini adalah alat bantu peninjauan. Pastikan seluruh detail
                kerja sama tetap diverifikasi sebelum disetujui.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {riskFlags.map((flag) => {
                const style = getSeverityStyles(flag.severity);
                const { Icon } = style;

                return (
                  <article
                    key={flag.id}
                    className={`rounded-2xl p-4 space-y-3 ${style.card}`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.well}`}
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
                      <div
                        className={`rounded-xl px-3.5 py-2.5 text-[12.5px] font-medium leading-5 ${style.quoteBox}`}
                      >
                        Kutipan pemicu: &quot;{flag.quote}&quot;
                      </div>
                    )}
                  </article>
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
