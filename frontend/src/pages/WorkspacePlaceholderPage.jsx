import { useNavigate } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAuth } from "@/features/auth/context/AuthContext";

export function WorkspacePlaceholderPage({ title, subtitle }) {
  const navigate = useNavigate();
  const { profile, logout } = useAuth();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-bg-canvas p-6 sm:p-10 text-fg-primary">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-border-default bg-bg-surface px-6 py-4 shadow-bento">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-brand-primary text-white shadow-blue-cta">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[16px] font-bold text-fg-primary">
                Halo, {profile?.displayName || "Pengguna"}!
              </p>
              <p className="text-[13px] text-fg-secondary">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {profile?.role === "brand" && (
              <StatusBadge tone="warning" label="Belum diverifikasi" />
            )}
            {profile?.role === "creator" && (
              <StatusBadge
                tone="success"
                label={
                  profile.creatorProfile?.primaryPlatform
                    ? `Creator · ${profile.creatorProfile.primaryPlatform}`
                    : "Creator (Aktif)"
                }
              />
            )}
            {profile?.role === "admin" && (
              <StatusBadge tone="info" label="Admin Provisioned" />
            )}

            <Button
              variant="white"
              size="sm"
              leftIcon={LogOut}
              onClick={handleLogout}
            >
              Keluar
            </Button>
          </div>
        </header>

        <div className="rounded-[24px] border border-border-default bg-bg-surface p-8 shadow-bento space-y-2">
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-fg-primary">
            {title}
          </h1>
          <p className="text-[14px] text-fg-secondary leading-6">
            Autentikasi dan isolasi peran berhasil diverifikasi oleh{" "}
            <code className="font-mono text-[13px] text-brand-primary">GET /api/me</code>.
            Modul fitur ruang kerja ini akan dibangun pada phase berikutnya.
          </p>
        </div>
      </div>
    </div>
  );
}
