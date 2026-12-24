import { ApiClientError } from "@/lib/apiClient";

const MOCK_SESSION_KEY = "cekendorse_mock_auth_session";

const MOCK_PROFILES = {
  creator: {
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
  brand: {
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
      verificationStatus: "unverified",
    },
  },
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockRegisterCreator(payload) {
  await delay(450);

  if (payload.email.toLowerCase() === "terdaftar@cekendorse.id") {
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

  sessionStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(profile));
  return { profile, requiresEmailConfirmation: false };
}

export async function mockRegisterBrand(payload) {
  await delay(450);

  if (payload.email.toLowerCase() === "terdaftar@cekendorse.id") {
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

  sessionStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(profile));
  return { profile, requiresEmailConfirmation: false };
}

export async function mockLogin({ email, password }) {
  await delay(400);

  if (!password || password === "salah123") {
    throw new ApiClientError({
      code: "UNAUTHORIZED",
      message: "Email atau kata sandi tidak sesuai. Periksa kembali data Anda.",
      status: 401,
    });
  }

  const normalized = email.trim().toLowerCase();
  if (normalized === "nonaktif@cekendorse.id") {
    throw new ApiClientError({
      code: "FORBIDDEN",
      message: "Akun Anda sedang dinonaktifkan.",
      status: 403,
    });
  }

  const profile = normalized.includes("brand") || normalized.includes("kopi")
    ? { ...MOCK_PROFILES.brand, brandProfile: { ...MOCK_PROFILES.brand.brandProfile, contactEmail: normalized } }
    : { ...MOCK_PROFILES.creator };

  sessionStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(profile));
  return { profile };
}

export async function mockGetCurrentProfile() {
  const raw = sessionStorage.getItem(MOCK_SESSION_KEY);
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
  sessionStorage.removeItem(MOCK_SESSION_KEY);
}
