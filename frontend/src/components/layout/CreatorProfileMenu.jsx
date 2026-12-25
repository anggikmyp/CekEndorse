import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, X } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { CREATOR_SECONDARY_NAV } from "./creatorNavConfig";

/**
 * Mobile secondary navigation popover triggered from Creator Avatar (Deal, Agent Logs, Privacy, Logout).
 */
export function CreatorProfileMenu({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { profile, logout } = useAuth();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }

    function handleClickOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleLogout() {
    onClose();
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Menu Akun Creator"
      className="absolute right-0 top-12 z-50 w-64 rounded-[20px] border border-border-default bg-bg-surface p-2 shadow-obsidian lg:hidden"
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-border-default/70 mb-1">
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-bold text-fg-primary">
            {profile?.displayName || "Creator"}
          </p>
          <p className="truncate text-[11.5px] text-fg-muted">
            {profile?.creatorProfile?.primaryPlatform || "Creator Workspace"}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup menu"
          className="rounded-full p-1 text-fg-muted hover:bg-bg-subtle hover:text-fg-primary cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-0.5">
        {CREATOR_SECONDARY_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              to={item.to}
              onClick={onClose}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-fg-primary hover:bg-bg-subtle transition-colors"
            >
              <Icon className="h-4 w-4 text-fg-secondary" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="my-1 border-t border-border-default/70" />

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold text-status-destructive hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );
}
