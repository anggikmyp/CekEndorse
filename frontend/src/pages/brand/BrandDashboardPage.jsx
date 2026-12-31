import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { listBrandOffers } from "@/features/brand/brandApi";
import { BrandNav } from "@/features/brand/BrandNav";
import { statuses } from "@/features/brand/statuses";

export function BrandDashboardPage() {
  const { profile } = useAuth();
  const [offers, setOffers] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    listBrandOffers().then(setOffers).catch((err) => setError(err.message || "Gagal memuat tawaran."));
  }, []);

  const name = profile?.displayName || "Brand";
  const all = offers || [];
  const count = (...list) => all.filter((offer) => list.includes(offer.status)).length;
  const shown = all
    .filter((offer) => `${offer.brandName} ${offer.id}`.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 3);
  const stats = [
    [`${all.length} Tawaran`, "Total dikirim via tautan aktif", "text-slate-900"],
    [`${count("replied", "negotiating")} Balasan`, "Balasan disetujui kreator (Nego)", "text-amber-700"],
    [`${count("accepted", "deal_active", "completed")} Deal`, "Kesepakatan berjalan / selesai", "text-emerald-600"],
  ];

  return (
    <div className="min-h-screen p-4 pb-24 lg:pb-8 lg:pl-32">
      <BrandNav />

      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">Halo, {name}!</h1>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Belum diverifikasi</span>
          </div>
          <p className="text-sm text-slate-500">Portal Brand terbatas: pantau tawaran yang Anda kirim dan respons balasan resmi yang telah disetujui kreator.</p>
        </div>
        <label className="flex w-full items-center gap-2 rounded-full bg-white px-4 py-3 md:w-64">
          <Search size={18} className="text-slate-500" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Cari tawaran" className="w-full bg-transparent text-sm outline-none" />
        </label>
      </header>

      <div className="grid gap-5 xl:grid-cols-[1fr_450px]">
        <section className="rounded-3xl bg-white p-6">
          <h2 className="text-2xl font-bold text-blue-600">Ringkasan Tawaran Milik {name}</h2>
          <p className="text-sm text-slate-500">Hanya menampilkan tawaran yang Anda kirim via tautan aktif kreator.</p>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {stats.map(([value, label, color]) => (
              <div key={label} className="rounded-2xl bg-slate-50 p-4">
                <p className={`text-2xl font-bold ${color}`}>{offers ? value : "..."}</p>
                <p className="text-xs text-slate-600">{label}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-3xl bg-gradient-to-b from-blue-600 to-blue-400 p-6 text-sm leading-6 text-white">
          <h2 className="mb-3 text-base font-bold">Status Akun & Batas Portal Brand</h2>
          <ul className="list-disc pl-4">
            <li>Untuk mengirim tawaran baru, buka tautan penerimaan tawaran langsung dari kreator (tidak ada direktori pencarian kreator).</li>
            <li>Anda hanya melihat status tawaran sendiri dan balasan kreator yang telah disetujui.</li>
          </ul>
        </section>
      </div>

      <section className="mt-5 rounded-3xl bg-white p-6">
        <div className="mb-3 flex flex-wrap justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Tawaran Terbaru Milik Brand Anda</h2>
          <Link to="/brand/offers" className="text-sm font-semibold text-blue-600">Lihat Semua Tawaran →</Link>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {!error && !offers && <p className="text-sm text-slate-500">Memuat...</p>}
        {offers && shown.length === 0 && <p className="text-sm text-slate-500">Belum ada tawaran.</p>}
        <ul className="space-y-3">
          {shown.map((offer) => {
            const [label, color, Icon] = statuses[offer.status] || [offer.status, "bg-slate-100"];
            return (
              <li key={offer.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-100 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900">{offer.brandName} ({offer.id})</p>
                  <p className="text-xs text-slate-500">
                    Dikirim {new Date(offer.createdAt).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium" })} (WIB)
                    {offer.budgetAmount != null && ` · Rp ${offer.budgetAmount.toLocaleString("id-ID")}`}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
                  {Icon && <Icon size={14} aria-hidden="true" />}
                  {label}
                </span>
                <Link to={`/brand/offers/${offer.id}`} className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-slate-900">Lihat Detail</Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}