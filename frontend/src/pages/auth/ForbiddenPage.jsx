import { Link } from "react-router-dom";
import { ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AuthShellLayout } from "@/features/auth/components/AuthShellLayout";
import { useAuth } from "@/features/auth/context/AuthContext";
import { getRoleHomePath } from "@/features/auth/services/authApi";

export function ForbiddenPage() {
  const { profile } = useAuth();
  const homePath = profile?.role ? getRoleHomePath(profile.role) : "/login";

  return (
    <AuthShellLayout>
      <div className="w-full rounded-[28px] bg-bg-obsidian p-8 sm:p-10 text-white shadow-obsidian space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-bg-obsidian-elevated text-accent-rail-active">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="rounded-full bg-bg-obsidian-elevated px-3 py-1 font-mono text-[12px] text-accent-rail-active">
            403 Forbidden
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-[24px] font-bold tracking-[-0.02em]">
            Akses Ruang Kerja Terisolasi
          </h1>
          <p className="text-[14px] text-slate-300 leading-6">
            Peran akun Anda tidak memiliki izin untuk membuka halaman ini.
            Setiap ruang kerja Creator, Brand, dan Admin terisolasi penuh.
          </p>
        </div>

        <div className="pt-2">
          <Link to={homePath}>
            <Button variant="white" leftIcon={ArrowLeft}>
              Kembali ke Ruang Kerja Saya
            </Button>
          </Link>
        </div>
      </div>
    </AuthShellLayout>
  );
}
