import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

const LARGE_DESKTOP_MEDIA = "(min-width: 1280px) and (min-height: 860px)";

function getResponsivePageSize() {
  if (typeof window === "undefined" || !window.matchMedia) return 4;
  return window.matchMedia(LARGE_DESKTOP_MEDIA).matches ? 6 : 4;
}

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
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(getResponsivePageSize);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(LARGE_DESKTOP_MEDIA);
    const handleChange = (event) => {
      setPageSize(event.matches ? 6 : 4);
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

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
      const haystack =
        `${item.brandName} ${item.title} ${item.summary} ${item.statusLabel}`.toLowerCase();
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

  const hasActiveFilter =
    activeFilter !== "all" || searchQuery.trim().length > 0;
  const totalPages = Math.max(1, Math.ceil(filteredOffers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOffers = filteredOffers.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  function handleSearchChange(value) {
    setSearchQuery(value);
    setCurrentPage(1);
  }

  function handleFilterChange(nextFilter) {
    setActiveFilter(nextFilter);
    setCurrentPage(1);
  }

  function handleToggleSort() {
    setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
    setCurrentPage(1);
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col">
        <OfferListHeader
          totalCount={counts.all}
          pendingApprovalsCount={counts.approval}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
        />

        {/* Main Full-Height White Bento Body Card (KPI Cards + Filters + List) */}
        <div className="flex-1 flex flex-col rounded-3xl lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
          <OfferListSummaryCards
            offers={offers}
            totalCount={counts.all}
            newCount={counts.fresh}
            riskCount={counts.risk}
            approvalCount={counts.approval}
          />

          {/* Mobile Filter Pill Strip */}
          <OfferListFilterBar
            variant="mobile"
            activeFilter={activeFilter}
            onFilterChange={handleFilterChange}
            counts={counts}
            sortOrder={sortOrder}
            onToggleSort={handleToggleSort}
          />

          {actionAlert && (
            <div className="mb-4">
              <InlineAlert
                tone={actionAlert.tone}
                title={actionAlert.title}
                message={actionAlert.message}
                className={
                  actionAlert.tone === "success"
                    ? "bg-none! bg-emerald-100/85 ring-1 ring-inset ring-emerald-300/80"
                    : ""
                }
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
              onFilterChange={handleFilterChange}
              counts={counts}
              sortOrder={sortOrder}
              onToggleSort={handleToggleSort}
            />

            {isLoading ? (
              <OfferListSkeleton />
            ) : errorMessage ? (
              <OfferListErrorState
                message={errorMessage}
                onRetry={handleRetry}
              />
            ) : filteredOffers.length === 0 ? (
              <OfferListEmptyState
                hasFilter={hasActiveFilter}
                onResetFilter={() => {
                  setActiveFilter("all");
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
              />
            ) : (
              <div className="flex-1 flex flex-col justify-between gap-4">
                <div>
                  {/* Desktop Hairlined Column Header (Aligned with Deals & Approvals) */}
                  <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_184px_204px] items-center gap-4 border-b border-border-default/60 px-3 py-3 text-[11.5px] font-semibold uppercase tracking-wider text-fg-muted shrink-0">
                    <span>Brand &amp; Ringkasan</span>
                    <span className="text-center">Status</span>
                    <span className="text-center">Aksi</span>
                  </div>

                  <div className="divide-y divide-border-default/60">
                    {paginatedOffers.map((item) => (
                      <OfferListItemRow
                        key={item.id}
                        item={item}
                        isAnalyzing={analyzingId === item.id}
                        onAnalyze={handleAnalyzeOffer}
                        onRequestDelete={setDeleteTarget}
                      />
                    ))}
                  </div>
                </div>

                {/* Pagination Bar (centered) */}
                <div className="flex items-center justify-center pt-4 border-t border-border-default/60">
                  <nav
                    aria-label="Navigasi halaman daftar tawaran"
                    className="flex items-center justify-center gap-2"
                  >
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      aria-label="Halaman sebelumnya"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-bg-surface text-fg-secondary shadow-btn transition-colors hover:bg-blue-50/70 hover:text-brand-primary cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {Array.from({ length: totalPages }, (_, idx) => {
                      const pageNum = idx + 1;
                      const isCurrent = pageNum === safePage;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setCurrentPage(pageNum)}
                          aria-current={isCurrent ? "page" : undefined}
                          className={`flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-semibold shadow-btn tabular-nums transition-colors cursor-pointer ${
                            isCurrent
                              ? "bg-brand-primary text-white"
                              : "bg-bg-surface text-fg-secondary hover:bg-blue-50/70 hover:text-brand-primary"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      aria-label="Halaman berikutnya"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-bg-surface text-fg-secondary shadow-btn transition-colors hover:bg-blue-50/70 hover:text-brand-primary cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </nav>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={`Hapus tawaran ${deleteTarget?.brandName || ""}?`}
        description="Data tawaran, ringkasan, dan draf balasan yang belum dikirim akan dihapus dari akun Anda. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Hapus Permanen"
        isDeleting={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </CreatorWorkspaceLayout>
  );
}
