import { NavLink, useNavigate } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { getInitials } from "@/features/dashboard/utils/dashboardMetrics";
import {
  CREATOR_PRIMARY_NAV,
  CREATOR_SECONDARY_NAV,
} from "./creatorNavConfig";

function RailLink({ item }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      title={item.label}
      aria-label={item.label}
      className={({ isActive }) =>
        `flex h-11 w-11 items-center justify-center rounded-full transition-all duration-150 ${
          isActive
            ? "bg-brand-primary text-white shadow-blue-cta"
            : "text-fg-secondary hover:bg-bg-subtle hover:text-fg-primary"
        }`
      }
    >
      <Icon className="h-[19px] w-[19px]" strokeWidth={1.9} aria-hidden="true" />
    </NavLink>
  );
}

/**
 * Desktop Floating Icon Rail for Creator Workspace (8 consistent icons + Logout + Avatar).
 */
export function CreatorDesktopRail() {
  const navigate = useNavigate();
  const { profile, logout } = useAuth();
  const initials = getInitials(profile?.displayName);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <aside
      aria-label="Navigasi Workspace Creator"
      className="hidden lg:flex py-5 pl-5 pr-1 shrink-0 sticky top-0 h-screen"
    >
      {/* Outer Sidebar Bento Wrapper with Shadow */}
      <div className="flex h-full flex-col items-center justify-between rounded-[28px] border border-white/90 bg-white/85 backdrop-blur-md px-2.5 py-5 shadow-[0_14px_34px_rgba(11,18,32,0.08),0_2px_8px_rgba(11,18,32,0.04)]">
        {/* Top Brand Logo + Wordmark */}
        <NavLink
          to="/creator/dashboard"
          className="flex flex-col items-center gap-1.5 group"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-brand-primary text-white shadow-blue-cta transition-transform group-hover:scale-105">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-bold tracking-tight text-fg-primary">
            CekEndorse
          </span>
        </NavLink>

        {/* Center Capsules: 5 Primary + 3 Secondary */}
        <nav className="flex flex-col items-center gap-4">
          <div className="flex flex-col items-center gap-1.5 rounded-full border border-border-default/70 bg-bg-surface p-1.5 shadow-bento">
            {CREATOR_PRIMARY_NAV.map((item) => (
              <RailLink key={item.id} item={item} />
            ))}
          </div>

          <div className="flex flex-col items-center gap-1.5 rounded-full border border-border-default/70 bg-bg-surface p-1.5 shadow-bento">
            {CREATOR_SECONDARY_NAV.map((item) => (
              <RailLink key={item.id} item={item} />
            ))}
          </div>
        </nav>

        {/* Bottom Capsule: Logout + Avatar */}
        <div className="flex flex-col items-center gap-2 rounded-full border border-border-default/70 bg-bg-surface p-1.5 shadow-bento">
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            aria-label="Keluar dari akun"
            className="flex h-10 w-10 items-center justify-center rounded-full text-fg-secondary hover:bg-red-50 hover:text-status-destructive transition-colors cursor-pointer"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
          </button>

          <NavLink
            to="/creator/privacy"
            title={profile?.displayName || "Profil Creator"}
            aria-label="Profil Creator"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-bg-bento-tint text-[13px] font-bold text-brand-primary hover:bg-blue-200/70 transition-colors"
          >
            {initials}
          </NavLink>
        </div>
      </div>
    </aside>
  );
}
