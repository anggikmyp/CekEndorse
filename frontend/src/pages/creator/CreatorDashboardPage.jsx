import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { useAuth } from "@/features/auth/context/AuthContext";
import {
  BentoSkeletonDashboard,
  EmptyDashboardState,
  ErrorDashboardState,
} from "@/features/dashboard/components/DashboardFeedbackStates";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { EvaluationProgressCard } from "@/features/dashboard/components/EvaluationProgressCard";
import { MonthlySummaryHeroCard } from "@/features/dashboard/components/MonthlySummaryHeroCard";
import { RecentOffersQueueCard } from "@/features/dashboard/components/RecentOffersQueueCard";
import { ScheduleCalendarCard } from "@/features/dashboard/components/ScheduleCalendarCard";
import { SlotCapacityCard } from "@/features/dashboard/components/SlotCapacityCard";
import { fetchCreatorDashboard } from "@/features/dashboard/services/dashboardApi";
import { ApiClientError } from "@/lib/apiClient";

export function CreatorDashboardPage() {
  const { profile } = useAuth();
  const [searchParams] = useSearchParams();
  const simulateState = searchParams.get("state") || undefined;

  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchCreatorDashboard({ simulateState, signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setDashboardData(data);
        setErrorMessage(null);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memuat data dashboard. Silakan coba lagi.",
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [simulateState, reloadTick]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  const filteredQueueItems = useMemo(() => {
    const items = dashboardData?.queueItems || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;

    return items.filter((item) => {
      const haystack = `${item.title} ${item.subtitle} ${item.statusLabel}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [dashboardData, searchQuery]);

  const isEmpty =
    !isLoading &&
    !errorMessage &&
    dashboardData &&
    dashboardData.summary?.totalOffers === 0;

  return (
    <CreatorWorkspaceLayout>
      <DashboardHeader
        displayName={profile?.displayName}
        pendingApprovalsCount={dashboardData?.summary?.pendingApprovalsCount ?? 0}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {isLoading ? (
        <div className="flex-1 rounded-[28px] border border-white/90 bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
          <BentoSkeletonDashboard />
        </div>
      ) : errorMessage ? (
        <div className="flex-1 flex flex-col justify-center rounded-[28px] border border-white/90 bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
          <ErrorDashboardState message={errorMessage} onRetry={handleRetry} />
        </div>
      ) : isEmpty ? (
        <div className="flex-1 flex flex-col justify-center rounded-[28px] border border-white/90 bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
          <EmptyDashboardState />
        </div>
      ) : (
        <div className="flex-1 flex flex-col rounded-[28px] border border-white/90 bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
          <div className="flex-1 flex flex-col justify-between gap-4 lg:gap-6">
            {/* Row 1: Monthly Summary Hero (8 cols) + Calendar Card WIB (4 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
              <div className="lg:col-span-8 flex flex-col">
                <div className="flex-1 flex flex-col [&>section]:flex-1">
                  <MonthlySummaryHeroCard summary={dashboardData?.summary} />
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-col">
                <div className="flex-1 flex flex-col [&>section]:flex-1">
                  <ScheduleCalendarCard calendar={dashboardData?.calendar} />
                </div>
              </div>
            </div>

            {/* Row 2: Recent Offers & Approvals Queue (8 cols) + Stacked Evaluation & Slot Cards (4 cols) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
              <div className="lg:col-span-8 flex flex-col [&>section]:flex-1">
                <RecentOffersQueueCard
                  items={filteredQueueItems}
                  searchQuery={searchQuery}
                />
              </div>

              <div className="hidden lg:flex lg:col-span-4 flex-col gap-6">
                <div className="flex-1 flex flex-col [&>section]:flex-1">
                  <EvaluationProgressCard
                    evaluatedCount={dashboardData?.summary?.evaluatedCount ?? 0}
                    target={dashboardData?.summary?.evaluatedTarget ?? 10}
                  />
                </div>
                <div className="flex-1 flex flex-col [&>section]:flex-1">
                  <SlotCapacityCard
                    activeSlots={dashboardData?.summary?.activeSlots ?? 0}
                    maxSlots={dashboardData?.summary?.maxSlots ?? 8}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </CreatorWorkspaceLayout>
  );
}
