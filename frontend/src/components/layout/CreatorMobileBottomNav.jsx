import { NavLink } from "react-router-dom";
import { CREATOR_PRIMARY_NAV } from "./creatorNavConfig";

/**
 * Mobile Floating Bottom Pill Navigation (5 primary icons, per creator-dashboard.pdf).
 */
export function CreatorMobileBottomNav() {
  return (
    <nav
      aria-label="Navigasi Mobile Creator"
      className="fixed bottom-4 inset-x-4 z-40 mx-auto max-w-[400px] lg:hidden"
    >
      <div className="flex items-center justify-between rounded-full border border-border-default/70 bg-bg-surface/95 backdrop-blur-md px-2.5 py-2 shadow-bento">
        {CREATOR_PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.to}
              aria-label={item.label}
              title={item.label}
              className={({ isActive }) =>
                `flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full transition-all duration-150 ${
                  isActive
                    ? "bg-brand-primary text-white shadow-btn"
                    : "text-fg-secondary hover:bg-bg-subtle hover:text-fg-primary"
                }`
              }
            >
              <Icon className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
