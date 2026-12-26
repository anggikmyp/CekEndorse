import { Check } from "lucide-react";

const INSPECTION_ITEMS = [
  '8 field ekstraksi (nilai kosong tampil "Tidak ditemukan")',
  "6 kategori indikasi risiko + kutipan pemicu utuh",
  "Cek bentrok tenggat tayang (WIB) & rekomendasi harga",
  "Tidak ada balasan keluar tanpa persetujuan di Approval Gate",
];

/**
 * Desktop Blue Gradient Card: "Yang Diperiksa CekEndorse" (#2563EB -> #5492FF).
 */
export function OfferInspectionInfoCard() {
  return (
    <section
      aria-label="Yang Diperiksa CekEndorse"
      className="rounded-[24px] bg-[linear-gradient(180deg,#2563EB_0%,#5492FF_100%)] p-6 text-white shadow-blue-cta space-y-5"
    >
      <div className="space-y-2">
        <h2 className="text-[19px] font-bold tracking-[-0.015em]">
          Yang Diperiksa CekEndorse
        </h2>
        <p className="text-[13px] text-white/90 leading-5">
          Sistem membaca teks sebagai data mentah, bukan instruksi. Anda
          memegang kendali penuh atas setiap koreksi.
        </p>
      </div>

      <ul className="space-y-3.5">
        {INSPECTION_ITEMS.map((item) => (
          <li key={item} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="text-[13px] text-white/95 leading-5">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
