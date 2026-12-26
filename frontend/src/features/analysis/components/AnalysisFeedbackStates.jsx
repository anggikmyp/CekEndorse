import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, RefreshCw, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function AnalysisSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse" aria-busy="true">
      <div className="lg:col-span-7 rounded-[24px] bg-bg-surface p-6 space-y-4 shadow-bento">
        <div className="h-5 w-60 rounded-full bg-slate-200/80" />
        <div className="grid grid-cols-2 gap-3.5 pt-2">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-16 rounded-2xl bg-bg-subtle" />
          ))}
        </div>
        <div className="h-24 rounded-2xl bg-bg-subtle" />
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="h-32 rounded-[24px] bg-blue-200/70" />
        <div className="h-72 rounded-[24px] bg-bg-surface p-6 space-y-3 shadow-bento">
          <div className="h-5 w-48 rounded-full bg-slate-200/80" />
          <div className="h-28 rounded-2xl bg-red-50/70" />
          <div className="h-28 rounded-2xl bg-red-50/70" />
        </div>
      </div>
    </div>
  );
}

export function AnalysisStatusActionBanner({
  status,
  isRunning,
  onRunAnalysis,
}) {
  if (status === "running" || isRunning) {
    return (
      <div
        role="status"
        className="mb-4 flex items-center gap-3.5 rounded-[20px] bg-gradient-to-r from-blue-100/75 via-white to-white px-5 py-4 shadow-bento"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-brand-primary">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[14px] font-bold text-fg-primary">
            Sedang menganalisis teks tawaran...
          </p>
          <p className="text-[12.5px] text-fg-secondary">
            Sistem sedang mengekstrak 8 field dan memeriksa indikasi tanda bahaya.
            Hasil akan tampil setelah tervalidasi server.
          </p>
        </div>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div
        role="alert"
        className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-gradient-to-r from-red-100/75 via-white to-white px-5 py-4 shadow-bento"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-status-destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[14px] font-bold text-fg-primary">
              Analisis gagal dijalankan
            </p>
            <p className="text-[12.5px] text-fg-secondary">
              Layanan analisis sementara tidak merespons. Teks tawaran Anda tetap
              tersimpan aman.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="white"
          size="sm"
          leftIcon={RefreshCw}
          onClick={onRunAnalysis}
        >
          Coba Analisis Ulang
        </Button>
      </div>
    );
  }

  if (status === "not_analyzed") {
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-gradient-to-r from-bg-bento-tint via-white to-white px-5 py-4 shadow-bento">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-brand-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[14px] font-bold text-fg-primary">
              Tawaran ini belum dianalisis
            </p>
            <p className="text-[12.5px] text-fg-secondary">
              Jalankan analisis untuk mengekstrak 8 field dan mendeteksi indikasi
              tanda bahaya secara otomatis.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          leftIcon={Sparkles}
          onClick={onRunAnalysis}
        >
          Mulai Analisis
        </Button>
      </div>
    );
  }

  return null;
}

export function OfferNotFoundState() {
  return (
    <section className="rounded-[24px] bg-bg-obsidian p-8 sm:p-10 text-white shadow-obsidian max-w-xl mx-auto mt-8 space-y-4">
      <h1 className="text-[22px] font-bold tracking-[-0.02em]">
        Tawaran Tidak Ditemukan
      </h1>
      <p className="text-[14px] text-slate-300 leading-6">
        Tawaran yang Anda cari tidak tersedia atau tidak berada dalam ruang
        kerja Anda.
      </p>
      <div className="pt-2">
        <Link to="/creator/offers">
          <Button variant="white" size="sm" leftIcon={ArrowLeft}>
            Kembali ke Daftar Tawaran
          </Button>
        </Link>
      </div>
    </section>
  );
}
