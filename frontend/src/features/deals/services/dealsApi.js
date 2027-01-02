import { mockGetDealDetail, mockListDeals } from "./dealsMock";

// Uses verified mock contract until dedicated /api/deals endpoint is published on backend
export async function fetchCreatorDeals({ simulateState } = {}) {
  return mockListDeals({ simulateState });
}

export async function fetchCreatorDealDetail(id, { simulateState } = {}) {
  return mockGetDealDetail(id, { simulateState });
}
