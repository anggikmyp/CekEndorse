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
      className="rounded-[24px] border border-white/85 bg-[linear-gradient(135deg,#E6EEF9_0%,#EFF5FD_55%,#F7FAFF_100%)] p-6 shadow-bento space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[18px] font-bold tracking-[-0.015em] text-brand-primary leading-snug">
          Tautan Publik Penerima Tawaran
        </h2>
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white shadow-blue-cta"
        >
          <Link2 className="h-4 w-4" />
        </span>
      </div>

      <p className="text-[13px] text-fg-secondary leading-5">
        Brand dapat mengirim tawaran terstruktur lewat tautan ini tanpa pernah
        melihat rate card atau harga minimum Anda.
      </p>

      {isLoading ? (
        <div className="h-10 w-full animate-pulse rounded-full bg-white/80" />
      ) : offerLink ? (
        <>
          <div className="rounded-full bg-bg-surface px-4 py-2.5 font-mono text-[12.5px] text-brand-primary truncate shadow-sm">
            {offerLink.displayUrl}
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={copied ? Check : undefined}
            onClick={handleCopy}
            className="px-5 py-2.5 min-h-[40px]"
          >
            {copied ? "Tautan Tersalin" : "Salin Tautan Publik"}
          </Button>
        </>
      ) : (
        <Button
          type="button"
          variant="primary"
          size="sm"
          leftIcon={Plus}
          isLoading={isCreating}
          loadingText="Membuat Tautan..."
          onClick={handleCreateLink}
          className="px-5 py-2.5 min-h-[40px]"
        >
          Buat Tautan Publik
        </Button>
      )}
    </section>
  );
}
