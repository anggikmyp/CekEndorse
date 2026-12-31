import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/context/AuthContext";
import { listBrandOffers } from "@/features/brand/brandApi";
import { BrandNav } from "@/features/brand/BrandNav";
import { statuses } from "@/features/brand/statuses";

const tabs = [
  ["Semua", null],
  ["Balasan Masuk", ["replied", "negotiating"]],
  ["Menunggu Kreator", ["submitted", "under_review"]],
  ["Selesai / Ditutup", ["completed", "rejected", "cancelled"]],
];

const actions = { replied: "Respons Sekarang", negotiating: "Respons Sekarang", completed: "Lihat Riwayat", rejected: "Arsip", cancelled: "Arsip" };

export function BrandOffersPage() {
  const { profile } = useAuth();
  const [offers, setOffers] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("Semua");

  useEffect(() => {
    listBrandOffers().then(setOffers).catch((err) => setError(err.message || "Gagal memuat tawaran."));
  }, []);

  const filter = (list) => (offers || []).filter((offer) => !list || list.includes(offer.status));
  const shown = filter(tabs.find(([label]) => label === tab)[1]);

  return (
    <div className="min-h-screen p-4 pb-28 lg:pb-8 lg:pl-32">
      <BrandNav />
      <header className="mb-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">Daftar Tawaran Milik {profile?.displayName || "Brand"}</h1>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Belum diverifikasi</span>
        </div>
        <p className="text-sm text-slate-500">Menampilkan seluruh tawaran yang dikirim oleh akun Brand Anda. Tidak menampilkan data privat kreator.</p>
      </header>

      <section className="rounded-3xl bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {tabs.map(([label, list]) => (
            <button key={label} type="button" aria-pressed={tab === label} onClick={() => setTab(label)} className={`rounded-full px-4 py-2 text-xs font-semibold ${tab === label ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>
              {label} ({filter(list).length})
            </button>
          ))}
          <span className="ml-auto text-xs text-slate-500">Zona waktu: WIB (UTC+7)</span>
        </div>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {!error && !offers && <p className="text-sm text-slate-500">Memuat...</p>}
        {offers && shown.length === 0 && <p className="text-sm text-slate-500">Belum ada tawaran di kategori ini.</p>}

        <ul className="space-y-3">
          {shown.map((offer) => {
            const [label, color, Icon] = statuses[offer.status] || [offer.status, "bg-slate-100"];
            const needsReply = ["replied", "negotiating"].includes(offer.status);
            return (
              <li key={offer.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-100 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900">{offer.brandName} ({offer.id})</p>
                  <p className="text-xs text-slate-500">
                    {offer.budgetAmount != null && `Anggaran Rp ${offer.budgetAmount.toLocaleString("id-ID")} · `}
                    Dikirim {new Date(offer.createdAt).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium" })} WIB
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
                  {Icon && <Icon size={14} aria-hidden="true" />}
                  {label}
                </span>
                <Link to={`/brand/offers/${offer.id}`} className={`rounded-full px-5 py-2 text-xs font-semibold ${needsReply ? "bg-blue-600 text-white" : "bg-white text-slate-900"}`}>
                  {actions[offer.status] || "Lihat Detail"}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}