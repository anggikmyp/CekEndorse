import { apiRequest } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";
import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import {
  mockApproveAndExecuteApproval,
  mockCreateApprovalFromDraft,
  mockGetApprovalDetail,
  mockListApprovals,
  mockRejectApproval,
  mockUpdateApprovalPayload,
} from "./approvalsMock";

async function getToken() {
  return (await supabase?.auth.getSession())?.data?.session?.access_token;
}

function makeIdempotencyKey(prefix) {
  const rand =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`.slice(0, 120);
}

function mapBackendStatus(rawStatus) {
  const s = String(rawStatus || "pending").toLowerCase();
  if (s === "awaiting_approval") return "pending";
  return s;
}

function normalizeLiveApproval(item) {
  const status = mapBackendStatus(item.status);
  const payload = item.payload || item.actionPayload || {};
  const brandName = payload.brandName || payload.tujuan || "Brand Partner";
  return {
    id: item.id,
    offerId: item.offerId || item.offer_id || "",
    actionTitle: item.title || `${item.toolName || "Kirim Balasan"} · ${brandName}`,
    mobileTitle: `${item.toolName || "Kirim Balasan"} · ${brandName}`,
    brandName,
    targetLabel: `Portal Brand · ${brandName}`,
    impactSummary: item.impactSummary || "Dampak: Aksi eksternal menunggu konfirmasi backend",
    mobileSummary: item.impactSummary || "Menunggu konfirmasi backend",
    status,
    revision: item.payloadVersion || item.revision || 1,
    payloadInvalidated: Boolean(item.payloadInvalidated),
    invalidationNote: item.invalidationNote || null,
    createdAtLabel: item.createdAt || "WIB",
    executedAtLabel: item.executedAt || null,
    payload,
  };
}

export async function fetchApprovalsList({ simulateState, signal } = {}) {
  if (USE_MOCK_AUTH) {
    return mockListApprovals({ simulateState });
  }
  const token = await getToken();
  const res = await apiRequest("/api/approvals?limit=50", {
    accessToken: token,
    signal,
  });
  const items = Array.isArray(res?.data?.items) ? res.data.items : [];
  return items.map(normalizeLiveApproval);
}

export async function fetchApprovalDetail(id, { simulateState, signal } = {}) {
  if (USE_MOCK_AUTH) {
    return mockGetApprovalDetail(id, { simulateState });
  }
  const token = await getToken();
  const res = await apiRequest(`/api/approvals/${encodeURIComponent(id)}`, {
    accessToken: token,
    signal,
  });
  return normalizeLiveApproval(res?.data || {});
}

export async function createApprovalFromDraft(params) {
  if (USE_MOCK_AUTH) {
    return mockCreateApprovalFromDraft(params);
  }
  const token = await getToken();
  const res = await apiRequest("/api/approvals", {
    method: "POST",
    accessToken: token,
    headers: {
      "Idempotency-Key": makeIdempotencyKey("draft-apr"),
    },
    body: {
      offerId: params.offerId,
      toolName: "send_brand_reply",
      payload: {
        aksi: "send_brand_reply",
        tujuan: `${params.brandName} (Portal Brand)`,
        tarif_diajukan_idr: params.proposedPrice,
        lisensi_iklan: params.proposedLicense,
        usulan_jadwal_wib: params.proposedScheduleWib,
        pesan_balasan: params.draftMessage,
      },
    },
  });
  return normalizeLiveApproval(res?.data || {});
}

export async function updateApprovalPayload(id, nextPayload) {
  if (USE_MOCK_AUTH) {
    return mockUpdateApprovalPayload(id, nextPayload);
  }
  const token = await getToken();
  const res = await apiRequest(`/api/approvals/${encodeURIComponent(id)}`, {
    method: "PATCH",
    accessToken: token,
    body: { payload: nextPayload },
  });
  return normalizeLiveApproval(res?.data || {});
}

export async function approveAndExecuteApproval(id, options = {}) {
  if (USE_MOCK_AUTH) {
    return mockApproveAndExecuteApproval(id, options);
  }
  const token = await getToken();
  await apiRequest(`/api/approvals/${encodeURIComponent(id)}/approve`, {
    method: "POST",
    accessToken: token,
    headers: { "Idempotency-Key": makeIdempotencyKey("approve") },
    body: {},
  });
  const execRes = await apiRequest(
    `/api/approvals/${encodeURIComponent(id)}/execute`,
    {
      method: "POST",
      accessToken: token,
      headers: { "Idempotency-Key": makeIdempotencyKey("execute") },
      body: {},
    },
  );
  return normalizeLiveApproval(execRes?.data || {});
}

export async function rejectApprovalAction(id) {
  if (USE_MOCK_AUTH) {
    return mockRejectApproval(id);
  }
  const token = await getToken();
  const res = await apiRequest(
    `/api/approvals/${encodeURIComponent(id)}/reject`,
    {
      method: "POST",
      accessToken: token,
      headers: { "Idempotency-Key": makeIdempotencyKey("reject") },
      body: {},
    },
  );
  return normalizeLiveApproval(res?.data || {});
}
