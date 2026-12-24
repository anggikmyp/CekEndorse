import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ApiClientError } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";
import {
  fetchCurrentProfile,
  loginWithPassword,
  logoutSession,
  registerBrandAccount,
  registerCreatorAccount,
  USE_MOCK_AUTH,
} from "../services/authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isInactiveAccount, setIsInactiveAccount] = useState(false);

  const loadSession = useCallback(async () => {
    setIsInitializing(true);
    try {
      const loadedProfile = await fetchCurrentProfile();
      setProfile(loadedProfile);
      setIsInactiveAccount(false);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 403) {
        setProfile(null);
        setIsInactiveAccount(true);
      } else {
        setProfile(null);
        setIsInactiveAccount(false);
      }
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchCurrentProfile()
      .then((loadedProfile) => {
        if (!active) return;
        setProfile(loadedProfile);
        setIsInactiveAccount(false);
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiClientError && error.status === 403) {
          setProfile(null);
          setIsInactiveAccount(true);
        } else {
          setProfile(null);
          setIsInactiveAccount(false);
        }
      })
      .finally(() => {
        if (active) {
          setIsInitializing(false);
        }
      });

    if (USE_MOCK_AUTH || !supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setProfile(null);
        setIsInactiveAccount(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const registerCreator = useCallback(async (payload) => {
    const result = await registerCreatorAccount(payload);
    if (!result.requiresEmailConfirmation && result.profile) {
      setProfile(result.profile);
      setIsInactiveAccount(false);
    }
    return result;
  }, []);

  const registerBrand = useCallback(async (payload) => {
    const result = await registerBrandAccount(payload);
    if (!result.requiresEmailConfirmation && result.profile) {
      setProfile(result.profile);
      setIsInactiveAccount(false);
    }
    return result;
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      const result = await loginWithPassword(credentials);
      setProfile(result.profile);
      setIsInactiveAccount(false);
      return result;
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 403) {
        setProfile(null);
        setIsInactiveAccount(true);
      }
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    await logoutSession();
    setProfile(null);
    setIsInactiveAccount(false);
  }, []);

  const value = {
    profile,
    isAuthenticated: Boolean(profile),
    isInitializing,
    isInactiveAccount,
    registerCreator,
    registerBrand,
    login,
    logout,
    refreshProfile: loadSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }
  return ctx;
}
