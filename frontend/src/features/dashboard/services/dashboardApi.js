import { apiRequest } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";
import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import { buildDashboardFromLiveData } from "../utils/dashboardMetrics";
import { fetchMockCreatorDashboard } from "./dashboardMock";

export async function fetchCreatorDashboard({ simulateState, signal } = {}) {
  if (USE_MOCK_AUTH) {
    return fetchMockCreatorDashboard({ simulateState });
  }

  const token = (await supabase?.auth.getSession())?.data?.session?.access_token;
  if (!token) {
    return buildDashboardFromLiveData({ offers: [], approvals: [], events: [] });
  }

  const [offersRes, approvalsRes, eventsRes] = await Promise.all([
    apiRequest("/api/offers?page=1&limit=20&sortOrder=desc", {
      accessToken: token,
      signal,
    }),
    apiRequest("/api/approvals?status=awaiting_approval&limit=20", {
      accessToken: token,
      signal,
    }),
    apiRequest("/api/events", {
      accessToken: token,
      signal,
    }),
  ]);

  const offers = Array.isArray(offersRes?.data) ? offersRes.data : [];
  const approvals = Array.isArray(approvalsRes?.data?.items)
    ? approvalsRes.data.items
    : [];
  const events = Array.isArray(eventsRes?.data?.items)
    ? eventsRes.data.items
    : [];

  return buildDashboardFromLiveData({ offers, approvals, events });
}
