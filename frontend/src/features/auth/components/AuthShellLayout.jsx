/**
 * Shared Atmospheric Sky canvas & Bento shell for Auth pages (/login, /register, etc.).
 * Mobile: clean full-bleed white layout with centered form and no top logo bar.
 * Desktop (lg+): Atmospheric Sky gradient with Bento card layout.
 */
export function AuthShellLayout({ children, aside = null }) {
  return (
    <div className="min-h-screen w-full bg-[linear-gradient(180deg,#F8FAFC_0%,#E6EEF9_58%,#CFE2FC_100%)] text-fg-primary flex flex-col">
      <main className="flex-1 flex items-center justify-center px-6 py-10 lg:px-10 lg:py-7">
        {aside ? (
          <div className="w-full max-w-[360px] lg:max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 items-stretch gap-6 lg:gap-10">
            <section className="lg:col-span-7 w-full flex">{children}</section>
            <aside className="hidden lg:flex lg:col-span-5 items-center justify-center">
              {aside}
            </aside>
          </div>
        ) : (
          <section className="w-full max-w-[360px] lg:max-w-[840px] flex">
            {children}
          </section>
        )}
      </main>
    </div>
  );
}
