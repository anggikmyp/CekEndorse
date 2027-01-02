const MOCK_PRIVACY_SUMMARY = {
  role: "creator",
  profile: true,
  creatorProfile: true,
  categories: [
    { key: "offers", count: 7 },
    { key: "offer_links", count: 1 },
    { key: "offer_analyses", count: 6 },
    { key: "rate_cards", count: 1 },
    { key: "deals", count: 6 },
    { key: "messages", count: 9 },
    { key: "events", count: 5 },
    { key: "approvals", count: 7 },
    { key: "approval_events", count: 14 },
    { key: "agent_runs", count: 12 },
    { key: "agent_tool_calls", count: 24 },
    { key: "notifications", count: 4 },
    { key: "scheduled_jobs", count: 4 },
  ],
};

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getMockPrivacyDataSummary() {
  await delay(160);
  return {
    ...MOCK_PRIVACY_SUMMARY,
    categories: MOCK_PRIVACY_SUMMARY.categories.map((item) => ({ ...item })),
  };
}

export async function deleteMockAccount({ confirmation }) {
  await delay(420);
  if (confirmation !== "HAPUS AKUN SAYA") {
    throw new Error('Konfirmasi harus persis "HAPUS AKUN SAYA".');
  }

  try {
    const keysToClear = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith("cekendorse_")) {
        keysToClear.push(key);
      }
    }
    keysToClear.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore storage cleanup errors in restricted browser contexts
  }

  return {
    deleted: true,
    scheduledAt: new Date().toISOString(),
  };
}
