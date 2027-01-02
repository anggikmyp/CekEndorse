import { apiRequest } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";
import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import { mockListCreatorAgentLogs } from "./agentLogsMock";

async function getToken() {
  return (await supabase?.auth.getSession())?.data?.session?.access_token;
}

function formatWibTime(rawDate) {
  if (!rawDate) return "WIB";
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Jakarta",
  }).format(d);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d);
  return `${datePart} · ${timePart} WIB`;
}

export async function fetchCreatorAgentLogs({ simulateState, signal } = {}) {
  if (USE_MOCK_AUTH) {
    return mockListCreatorAgentLogs({ simulateState });
  }
  const token = await getToken();
  const res = await apiRequest("/api/agent-logs?limit=50", {
    accessToken: token,
    signal,
  });
  const items = Array.isArray(res?.data?.items) ? res.data.items : [];
  return items.map((item, idx) => ({
    id: item.id || `log-${idx}`,
    toolName: item.toolName || item.tool_name || "agent_tool",
    safeSummary:
      item.safeInputSummary ||
      item.inputSummary ||
      "Ringkasan input aman tersaring oleh backend.",
    status: String(item.status || "succeeded").toLowerCase(),
    approvalRef: item.approvalId || item.approval_id || null,
    timestampWib: formatWibTime(item.createdAt || item.created_at),
  }));
}
