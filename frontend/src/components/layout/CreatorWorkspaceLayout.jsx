import { useLocation } from "react-router-dom";
import { CreatorDesktopRail } from "./CreatorDesktopRail";
import { CreatorMobileBottomNav } from "./CreatorMobileBottomNav";

/**
 * Isolated Creator Workspace Shell:
 * - Desktop: Left Floating Icon Rail (8 icons + Logout + Avatar)
 * - Mobile: Floating Bottom Pill Navbar (5 primary icons)
 * - Keyed page-fade-enter wrapper inside <main> smoothly animates cards on every route switch
 */
export function CreatorWorkspaceLayout({
  children,
  lockViewportHeight = false,
}) {
  const { pathname } = useLocation();

  return (
    <div
      className={`min-h-screen w-full text-fg-primary ${
        lockViewportHeight ? "workspace-lock-shell" : ""
      }`}
    >
      <div
        className={`flex min-h-screen w-full ${
          lockViewportHeight ? "workspace-lock-inner" : ""
        }`}
      >
        <CreatorDesktopRail />

        <main
          className={`min-w-0 flex-1 flex flex-col px-4 pt-5 pb-28 sm:px-6 lg:px-7 lg:py-4 ${
            lockViewportHeight ? "workspace-lock-main" : ""
          }`}
        >
          <div
            key={pathname}
            className="page-fade-enter flex-1 flex flex-col min-h-0"
          >
            {children}
          </div>
        </main>
      </div>

      <CreatorMobileBottomNav />
    </div>
  );
}
