import { ApiClientError } from "@/lib/apiClient";

const MOCK_SESSION_KEY = "cekendorse_mock_auth_session";
const MOCK_ACCOUNTS_KEY = "cekendorse_mock_accounts";

const DEMO_ACCOUNTS = [
  {
    email: "nadya@pratama.id",
    password: "password123",
    profile: {
      id: "00000000-0000-4000-8000-000000000101",
      displayName: "Nadya Pratama",
      role: "creator",
      status: "active",
      isDemo: true,
      createdAt: "2026-12-20T09:00:00.000Z",
      creatorProfile: {
        bio: "Lifestyle & coffee content creator",
        primaryPlatform: "Instagram",
        maxRevisionsDefault: 2,
        usageRightsPolicy: "30 hari organik",
      },
      brandProfile: null,
    },
  },
  {
    email: "partnership@kopisenja.id",
    password: "password123",
    profile: {
      id: "00000000-0000-4000-8000-000000000202",
      displayName: "Kopi Senja Nusantara",
      role: "brand",
      status: "active",
      isDemo: true,
      createdAt: "2026-12-20T09:00:00.000Z",
      creatorProfile: null,
      brandProfile: {
        brandName: "Kopi Senja Nusantara",
        contactEmail: "partnership@kopisenja.id",
        businessCategory: "Food & Beverage (F&B)",
        verificationStatus: "unverified",
      },
    },
  },
];

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function loadStoredAccounts() {
  try {
    const raw = localStorage.getItem(MOCK_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredAccount(account) {
  const accounts = loadStoredAccounts().filter(
    (item) => item.email !== account.email,
  );
  accounts.push(account);
  localStorage.setItem(MOCK_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function findAccountByEmail(email) {
  const normalized = email.trim().toLowerCase();
  const stored = loadStoredAccounts().find((a) => a.email === normalized);
  if (stored) return stored;
  return DEMO_ACCOUNTS.find((a) => a.email === normalized) || null;
}

export async function mockRegisterCreator(payload) {
  await delay(450);

  const normalized = payload.email.trim().toLowerCase();
  if (
    normalized === "terdaftar@cekendorse.id" ||
    findAccountByEmail(normalized)
  ) {
    throw new ApiClientError({
      code: "CONFLICT",
      message: "Email sudah terdaftar.",
      status: 409,
    });
  }

  const profile = {
    id: crypto.randomUUID ? crypto.randomUUID() : "mock-creator-id",
    displayName: payload.displayName.trim(),
    role: "creator",
    status: "active",
    isDemo: false,
    createdAt: new Date().toISOString(),
    creatorProfile: {
      bio: null,
      primaryPlatform: payload.primaryPlatform,
      maxRevisionsDefault: null,
      usageRightsPolicy: null,
    },
    brandProfile: null,
  };

  saveStoredAccount({
    email: normalized,
    password: payload.password,
    profile,
  });
  localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(profile));
  return { profile, requiresEmailConfirmation: false };
}

export async function mockRegisterBrand(payload) {
  await delay(450);

  const normalized = payload.email.trim().toLowerCase();
  if (
    normalized === "terdaftar@cekendorse.id" ||
    findAccountByEmail(normalized)
  ) {
    throw new ApiClientError({
      code: "CONFLICT",
      message: "Email sudah terdaftar.",
      status: 409,
    });
  }

  const profile = {
    id: crypto.randomUUID ? crypto.randomUUID() : "mock-brand-id",
    displayName: payload.brandName.trim(),
    role: "brand",
    status: "active",
    isDemo: false,
    createdAt: new Date().toISOString(),
    creatorProfile: null,
    brandProfile: {
      brandName: payload.brandName.trim(),
      contactEmail: payload.email.trim(),
      businessCategory: payload.businessCategory?.trim() || null,
      verificationStatus: "unverified",
    },
  };

  saveStoredAccount({
    email: normalized,
    password: payload.password,
    profile,
  });
  localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(profile));
  return { profile, requiresEmailConfirmation: false };
}

export async function mockLogin({ email, password }) {
  await delay(400);

  const normalized = email.trim().toLowerCase();
  if (normalized === "nonaktif@cekendorse.id") {
    throw new ApiClientError({
      code: "FORBIDDEN",
      message: "Akun Anda sedang dinonaktifkan.",
      status: 403,
    });
  }

  const account = findAccountByEmail(normalized);
  if (!account || !password || account.password !== password) {
    throw new ApiClientError({
      code: "UNAUTHORIZED",
      message: "Email atau kata sandi tidak sesuai. Periksa kembali data Anda.",
      status: 401,
    });
  }

  localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(account.profile));
  return { profile: account.profile };
}

export async function mockGetCurrentProfile() {
  const raw = localStorage.getItem(MOCK_SESSION_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function mockLogout() {
  localStorage.removeItem(MOCK_SESSION_KEY);
}

export async function mockRequestPasswordReset() {
  await delay(450);
  return { ok: true };
}

export async function mockUpdatePassword() {
  await delay(450);
  return { ok: true };
}
