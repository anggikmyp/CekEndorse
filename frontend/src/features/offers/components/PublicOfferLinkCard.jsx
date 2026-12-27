import { useEffect, useState } from "react";
import { Check, Link2, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  createPublicOfferLink,
  fetchActivePublicOfferLink,
} from "../services/offerApi";

/**
 * Desktop Soft Sky-Tint Card: "Tautan Publik Penerima Tawaran" with 1-click copy.
 */
export function PublicOfferLinkCard() {
  const [offerLink, setOfferLink] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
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
        if (active) setIsLoading(false);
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
    setIsCreating(true);
    try {
      const created = await createPublicOfferLink();
      if (created) setOfferLink(created);
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <section
      aria-label="Tautan Publik Penerima Tawaran"
      className="rounded-[24px] bg-[linear-gradient(135deg,#E6EEF9_0%,#EFF5FD_55%,#F7FAFF_100%)] p-4 lg:p-5 shadow-bento flex flex-col justify-between gap-2.5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold tracking-[-0.015em] text-brand-primary leading-snug">
          Tautan Publik Penerima Tawaran
        </h2>
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white shadow-blue-cta"
        >
          <Link2 className="h-4 w-4" />
        </span>
      </div>

      <p className="text-[12px] text-fg-secondary leading-4">
        Brand dapat mengirim tawaran terstruktur tanpa melihat rate card atau
        harga minimum Anda.
      </p>

      {isLoading ? (
        <div className="h-9 w-full animate-pulse rounded-full bg-white/80" />
      ) : offerLink ? (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 rounded-full bg-bg-surface px-3.5 py-2 font-mono text-[12px] text-brand-primary truncate shadow-sm">
            {offerLink.displayUrl}
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={copied ? Check : undefined}
            onClick={handleCopy}
            className="shrink-0 px-4 py-2 min-h-[36px] text-[12px]"
          >
            {copied ? "Tersalin" : "Salin"}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="primary"
          size="sm"
          leftIcon={Plus}
          isLoading={isCreating}
          loadingText="Membuat..."
          onClick={handleCreateLink}
          className="px-4 py-2 min-h-[36px] text-[12px]"
        >
          Buat Tautan Publik
        </Button>
      )}
    </section>
  );
}
