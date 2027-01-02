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
import { MonthlySummaryHeroCard } from "@/features/dashboard/components/MonthlySummaryHeroCard";
import { QuickActionsPanelCard } from "@/features/dashboard/components/QuickActionsPanelCard";
import { RecentOffersQueueCard } from "@/features/dashboard/components/RecentOffersQueueCard";
import { ScheduleCalendarCard } from "@/features/dashboard/components/ScheduleCalendarCard";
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
    <CreatorWorkspaceLayout lockViewportHeight>
      <DashboardHeader
        displayName={profile?.displayName}
        pendingApprovalsCount={dashboardData?.summary?.pendingApprovalsCount ?? 0}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {isLoading ? (
        <div className="flex-1 rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
          <BentoSkeletonDashboard />
        </div>
      ) : errorMessage ? (
        <div className="flex-1 flex flex-col justify-center rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
          <ErrorDashboardState message={errorMessage} onRetry={handleRetry} />
        </div>
      ) : isEmpty ? (
        <div className="flex-1 flex flex-col justify-center rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
          <EmptyDashboardState />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col rounded-[28px] bg-bg-surface p-4 sm:p-5 shadow-bento">
          <div className="flex-1 min-h-0 flex flex-col gap-4">
            {/* Row 1: Monthly Summary Hero (7 cols) + Split Calendar & Agenda (5 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch shrink-0 workspace-lock-row1">
              <div className="lg:col-span-7 min-h-0 flex flex-col">
                <div className="flex-1 min-h-0 flex flex-col [&>section]:flex-1 [&>section]:h-full">
                  <MonthlySummaryHeroCard summary={dashboardData?.summary} />
                </div>
              </div>
              <div className="lg:col-span-5 min-h-0 flex flex-col">
                <div className="flex-1 min-h-0 flex flex-col [&>section]:flex-1 [&>section]:h-full">
                  <ScheduleCalendarCard calendar={dashboardData?.calendar} />
                </div>
              </div>
            </div>

            {/* Row 2: Recent Offers & Approvals Queue (8 cols) + Quick Actions Panel (4 cols) */}
            <div className="flex-1 workspace-lock-row2 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-8 min-h-0 flex flex-col [&>section]:flex-1">
                <RecentOffersQueueCard
                  items={filteredQueueItems}
                  searchQuery={searchQuery}
                />
              </div>

              <div className="hidden lg:flex lg:col-span-4 min-h-0 flex-col [&>section]:flex-1">
                <QuickActionsPanelCard
                  pendingCount={
                    dashboardData?.pendingApprovals?.length ??
                    dashboardData?.summary?.pendingApprovalsCount ??
                    0
                  }
                  pendingItems={
                    dashboardData?.pendingApprovals ||
                    (dashboardData?.queueItems || [])
                      .filter((item) => item.statusTone === "warning")
                      .map((item) => ({
                        id: item.id,
                        offerId: item.id,
                        brand: item.mobileTitle || item.title,
                        actionLabel: "Menunggu",
                        summary: item.subtitle,
                        timeLabel: "Hari ini",
                      }))
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </CreatorWorkspaceLayout>
  );
}
