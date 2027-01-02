import { USE_MOCK_AUTH } from "@/features/auth/services/authApi";
import { apiRequest } from "@/lib/apiClient";
import {
  deleteMockAccount,
  getMockPrivacyDataSummary,
} from "./privacyMock";

export async function fetchPrivacyDataSummary() {
  if (USE_MOCK_AUTH) {
    return getMockPrivacyDataSummary();
  }

  return apiRequest("/api/privacy/data-summary", {
    method: "GET",
  });
}

export async function requestAccountDeletion(confirmation) {
  const payload = { confirmation };

  if (USE_MOCK_AUTH) {
    return deleteMockAccount(payload);
  }

  return apiRequest("/api/account", {
    method: "DELETE",
    body: JSON.stringify(payload),
  });
}
