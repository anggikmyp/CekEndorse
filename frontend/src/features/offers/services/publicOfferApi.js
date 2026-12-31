import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import { apiRequest, ApiClientError } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";

export async function resolveOfferLink(token) {
  if (USE_MOCK_AUTH) {
    // Token khusus untuk tes tampilan
    if (token === "invalid") throw new ApiClientError({ code: "NOT_FOUND", status: 404 });
    if (token === "nonaktif") throw new ApiClientError({ code: "CONFLICT", status: 409 });
    return { creatorDisplayName: "Nadya Pratama" };
  }

  const response = await apiRequest(`/api/offer-links/resolve/${encodeURIComponent(token)}`);
  return response.data;
}

export async function submitBrandOffer(payload, idempotencyKey) {
  if (USE_MOCK_AUTH) {
    return { id: `MOCK-${idempotencyKey.slice(0, 8).toUpperCase()}`, createdAt: new Date().toISOString() };
  }

  const session = (await supabase?.auth.getSession())?.data?.session;
  const response = await apiRequest("/api/brand/offers", {
    method: "POST",
    body: payload,
    accessToken: session?.access_token,
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return response.data;
}