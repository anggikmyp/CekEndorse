import { Link } from "react-router-dom";
import { Inbox, Plus, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function OfferListSkeleton() {
  return (
    <div className="space-y-3 animate-pulse" aria-busy="true">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="h-[70px] rounded-2xl bg-bg-subtle px-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 flex-1">
            <div className="hidden lg:block h-10 w-10 rounded-full bg-slate-200/80" />
            <div className="space-y-2 flex-1">
              <div className="h-4 w-48 rounded-full bg-slate-200/80" />
              <div className="h-3 w-72 max-w-full rounded-full bg-slate-200/60" />
            </div>
          </div>
          <div className="h-7 w-28 rounded-full bg-slate-200/70" />
        </div>
      ))}
    </div>
  );
}

export function OfferListEmptyState({ hasFilter = false, onResetFilter }) {
  return (
    <div className="py-12 text-center space-y-4">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[14px] bg-bg-bento-tint text-brand-primary">
        <Inbox className="h-7 w-7" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-[18px] font-bold text-fg-primary">
          {hasFilter
            ? "Tidak ada tawaran sesuai filter"
            : "Belum ada tawaran endorse"}
        </h2>
        <p className="mx-auto max-w-md text-[13.5px] text-fg-secondary leading-6">
          {hasFilter
            ? "Ubah kata kunci pencarian atau pilih tab filter lain untuk melihat tawaran Anda."
            : "Tempel pesan DM, WhatsApp, atau email tawaran pertama Anda untuk mulai ekstraksi dan cek tanda bahaya."}
        </p>
      </div>

      <div className="pt-1">
        {hasFilter ? (
          <Button variant="white" size="sm" onClick={onResetFilter}>
            Reset Filter
          </Button>
        ) : (
          <Link to="/creator/offers/new">
            <Button variant="obsidian" leftIcon={Plus}>
              Tambah Tawaran Pertama
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}

export function OfferListErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-gradient-to-r from-red-50/90 via-white to-white px-6 py-10 text-center space-y-4"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-status-destructive">
        <WifiOff className="h-6 w-6" aria-hidden="true" />
      </div>

      <div className="space-y-1">
        <h2 className="text-[18px] font-bold text-fg-primary">
          Gagal memuat daftar tawaran
        </h2>
        <p className="mx-auto max-w-md text-[13.5px] text-fg-secondary">
          {message ||
            "Koneksi ke layanan CekEndorse terganggu sementara. Data server Anda tetap aman."}
        </p>
      </div>

      <div>
        <Button variant="white" size="sm" leftIcon={RefreshCw} onClick={onRetry}>
          Muat Ulang Data
        </Button>
      </div>
    </div>
  );
}
