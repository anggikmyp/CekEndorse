const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3001"
).replace(/\/+$/, "");

export class ApiClientError extends Error {
  constructor({ code, message, status, details, requestId }) {
    super(message);
    this.name = "ApiClientError";
    this.code = code || "INTERNAL_ERROR";
    this.status = status || 500;
    this.details = details || null;
    this.requestId = requestId || null;
  }
}

/**
 * Centralized fetch wrapper for CekEndorse Backend REST API.
 * Attaches Bearer token when provided and normalizes { ok, data, error } envelopes.
 */
export async function apiRequest(path, options = {}) {
  const { method = "GET", body, accessToken, headers = {}, signal } = options;

  const requestHeaders = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (accessToken) {
    requestHeaders.Authorization = `Bearer ${accessToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message:
        "Tidak dapat terhubung ke server CekEndorse. Periksa koneksi Anda atau pastikan backend sedang berjalan.",
      status: 503,
    });
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Response body is empty or not JSON
  }

  if (!response.ok || payload?.ok === false) {
    const err = payload?.error;
    throw new ApiClientError({
      code: err?.code || "INTERNAL_ERROR",
      message: err?.message || "Terjadi kesalahan saat memproses permintaan.",
      status: response.status,
      details: err?.details || null,
      requestId: err?.requestId || response.headers.get("x-request-id"),
    });
  }

  return payload;
}
