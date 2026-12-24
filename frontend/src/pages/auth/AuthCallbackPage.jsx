import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { AuthShellLayout } from "@/features/auth/components/AuthShellLayout";
import { useAuth } from "@/features/auth/context/AuthContext";
import { getRoleHomePath } from "@/features/auth/services/authApi";

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { refreshProfile, profile, isAuthenticated, isInactiveAccount } = useAuth();
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        await refreshProfile();
      } catch {
        if (active) {
          setErrorMessage(
            "Tautan autentikasi tidak valid atau sudah kedaluwarsa. Silakan masuk kembali.",
          );
        }
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  useEffect(() => {
    if (isInactiveAccount) {
      navigate("/account-inactive", { replace: true });
      return;
    }
    if (isAuthenticated && profile?.role) {
      navigate(getRoleHomePath(profile.role), { replace: true });
    }
  }, [isAuthenticated, isInactiveAccount, profile, navigate]);

  return (
    <AuthShellLayout topActionLabel="Masuk" topActionTo="/login">
      <div className="w-full rounded-[28px] border border-border-default bg-bg-surface p-8 text-center shadow-bento space-y-4">
        {errorMessage ? (
          <>
            <InlineAlert
              tone="error"
              title="Verifikasi sesi gagal"
              message={errorMessage}
            />
            <Link to="/login" className="inline-block">
              <Button variant="primary">Kembali ke Halaman Masuk</Button>
            </Link>
          </>
        ) : (
          <div className="py-6 flex flex-col items-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-brand-primary" aria-hidden="true" />
            <p className="text-[15px] font-semibold text-fg-primary">
              Menyiapkan ruang kerja Anda...
            </p>
            <p className="text-[13px] text-fg-secondary">
              Sedang memverifikasi sesi dan peran akun dari server.
            </p>
          </div>
        )}
      </div>
    </AuthShellLayout>
  );
}
