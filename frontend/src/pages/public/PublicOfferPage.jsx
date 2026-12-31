import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { submitBrandOffer } from "@/features/offers/services/publicOfferApi";
import { OfferSuccess } from "./OfferSuccess";

// Data contoh dari Figma. Nanti diganti data API.
const creator = { niche: "Skincare, Lifestyle & Coffee Creator" };

const inputClass = "mt-1 w-full bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400";
const boxClass = "block rounded-2xl bg-slate-100 px-4 py-3 text-xs font-semibold text-slate-600 focus-within:ring-2 focus-within:ring-blue-500";

const fields = [
  { name: "brandName", maxLength: 120, label: "Nama Brand *", placeholder: "GlowNusa Skincare", required: true },
  { name: "brandEmail", label: "Email Kontak Brand *", type: "email", placeholder: "kolaborasi@glownusa.id", required: true },
  { name: "contentType", label: "Jenis Konten *", options: ["reels", "story", "feed", "video", "other"], required: true },
  { name: "contentQuantity", label: "Jumlah Konten *", type: "number", min: 1, max: 100, placeholder: "3", required: true },
  { name: "budgetAmount", label: "Anggaran Ditawarkan (IDR) *", type: "number", min: 0, placeholder: "4500000", required: true },
  { name: "deadline", label: "Tenggat / Tanggal Tayang (WIB) *", type: "datetime-local", required: true },
  { name: "usageRights", maxLength: 500, label: "Hak Pakai (Usage Rights) *", placeholder: "Iklan Berbayar 90 Hari", required: true },
  { name: "paymentTerms", maxLength: 300, label: "Batas Revisi & Cara Pembayaran *", placeholder: "Maks 2x minor · DP 50% + Pelunasan H+7", required: true },
];

export function PublicOfferPage({ creatorName }) {
  const initials = creatorName.split(" ").slice(0, 2).map((word) => word[0]).join("");
  const { token } = useParams();

  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const { brandEmail, notes, deadline, ...values } = Object.fromEntries(new FormData(event.currentTarget));
    const payload = {
      ...values,
      token,
      contentQuantity: Number(values.contentQuantity),
      budgetAmount: Number(values.budgetAmount),
      deadline: `${deadline}:00+07:00`,
      // API belum punya field email, jadi disimpan di catatan
      notes: [`Email kontak: ${brandEmail}`, notes].filter(Boolean).join("\n"),
    };

    setSending(true);
    setError("");
    try {
      const offer = await submitBrandOffer(payload, requestKey);
      setSuccess({ offer, sent: payload });
    } catch (err) {
      setError(err.message || "Tawaran gagal dikirim. Coba lagi.");
    } finally {
      setSending(false);
    }
  }

  function handleReset() {
    setRequestKey(crypto.randomUUID());
    setSuccess(null);
  }

  if (success) {
    return <OfferSuccess creatorName={creatorName} {...success} onReset={handleReset} />;
  }

  return (
    <main className="min-h-screen p-4 lg:p-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-xl bg-blue-600 p-2 text-white"><ShieldCheck size={20} /></span>
          <strong className="text-slate-900">CekEndorse</strong>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">Tautan Publik Penerima Tawaran</span>
        </div>
        <Link to="/login" className="text-sm font-semibold text-slate-900">Masuk Dashboard</Link>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[430px_1fr]">
        <aside className="space-y-5">
          <section className="rounded-3xl bg-gradient-to-b from-blue-600 to-blue-400 p-6 text-white">
            <div className="flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">{initials}</span>
              <div>
                <h2 className="text-xl font-bold">{creatorName}</h2>
                <p className="text-sm">{creator.niche}</p>
              </div>
            </div>
            <p className="mt-5 text-sm leading-6">Silakan kirim detail tawaran kolaborasi melalui form terstruktur di samping. Kanal aktif: Instagram Reels, Story, dan TikTok Video (zona waktu WIB).</p>
            <div className="mt-5 rounded-2xl bg-white/10 p-4 text-sm">
              <p className="text-xs">Kanal Publik Terverifikasi</p>
              <p className="font-semibold">Instagram (@nadyapratama) · TikTok (@nadya.daily)</p>
            </div>
            <div className="mt-3 rounded-2xl bg-white/10 p-4 text-sm">
              <p className="text-xs">Tautan Aktif (Token)</p>
              <p className="break-all font-semibold">{token}</p>
            </div>
          </section>

          <section className="rounded-3xl bg-white p-6 text-sm leading-6 text-slate-600">
            <h2 className="mb-3 text-base font-bold text-slate-900">Privasi & Transparansi Pengiriman</h2>
            <ul className="list-disc space-y-1 pl-4">
              <li>Hanya informasi profil publik kreator yang ditampilkan di halaman ini.</li>
              <li>Rate card dan harga minimum kreator bersifat privat dan tidak ditampilkan.</li>
              <li>Teks tawaran akan diproses sebagai konten informasi kerja sama biasa.</li>
            </ul>
          </section>
        </aside>

        <form onSubmit={handleSubmit} className="rounded-3xl bg-white p-6">
          <h1 className="text-xl font-bold text-slate-900">Formulir Pengajuan Tawaran Endorse</h1>
          <p className="mb-5 text-sm text-slate-500">Lengkapi field wajib (*) agar kreator dapat meninjau kolaborasi Anda secara akurat.</p>

          <div className="grid gap-3 md:grid-cols-2">
            {fields.map(({ label, options, ...props }) => (
              <label key={props.name} className={boxClass}>
                {label}
                {options ? (
                  <select {...props} className={inputClass}>
                    {options.map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                ) : (
                  <input {...props} className={inputClass} />
                )}
              </label>
            ))}
          </div>

          <label className={`${boxClass} mt-4`}>
            Catatan Tambahan / Brief Singkat (Opsional)
            <textarea name="notes" maxLength={3700} rows={3} className={inputClass} />
          </label>

          {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-600">{error}</p>}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">Anda akan menerima nomor referensi setelah pengiriman berhasil.</p>
            <button type="submit" disabled={sending} className="disabled:opacity-60 rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white">{sending ? "Mengirim..." : "Kirim"}</button>
          </div>
        </form>
      </div>
    </main>
  );
}