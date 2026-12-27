import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Copy,
  Link2,
  Plus,
} from "lucide-react";
import {
  createPublicOfferLink,
  fetchActivePublicOfferLink,
} from "@/features/offers/services/offerApi";

/**
 * Right Column Bento Panel (Row 2) inspired by Tasks Board layout:
 * - Single outer white Bento card with header
 * - Two equal-height soft-surface inner sub-cards:
 *   1. Tautan Publik Penerima Tawaran
 *   2. Approval Gate (Manual)
 */
export function QuickActionsPanelCard({ pendingCount = 0, pendingItems = [] }) {
  const [offerLink, setOfferLink] = useState(null);
  const [isLoadingLink, setIsLoadingLink] = useState(true);
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetchActivePublicOfferLink()
      .then((link) => {
        if (active) setOfferLink(link);
      })
      .catch(() => {
        if (active) setOfferLink(null);
      })
      .finally(() => {
        if (active) setIsLoadingLink(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleCopy() {
    if (!offerLink?.url) return;
    try {
      await navigator.clipboard.writeText(offerLink.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  async function handleCreateLink() {
    setIsCreatingLink(true);
    try {
      const created = await createPublicOfferLink();
      if (created) setOfferLink(created);
    } finally {
      setIsCreatingLink(false);
    }
  }

  const visiblePendingItems = pendingItems.slice(0, 6);

  return (
    <section
      aria-label="Tautan Publik dan Approval Gate"
      className="rounded-3xl bg-bg-surface p-4 sm:p-5 shadow-bento flex flex-col h-full min-h-0"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
        <h2 className="text-[17px] lg:text-[18.5px] font-bold tracking-[-0.015em] text-fg-primary">
          Tautan &amp; Approval
        </h2>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary/7 px-3 py-1 text-[11.5px] font-semibold text-fg-secondary tabular-nums">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              pendingCount > 0 ? "bg-brand-primary" : "bg-status-success"
            }`}
          />
          <span>
            {pendingCount > 0 ? `${pendingCount} Gate Aktif` : "Semua Aman"}
          </span>
        </span>
      </div>

      {/* Stacked Sub-Cards: Compact Public Link + Scrollable Approval Gate List */}
      <div className="flex-1 min-h-0 flex flex-col gap-3">
        {/* Sub-Card 1: Tautan Publik */}
        <article className="shrink-0 rounded-[20px] bg-brand-primary/6 p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-bold tracking-[-0.01em] text-fg-primary truncate">
                Tautan Publik Tawaran
              </h3>
              <span className="shrink-0 rounded-full bg-blue-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary">
                {offerLink ? "Aktif" : "Belum Ada"}
              </span>
            </div>

            <p className="mt-1 text-[11.5px] text-fg-secondary leading-[1.4] line-clamp-2">
              Brand dapat mengirim tawaran terstruktur tanpa melihat rate card
              atau harga minimum Anda.
            </p>
          </div>

          <div className="mt-2.5 pt-2.5 border-t border-brand-primary/12 flex items-center justify-between gap-2">
            {isLoadingLink ? (
              <div className="h-8 w-full animate-pulse rounded-full bg-white/90" />
            ) : offerLink ? (
              <>
                <div className="min-w-0 flex-1 inline-flex items-center gap-1.5 rounded-full bg-bg-surface px-3 py-1.5 shadow-sm">
                  <Link2
                    className="h-3.5 w-3.5 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span className="truncate font-mono text-[11.5px] text-fg-primary">
                    {offerLink.displayUrl}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-btn transition-colors hover:bg-blue-700 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={isCreatingLink}
                onClick={handleCreateLink}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-1.5 text-[12px] font-semibold text-white shadow-btn transition-colors hover:bg-blue-700 cursor-pointer disabled:opacity-70"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isCreatingLink ? "Membuat..." : "Buat Tautan Publik"}
                </span>
              </button>
            )}
          </div>
        </article>

        {/* Sub-Card 2: Approval Gate (Scrollable Multi-Item List) */}
        <article className="flex-1 min-h-0 rounded-[20px] bg-brand-primary/6 p-3.5 lg:p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3.5 shrink-0">
            <h3 className="text-[14px] font-bold tracking-[-0.01em] text-fg-primary truncate">
              Approval Gate
            </h3>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                pendingCount > 0
                  ? "bg-blue-100/90 text-brand-primary"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {pendingCount > 0 ? `${pendingCount} Tertahan` : "Aman"}
            </span>
          </div>

          {visiblePendingItems.length > 0 ? (
            <div className="flex-1 min-h-0 max-h-28 workspace-lock-scroll-list overflow-y-auto snap-y snap-mandatory space-y-3 pr-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-brand-primary/25 [&::-webkit-scrollbar-track]:bg-transparent [scrollbar-width:thin] [scrollbar-color:rgba(37,99,235,0.25)_transparent]">
              {visiblePendingItems.map((item) => (
                <Link
                  key={item.id}
                  to={`/creator/approvals?item=${item.id}`}
                  className="group snap-start block pb-3 border-b border-brand-primary/12 last:pb-0 last:border-b-0 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12.5px] font-bold text-fg-primary group-hover:text-brand-primary transition-colors">
                      {item.brand}
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold text-status-warning">
                      {item.actionLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="truncate text-[11.5px] text-fg-secondary">
                      {item.summary}
                    </p>
                    <span className="shrink-0 text-[10.5px] text-fg-muted tabular-nums">
                      {item.timeLabel}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex items-center">
              <p className="text-[12px] text-fg-secondary leading-[1.45]">
                Tidak ada balasan atau aksi eksternal yang menunggu persetujuan
                saat ini.
              </p>
            </div>
          )}

          <div className="mt-2.5 pt-2.5 border-t border-brand-primary/12 flex items-end justify-end gap-2 shrink-0">
            <Link
              to="/creator/approvals"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-btn transition-colors hover:bg-blue-700"
            >
              <span>Tinjau Semua</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
