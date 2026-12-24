import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

/**
 * Shared Atmospheric Sky canvas & Bento shell for Auth pages (/login, /register, etc.).
 */
export function AuthShellLayout({
  topActionLabel,
  topActionTo,
  topActionTone = "primary",
  children,
  aside = null,
}) {
  return (
    <div className="min-h-screen w-full bg-[linear-gradient(180deg,#F8FAFC_0%,#E6EEF9_58%,#CFE2FC_100%)] text-fg-primary flex flex-col">
      {/* Mobile / Compact Topbar (hidden on lg when split/centered card takes over) */}
      <header className="flex items-center justify-between px-5 pt-5 pb-3 lg:hidden">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-brand-primary text-white shadow-blue-cta">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-[17px] font-bold tracking-tight text-fg-primary">
            CekEndorse
          </span>
        </Link>

        {topActionLabel && topActionTo && (
          <Link
            to={topActionTo}
            className={`inline-flex items-center justify-center rounded-full border border-border-default bg-bg-surface px-4 py-1.5 text-[13px] font-semibold transition-colors hover:bg-slate-50 ${
              topActionTone === "primary" ? "text-brand-primary" : "text-fg-primary"
            }`}
          >
            {topActionLabel}
          </Link>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center px-4 pb-8 pt-2 lg:px-10 lg:py-7">
        {aside ? (
          <div className="w-full max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-10">
            <section className="lg:col-span-7 w-full flex">{children}</section>
            <aside className="hidden lg:flex lg:col-span-5 items-center justify-center">
              {aside}
            </aside>
          </div>
        ) : (
          <section className="w-full max-w-[840px] flex">{children}</section>
        )}
      </main>
    </div>
  );
}
