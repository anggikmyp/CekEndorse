import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { InlineAlert } from "@/components/ui/InlineAlert";
import {
  OfferListEmptyState,
  OfferListErrorState,
  OfferListSkeleton,
} from "@/features/offers/components/OfferListFeedbackStates";
import { OfferListFilterBar } from "@/features/offers/components/OfferListFilterBar";
import { OfferListHeader } from "@/features/offers/components/OfferListHeader";
import { OfferListItemRow } from "@/features/offers/components/OfferListItemRow";
import { OfferListSummaryCards } from "@/features/offers/components/OfferListSummaryCards";
import {
  deleteCreatorOffer,
  listCreatorOffers,
  triggerOfferAnalysis,
} from "@/features/offers/services/offerApi";
import { ApiClientError } from "@/lib/apiClient";

export function OfferListPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [offers, setOffers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [actionAlert, setActionAlert] = useState(null);

  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");
  const [reloadTick, setReloadTick] = useState(0);

  const [analyzingId, setAnalyzingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    listCreatorOffers({ sortOrder, simulateState, signal: controller.signal })
      .then((items) => {
        if (!active) return;
        setOffers(items);
        setErrorMessage(null);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memuat daftar tawaran. Silakan coba lagi.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [sortOrder, simulateState, reloadTick]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  const counts = useMemo(() => {
    let risk = 0;
    let approval = 0;
    let deal = 0;
    let analyzed = 0;
    let fresh = 0;

    for (const item of offers) {
      if (item.category === "risk") risk += 1;
      if (item.category === "approval") approval += 1;
      if (item.category === "deal") deal += 1;
      if (item.isAnalyzed) analyzed += 1;
      else fresh += 1;
    }

    return {
      all: offers.length,
      risk,
      approval,
      deal,
      analyzed,
      fresh,
    };
  }, [offers]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return offers.filter((item) => {
      if (activeFilter !== "all" && item.category !== activeFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = `${item.brandName} ${item.title} ${item.summary} ${item.statusLabel}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [offers, activeFilter, searchQuery]);

  async function handleAnalyzeOffer(offerId) {
    setActionAlert(null);
    setAnalyzingId(offerId);
    try {
      await triggerOfferAnalysis(offerId);
      navigate(`/creator/offers/${offerId}`);
    } catch (error) {
      setActionAlert({
        tone: "error",
        title: "Analisis gagal dijalankan",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Server tidak merespons saat memproses tawaran. Coba ulangi.",
      });
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setActionAlert(null);
    setIsDeleting(true);

    try {
      await deleteCreatorOffer(deleteTarget.id);
      setOffers((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setActionAlert({
        tone: "success",
        title: "Tawaran dihapus",
        message: `Tawaran ${deleteTarget.brandName} berhasil dihapus dari akun Anda.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      setActionAlert({
        tone: "error",
        title: "Gagal menghapus tawaran",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Tidak dapat menghapus tawaran saat ini. Silakan coba lagi.",
      });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  const hasActiveFilter = activeFilter !== "all" || searchQuery.trim().length > 0;

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        <OfferListHeader
          totalCount={counts.all}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* Main Full-Height White Bento Body Card (KPI Cards + Filters + List) */}
        <div className="flex-1 flex flex-col rounded-[24px] lg:rounded-[28px] border border-white/90 bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
          <OfferListSummaryCards
            totalCount={counts.all}
            analyzedCount={counts.analyzed}
            newCount={counts.fresh}
            riskCount={counts.risk}
            approvalCount={counts.approval}
          />

          {/* Mobile Filter Pill Strip */}
          <OfferListFilterBar
            variant="mobile"
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            counts={counts}
            sortOrder={sortOrder}
            onToggleSort={() =>
              setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
            }
          />

          {actionAlert && (
            <div className="mb-4">
              <InlineAlert
                tone={actionAlert.tone}
                title={actionAlert.title}
                message={actionAlert.message}
              />
            </div>
          )}

          <section
            aria-label="Daftar Tawaran Endorse"
            className="flex-1 flex flex-col"
          >
            <OfferListFilterBar
              variant="desktop"
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              counts={counts}
              sortOrder={sortOrder}
              onToggleSort={() =>
                setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
              }
            />

            {isLoading ? (
              <OfferListSkeleton />
            ) : errorMessage ? (
              <OfferListErrorState message={errorMessage} onRetry={handleRetry} />
            ) : filteredOffers.length === 0 ? (
              <OfferListEmptyState
                hasFilter={hasActiveFilter}
                onResetFilter={() => {
                  setActiveFilter("all");
                  setSearchQuery("");
                }}
              />
            ) : (
              <div className="space-y-3">
                {filteredOffers.map((item) => (
                  <OfferListItemRow
                    key={item.id}
                    item={item}
                    isAnalyzing={analyzingId === item.id}
                    onAnalyze={handleAnalyzeOffer}
                    onRequestDelete={setDeleteTarget}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={`Hapus tawaran ${deleteTarget?.brandName || ""}?`}
        description="Data tawaran, ekstraksi, dan draf yang belum dikirim akan dihapus dari akun Anda. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Hapus Permanen"
        isDeleting={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </CreatorWorkspaceLayout>
  );
}
