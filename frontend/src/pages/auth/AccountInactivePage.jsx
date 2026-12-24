import { useNavigate } from "react-router-dom";
import { LogOut, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AuthShellLayout } from "@/features/auth/components/AuthShellLayout";
import { useAuth } from "@/features/auth/context/AuthContext";

export function AccountInactivePage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <AuthShellLayout topActionLabel="Masuk" topActionTo="/login">
      <div className="w-full rounded-[28px] bg-bg-obsidian p-8 sm:p-10 text-white shadow-obsidian space-y-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-bg-obsidian-elevated text-amber-400">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-[24px] font-bold tracking-[-0.02em]">
            Akun Anda Sedang Dinonaktifkan
          </h1>
          <p className="text-[14px] text-slate-300 leading-6">
            Akses ke ruang kerja CekEndorse sementara dihentikan untuk akun ini.
            Hubungi administrator jika Anda merasa ini adalah kekeliruan.
          </p>
        </div>

        <div className="pt-2">
          <Button
            variant="white"
            leftIcon={LogOut}
            onClick={handleLogout}
          >
            Keluar dari Akun
          </Button>
        </div>
      </div>
    </AuthShellLayout>
  );
}
