import { Check } from "lucide-react";

const INSPECTION_ITEMS = [
  {
    label: "Detail tawaran",
    text: "Merangkum 8 informasi penting dari pesan brand.",
  },
  {
    label: "Potensi risiko",
    text: "Memeriksa 6 aspek kerja sama yang perlu diwaspadai beserta bukti dari pesan.",
  },
  {
    label: "Jadwal & tarif",
    text: "Membantu memeriksa bentrok jadwal tayang dan memberikan gambaran harga yang sesuai.",
  },
  {
    label: "Persetujuan balasan",
    text: "Setiap balasan harus mendapat persetujuan Anda sebelum dikirim.",
  },
];

/**
 * Desktop Blue Gradient Card: "Apa Saja yang Diperiksa CekEndorse?" (#2563EB -> #5492FF).
 */
export function OfferInspectionInfoCard() {
  return (
    <section
      aria-label="Apa Saja yang Diperiksa CekEndorse?"
      className="flex flex-col justify-between rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 xl:p-7 text-white shadow-bento"
    >
      <div>
        <div className="space-y-2">
          <h2 className="text-[18px] xl:text-[19px] font-bold tracking-[-0.015em] leading-snug">
            Apa Saja yang Diperiksa CekEndorse?
          </h2>
          <p className="text-[13px] text-white/88 leading-relaxed">
            CekEndorse membantu Anda memahami tawaran kerja sama dari brand
            dengan memeriksa beberapa hal penting sebelum mengambil keputusan.
          </p>
        </div>

        <ul className="mt-5 divide-y divide-white/15 border-t border-white/15">
          {INSPECTION_ITEMS.map((item) => (
            <li
              key={item.label}
              className="flex items-start gap-3 py-3.5 last:pb-0"
            >
              <Check
                className="mt-0.5 h-4 w-4 shrink-0 text-white"
                strokeWidth={2.5}
                aria-hidden="true"
              />
              <div className="min-w-0 text-[13px] leading-relaxed">
                <p className="font-semibold text-white">{item.label}</p>
                <p className="mt-0.5 text-white/88">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-5 border-t border-white/15 pt-4 text-[12px] leading-relaxed text-white/85">
        Tip: Semakin lengkap pesan yang ditempel, semakin tepat ringkasan dan
        gambaran harga yang diberikan.
      </p>
    </section>
  );
}
