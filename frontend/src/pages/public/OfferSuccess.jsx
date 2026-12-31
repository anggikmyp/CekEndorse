import { Link } from "react-router-dom";
import { CircleCheck, ShieldCheck } from "lucide-react";

const wib = (value) =>
  `${new Date(value).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })} WIB`;

export function OfferSuccess({ creatorName, offer, sent, onReset }) {
  const items = [
    ["Brand Pengirim", sent.brandName],
    ["Deliverable & Anggaran", `${sent.contentQuantity} ${sent.contentType} · Rp ${sent.budgetAmount.toLocaleString("id-ID")}`],
    ["Tenggat Tayang (WIB)", wib(sent.deadline)],
  ];

  return (
    <main className="flex min-h-screen flex-col p-4 lg:p-8">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-blue-600 p-2 text-white"><ShieldCheck size={20} /></span>
          <strong className="text-slate-900">CekEndorse</strong>
        </div>
        <Link to="/brand/dashboard" className="text-sm font-semibold text-slate-900">Masuk Portal Brand</Link>
      </header>

      <section className="m-auto w-full max-w-3xl rounded-3xl border border-emerald-200 bg-white p-6 md:p-9">
        <div className="flex items-center gap-4">
          <span className="rounded-2xl bg-emerald-100 p-3 text-emerald-600"><CircleCheck size={30} /></span>
          <div>
            <h1 className="text-xl font-bold text-slate-900 md:text-2xl">Tawaran Berhasil Dikirim ke {creatorName}</h1>
            <p className="break-all font-mono text-xs font-semibold text-emerald-600">Referensi: {offer.id} · Diterima {wib(offer.createdAt)}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 md:grid-cols-3">
          {items.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="font-semibold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-8 text-sm leading-6 text-slate-600">Kreator akan meninjau detail tawaran Anda terlebih dahulu. Masuk ke Portal Brand untuk memantau status dan menerima balasan resmi yang telah disetujui kreator.</p>

        <div className="mt-5 flex flex-wrap items-center gap-6">
          <Link to="/brand/dashboard" className="rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white">Pantau Status di Portal Brand →</Link>
          <button type="button" onClick={onReset} className="text-sm font-semibold text-slate-900">Kirim Tawaran Lainnya</button>
        </div>
      </section>
    </main>
  );
}