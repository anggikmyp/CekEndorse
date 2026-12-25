import { apiRequest, ApiClientError } from "@/lib/apiClient";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  mockGetCurrentProfile,
  mockLogin,
  mockLogout,
  mockRegisterBrand,
  mockRegisterCreator,
  mockRequestPasswordReset,
  mockUpdatePassword,
} from "./authMock";

export const USE_MOCK_AUTH = import.meta.env.VITE_USE_MOCK_API === "true";

export function getRoleHomePath(role) {
  switch (role) {
    case "creator":
      return "/creator/dashboard";
    case "brand":
      return "/brand/dashboard";
    case "admin":
      return "/admin/accounts";
    default:
      return "/login";
  }
}

function assertSupabaseReady() {
  if (!isSupabaseConfigured || !supabase) {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message:
        "Konfigurasi Supabase Auth belum diisi di frontend/.env.local (atau aktifkan VITE_USE_MOCK_API=true untuk mode mock).",
      status: 503,
    });
  }
}

export async function fetchCurrentProfile(accessToken) {
  if (USE_MOCK_AUTH) {
    return mockGetCurrentProfile();
  }

  const token =
    accessToken || (await supabase?.auth.getSession())?.data?.session?.access_token;

  if (!token) {
    return null;
  }

  const res = await apiRequest("/api/me", {
    method: "GET",
    accessToken: token,
  });

  return res.data;
}

export async function registerCreatorAccount({
  displayName,
  email,
  password,
  primaryPlatform,
}) {
  const cleanPayload = {
    displayName: displayName.trim(),
    email: email.trim(),
    password,
    primaryPlatform: primaryPlatform.trim(),
  };

  if (USE_MOCK_AUTH) {
    return mockRegisterCreator(cleanPayload);
  }

  const res = await apiRequest("/api/auth/register/creator", {
    method: "POST",
    body: cleanPayload,
  });

  if (!isSupabaseConfigured || !supabase) {
    return { profile: res.data, requiresEmailConfirmation: true };
  }

  const { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({
      email: cleanPayload.email,
      password: cleanPayload.password,
    });

  if (signInError || !signInData.session?.access_token) {
    return { profile: res.data, requiresEmailConfirmation: true };
  }

  const profile = await fetchCurrentProfile(signInData.session.access_token);
  return { profile, requiresEmailConfirmation: false };
}

export async function registerBrandAccount({
  brandName,
  email,
  password,
  businessCategory,
}) {
  if (USE_MOCK_AUTH) {
    return mockRegisterBrand({
      brandName: brandName.trim(),
      email: email.trim(),
      password,
      businessCategory: businessCategory?.trim() || "",
    });
  }

  // NOTE: backend registerBrandSchema currently uses .strict() with only
  // { brandName, email, password }. Once backend adds `businessCategory` to
  // registerBrandSchema & brand_profiles, include it in cleanPayload below.
  const cleanPayload = {
    brandName: brandName.trim(),
    email: email.trim(),
    password,
  };

  const res = await apiRequest("/api/auth/register/brand", {
    method: "POST",
    body: cleanPayload,
  });

  if (!isSupabaseConfigured || !supabase) {
    return { profile: res.data, requiresEmailConfirmation: true };
  }

  const { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({
      email: cleanPayload.email,
      password: cleanPayload.password,
    });

  if (signInError || !signInData.session?.access_token) {
    return { profile: res.data, requiresEmailConfirmation: true };
  }

  const profile = await fetchCurrentProfile(signInData.session.access_token);
  return { profile, requiresEmailConfirmation: false };
}

export async function loginWithPassword({ email, password }) {
  if (USE_MOCK_AUTH) {
    return mockLogin({ email, password });
  }

  assertSupabaseReady();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.session?.access_token) {
    throw new ApiClientError({
      code: "UNAUTHORIZED",
      message: "Email atau kata sandi tidak sesuai. Periksa kembali data Anda.",
      status: 401,
    });
  }

  try {
    const profile = await fetchCurrentProfile(data.session.access_token);
    return { profile };
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    throw err;
  }
}

export async function logoutSession() {
  if (USE_MOCK_AUTH) {
    await mockLogout();
    return;
  }

  if (supabase) {
    await supabase.auth.signOut();
  }
}

export async function requestPasswordReset(email) {
  if (USE_MOCK_AUTH) {
    return mockRequestPasswordReset(email);
  }

  assertSupabaseReady();

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });

  if (error) {
    throw new ApiClientError({
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal mengirim tautan reset kata sandi. Silakan coba beberapa saat lagi.",
      status: 503,
    });
  }

  return { ok: true };
}

export async function updatePassword(newPassword) {
  if (USE_MOCK_AUTH) {
    return mockUpdatePassword(newPassword);
  }

  assertSupabaseReady();

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new ApiClientError({
      code: "UNAUTHORIZED",
      message:
        "Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.",
      status: 401,
    });
  }

  return { ok: true };
}
