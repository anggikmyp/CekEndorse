import { Link } from "react-router-dom";
import { Inbox, Plus, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/Button";

/**
 * Loading Skeleton matching the Bento Dashboard layout.
 */
export function BentoSkeletonDashboard() {
  return (
    <div className="space-y-5 lg:space-y-6 animate-pulse" aria-busy="true">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        <div className="lg:col-span-8 h-[210px] lg:h-[290px] rounded-[24px] bg-bg-surface border border-border-default/60 p-6 space-y-4">
          <div className="h-6 w-52 rounded-full bg-slate-200/80" />
          <div className="h-4 w-72 rounded-full bg-slate-200/60" />
          <div className="pt-4 space-y-3">
            <div className="h-4 w-48 rounded-full bg-slate-200/70" />
            <div className="h-4 w-56 rounded-full bg-slate-200/70" />
            <div className="h-4 w-44 rounded-full bg-slate-200/70" />
          </div>
        </div>

        <div className="lg:col-span-4 h-[140px] lg:h-[290px] rounded-[24px] bg-blue-200/60 p-6 space-y-4">
          <div className="h-5 w-40 rounded-full bg-white/50" />
          <div className="grid grid-cols-7 gap-2 pt-3">
            {Array.from({ length: 14 }).map((_, idx) => (
              <div key={idx} className="h-7 w-7 rounded-full bg-white/35 mx-auto" />
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        <div className="lg:col-span-8 rounded-[24px] bg-bg-surface border border-border-default/60 p-6 space-y-3">
          <div className="h-5 w-56 rounded-full bg-slate-200/80 mb-4" />
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-16 rounded-2xl bg-bg-subtle" />
          ))}
        </div>

        <div className="hidden lg:flex lg:col-span-4 flex-col gap-6">
          <div className="h-[164px] rounded-[24px] bg-bg-surface border border-border-default/60 p-6" />
          <div className="h-[164px] rounded-[24px] bg-bg-surface border border-border-default/60 p-6" />
        </div>
      </div>
    </div>
  );
}

/**
 * Empty State for newly registered Creator with 0 offers.
 */
export function EmptyDashboardState() {
  return (
    <section className="rounded-[24px] border border-border-default/80 bg-bg-surface px-6 py-12 text-center shadow-bento">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[14px] bg-bg-bento-tint text-brand-primary">
        <Inbox className="h-7 w-7" aria-hidden="true" />
      </div>

      <h2 className="mt-4 text-[20px] font-bold tracking-[-0.015em] text-fg-primary">
        Belum ada tawaran endorse
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[14px] text-fg-secondary leading-6">
        Tempel pesan DM atau email tawaran pertama Anda untuk memulai ekstraksi
        otomatis, pemeriksaan indikasi tanda bahaya, dan perhitungan harga.
      </p>

      <div className="mt-6">
        <Link to="/creator/offers/new">
          <Button variant="obsidian" leftIcon={Plus}>
            Tambah Tawaran Pertama
          </Button>
        </Link>
      </div>
    </section>
  );
}

/**
 * Left-Wash Red Error Recovery State.
 */
export function ErrorDashboardState({ message, onRetry }) {
  return (
    <section
      role="alert"
      className="rounded-[24px] border border-red-200 bg-gradient-to-r from-red-50/90 via-white to-white px-6 py-10 text-center shadow-bento"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[14px] bg-red-100 text-status-destructive">
        <WifiOff className="h-7 w-7" aria-hidden="true" />
      </div>

      <h2 className="mt-4 text-[19px] font-bold tracking-[-0.015em] text-fg-primary">
        Gagal memuat ringkasan dashboard
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[14px] text-fg-secondary leading-6">
        {message ||
          "Koneksi ke layanan CekEndorse terganggu sementara. Data server Anda tetap aman."}
      </p>

      <div className="mt-6">
        <Button variant="white" leftIcon={RefreshCw} onClick={onRetry}>
          Muat Ulang Data
        </Button>
      </div>
    </section>
  );
}
