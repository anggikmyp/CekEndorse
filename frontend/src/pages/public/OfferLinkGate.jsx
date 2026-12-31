import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Ban, CircleX, Clock, ShieldCheck } from "lucide-react";
import { resolveOfferLink } from "@/features/offers/services/publicOfferApi";
import { PublicOfferPage } from "./PublicOfferPage";

const notFound = [
  { title: "Tautan Tidak Valid (404)", icon: CircleX, color: "bg-red-100 text-red-600", text: "Token tautan tidak ditemukan atau salah ketik. Sistem tidak membocorkan apakah akun kreator tertentu terdaftar." },
];

// Backend memberi kode yang sama untuk nonaktif dan kedaluwarsa
const unusable = [
  { title: "Tautan Dinonaktifkan", icon: Ban, color: "bg-amber-100 text-amber-700", text: "Tautan penerimaan tawaran ini sedang dinonaktifkan oleh Kreator atau Admin sehingga tidak dapat digunakan untuk mengirim tawaran." },
  { title: "Tautan Kedaluwarsa", icon: Clock, color: "bg-slate-100 text-slate-600", text: "Masa aktif tautan telah berakhir. Silakan minta tautan penerimaan tawaran terbaru langsung kepada kreator terkait." },
];

export function OfferLinkGate() {
  const { token } = useParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    resolveOfferLink(token)
      .then((link) => active && setResult({ token, link }))
      .catch((error) => active && setResult({ token, error }));
    return () => {
      active = false;
    };
  }, [token]);

  if (result?.token !== token) return <p className="p-8 text-slate-600">Memeriksa tautan...</p>;
  if (result.link) return <PublicOfferPage creatorName={result.link.creatorDisplayName} />;

  const { status, message } = result.error;
  const cards = status === 404 || status === 400 ? notFound : status === 409 ? unusable : null;

  return (
    <main className="min-h-screen p-4 lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-blue-600 p-2 text-white"><ShieldCheck size={20} /></span>
          <strong className="text-slate-900">CekEndorse · Status Tautan Publik</strong>
        </div>
        <Link to="/" className="text-sm font-semibold text-slate-900">Kembali ke Beranda</Link>
      </header>

      <h1 className="mt-16 text-2xl font-bold text-slate-900">
        {cards ? "Tautan Tawaran Tidak Dapat Digunakan" : "Tautan Belum Bisa Diperiksa"}
      </h1>
      {!cards && <p className="mt-2 text-slate-600">{message || "Terjadi kesalahan."} Coba muat ulang halaman.</p>}

      <div className="mt-6 grid items-start gap-6 md:grid-cols-3">
        {cards?.map(({ title, icon: Icon, color, text }) => (
          <section key={title} className="rounded-3xl bg-white p-6">
            <span className={`inline-block rounded-xl p-3 ${color}`}><Icon size={22} /></span>
            <h2 className="mt-4 font-bold text-slate-900">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">{text}</p>
          </section>
        ))}
      </div>
    </main>
  );
}