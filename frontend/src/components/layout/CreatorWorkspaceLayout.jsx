import { CreatorDesktopRail } from "./CreatorDesktopRail";
import { CreatorMobileBottomNav } from "./CreatorMobileBottomNav";

/**
 * Isolated Creator Workspace Shell:
 * - Desktop: Left Floating Icon Rail (8 icons + Logout + Avatar)
 * - Mobile: Floating Bottom Pill Navbar (5 primary icons)
 */
export function CreatorWorkspaceLayout({ children }) {
  return (
    <div className="min-h-screen w-full bg-[linear-gradient(180deg,#F8FAFC_0%,#E8F1FD_32%,#D5E6FC_70%,#C6DDFB_100%)] text-fg-primary">
      <div className="flex min-h-screen w-full">
        <CreatorDesktopRail />

        <main className="min-w-0 flex-1 flex flex-col px-4 pt-5 pb-28 sm:px-6 lg:px-7 lg:py-5">
          {children}
        </main>
      </div>

      <CreatorMobileBottomNav />
    </div>
  );
}
