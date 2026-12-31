import { Link } from "react-router-dom";
import { Calculator, CalendarDays, Check, Lock, ShieldCheck, X } from "lucide-react";

const primary = "inline-block rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white";
const secondary = "inline-block rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-sm";
const h2 = "text-center text-3xl font-bold text-slate-900";
const sub = "mx-auto mt-3 max-w-xl text-center text-sm leading-6 text-slate-500";
const card = "rounded-3xl bg-white p-6 shadow-sm";

const nav = [["Alur Kerja", "alur"], ["Kalkulator Harga", "kalkulator"], ["Perbandingan", "perbandingan"], ["Privasi & Data Anda", "privasi"]];
const features = [
  'Ekstraksi 8 field tawaran otomatis (nilai kosong ditandai "Tidak ditemukan")',
  "Deteksi 6 indikasi tanda bahaya lengkap dengan kutipan pemicu utuh + disclaimer",
  "Perlindungan URL non-auto-open & Manual Approval Gate sebelum pesan terkirim",
  "Isolasi privasi peran penuh: rate card & log tidak terlihat Brand, Admin metadata-only",
];

export function LandingPage() {
  return (
    <div className="bg-white">
      <div className="bg-gradient-to-b from-blue-50 to-blue-100">
        <p className="bg-blue-100 px-4 py-2 text-center text-xs font-semibold text-blue-800">Perlindungan Endorse Aman: URL dalam pesan tidak dibuka otomatis & setiap balasan wajib melewati Approval Gate.</p>
        <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-4">
          <span className="flex items-center gap-2 font-bold text-slate-900"><img src="/icons/Logo_Mark.png" alt="" width={40} height={40} />CekEndorse</span>
          <nav className="hidden gap-6 text-sm font-semibold text-blue-700 lg:flex">
            {nav.map(([label, id]) => <a key={id} href={`#${id}`}>{label}</a>)}
          </nav>
          <div className="flex gap-2"><Link to="/login" className={secondary}>Masuk</Link><Link to="/register" className={primary}>Daftar Gratis →</Link></div>
        </header>

        <section id="alur" className="mx-auto max-w-6xl px-4 py-12 text-center">
          <h1 className="mx-auto max-w-2xl text-4xl font-bold leading-tight text-slate-900 md:text-5xl">Tinjau Tawaran Endorse dengan Aman & Terkendali</h1>
          <p className={sub}>Tempel pesan DM atau email tawaran hingga 4.000 karakter. Ekstrak 8 field otomatis, deteksi tanda bahaya dengan kutipan asli, hitung harga, dan tahan setiap balasan di Approval Gate.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/register" className={primary}>Daftar sebagai Creator →</Link><Link to="/login" className={secondary}>Masuk Portal Brand</Link></div>
          <div className="mt-12 grid items-start gap-5 text-left md:grid-cols-2">
            <div className={card}>
              <div className="flex justify-between gap-2 text-sm font-bold">Ekstraksi & Indikasi Risiko<span className="rounded-full bg-red-50 px-2 text-xs text-red-700">2 Risiko Tinggi</span></div>
              <p className="mt-2 text-xs text-slate-500">Kutipan pemicu utuh: "hak pakai penuh selamanya untuk iklan berbayar tanpa biaya tambahan" · Field null: "Tidak ditemukan".</p>
              <div className="mt-4 flex h-20 items-end gap-2" aria-hidden="true">
                {["h-10 bg-blue-100", "h-14 bg-blue-300", "h-12 bg-blue-400", "h-16 bg-blue-400", "h-14 bg-blue-600", "h-20 bg-blue-500"].map((bar) => <span key={bar} className={`w-6 rounded-md ${bar}`} />)}
              </div>
            </div>
            <div className="rounded-3xl bg-gradient-to-b from-blue-600 to-blue-400 p-6 text-white md:mt-8">
              <div className="flex justify-between gap-2 text-sm font-bold">Jadwal Tayang & Approval Gate<span className="rounded-full bg-white/20 px-2 text-xs">WIB · Manual Gate</span></div>
              <p className="mt-2 text-xs">Bentrok 26 Des terdeteksi otomatis. Draf balasan Rp 8.100.000 tertahan aman di Approval Gate sampai Anda klik Setujui.</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
                {[22, 24, 26, 29].map((day) => <span key={day} className="grid size-8 place-items-center rounded-full bg-white/20">{day}</span>)}
                <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">3 Gate Tertahan</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section id="kalkulator" className="mx-auto max-w-4xl px-4 py-16">
        <h2 className={h2}>Hitung Rekomendasi Harga Endorse Sebelum Anda <span className="text-blue-600">Membalas Brand</span></h2>
        <p className={sub}>Lihat rincian komponen produksi, hak pakai iklan berbayar, dan eksklusivitas secara transparan. Tetap dapat dipakai meskipun Anda belum mengisi rate card pribadi.</p>
        <div className="mt-8 grid gap-4 rounded-3xl bg-blue-50 p-4 md:grid-cols-2">
          <div className={card}>
            <p className="text-sm font-bold">Simulasi Kalkulator CekEndorse</p>
            <p className="mt-3 rounded-xl bg-slate-100 p-3 text-sm"><span className="block text-xs text-slate-500">Jumlah & Jenis Konten</span>3 TikTok Video Review</p>
            <p className="mt-3 rounded-xl bg-slate-100 p-3 text-sm text-blue-700"><span className="block text-xs text-slate-500">Hak Pakai Iklan Berbayar & Eksklusivitas</span>Lisensi Iklan 90 Hari + Eksklusivitas 30 Hari</p>
          </div>
          <div className={`${card} text-center`}>
            <p className="text-xs font-bold text-blue-700">ESTIMASI REKOMENDASI HARGA</p>
            <p className="mt-2 font-bold">Rekomendasi Harga Wajar Anda</p>
            <p className="text-xs text-slate-500">Termasuk rincian komponen & catatan asumsi transparan (PRD 9.3).</p>
            <p className="mt-4 rounded-2xl bg-blue-600 p-4 text-2xl font-bold text-white">Rp 6.500.000 - Rp 8.100.000</p>
          </div>
          <div className={`${card} flex flex-wrap items-center justify-between gap-3 md:col-span-2`}>
            <div>
              <p className="text-sm font-bold">Mulai dengan CekEndorse, Tinjau Setiap Tawaran dengan Tenang</p>
              <p className="text-xs text-slate-500">Rate card dan harga minimum Anda terisolasi penuh dan tidak pernah terlihat oleh Brand atau Admin.</p>
            </div>
            <Link to="/register" className={primary}>Coba Kalkulator Gratis →</Link>
          </div>
        </div>
      </section>

      <section id="perbandingan" className="bg-slate-100 px-4 py-16">
        <h2 className={h2}>Kenapa Kreator Memilih CekEndorse Dibanding Chat Manual</h2>
        <p className={sub}>Standar keamanan, transparansi, dan isolasi peran yang dibangun langsung di setiap alur kerja.</p>
        <div className={`${card} mx-auto mt-8 max-w-4xl overflow-x-auto`}>
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead><tr><th className="p-3">Fitur & Standar Keamanan</th><th className="p-3 text-center text-slate-500">Manual / Chat Biasa</th><th className="rounded-t-xl bg-blue-600 p-3 text-center text-white">CekEndorse</th></tr></thead>
            <tbody>
              {features.map((feature) => (
                <tr key={feature} className="border-t border-slate-100">
                  <td className="p-3">{feature}</td>
                  <td className="p-3"><X size={18} className="mx-auto text-red-500" aria-label="Tidak" /></td>
                  <td className="bg-blue-600 p-3 text-white"><Check size={18} className="mx-auto" aria-label="Ya" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto max-w-4xl space-y-4 px-4 py-16">
        <h2 className={h2}>Ruang Kerja Terpisah untuk Creator & Brand</h2>
        <p className={sub}>Setiap peran hanya mengakses data dan tindakan yang memang menjadi haknya.</p>
        {[
          ["Workspace Creator (Ekstraksi, Risiko & Gate)", "Tempel tawaran hingga 4.000 karakter, tinjau indikasi tanda bahaya beserta kutipan asli, cek bentrok jadwal WIB, dan kendalikan seluruh balasan keluar lewat Approval Gate.", "Daftar sebagai Creator →", "Approval Gate · 0 Aksi Tanpa Izin", "Edit payload otomatis membatalkan persetujuan lama.", "bg-blue-600 text-white"],
          ["Portal Brand & Tautan Publik Terisolasi", "Kirim tawaran terstruktur melalui tautan aktif kreator, pantau status milik Brand sendiri, dan respons balasan yang telah disetujui kreator (Setuju, Nego, atau Tolak).", "Daftar sebagai Brand →", "Portal Brand (Belum diverifikasi)", "0 pencarian kreator · 0 rate card · 0 agent logs · 0 draf internal kreator.", "bg-slate-100 text-slate-900"],
        ].map(([title, text, cta, boxTitle, boxText, boxColor]) => (
          <div key={title} className="grid items-center gap-5 rounded-3xl border border-slate-100 p-6 shadow-sm md:grid-cols-[1fr_320px]">
            <div>
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="my-3 text-sm leading-6 text-slate-600">{text}</p>
              <Link to="/register" className={primary}>{cta}</Link>
            </div>
            <div className={`rounded-2xl p-4 text-xs leading-6 ${boxColor}`}><p className="font-bold">{boxTitle}</p><p>{boxText}</p></div>
          </div>
        ))}
      </section>

      <footer id="privasi" className="bg-blue-700 px-4 py-10 text-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-6 rounded-3xl bg-blue-50 p-8 text-slate-900">
          <div className="max-w-md">
            <h2 className="text-2xl font-bold">Hemat Waktu, Lindungi Hak Anda, dan Kelola Endorse Lebih Tenang.</h2>
            <p className="my-3 text-sm text-slate-600">Kendali penuh atas data Anda, transparansi penyedia infrastruktur nyata, serta fitur hapus tawaran atau hapus akun kapan saja.</p>
            <div className="flex flex-wrap gap-3"><Link to="/register" className={primary}>Daftar Creator Gratis →</Link><Link to="/register" className={secondary}>Daftar Brand</Link></div>
          </div>
          <div className="flex gap-3" aria-hidden="true">
            {[ShieldCheck, Calculator, CalendarDays, Lock].map((Icon, index) => <span key={index} className="rounded-full bg-white p-3 text-blue-600"><Icon size={20} /></span>)}
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-6xl flex-wrap justify-between gap-4 border-t border-white/20 pt-4 text-xs">
          <p>© 2026 CekEndorse · Ruang kerja peninjauan tawaran endorse untuk Creator dan Brand.</p>
          <div className="flex gap-5 font-semibold"><Link to="/login">Masuk</Link><Link to="/register">Daftar Creator</Link><Link to="/register">Daftar Brand</Link><a href="#privasi">Data Anda (Privasi)</a></div>
        </div>
      </footer>
    </div>
  );
}