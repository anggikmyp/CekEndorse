const ROLES = [
  {
    id: "creator",
    title: "Creator (Aktif)",
    description: "Tinjau tawaran, risiko & approval gate",
  },
  {
    id: "brand",
    title: "Brand (Belum diverifikasi)",
    description: "Pantau tawaran & respons balasan resmi",
  },
];

/**
 * Role Selector Cards for public self-registration.
 * Strictly allows Creator or Brand only (never Admin).
 */
export function RoleSelectorCards({ selectedRole, onSelectRole, disabled = false }) {
  return (
    <div
      role="radiogroup"
      aria-label="Pilih peran akun"
      className="grid grid-cols-1 lg:grid-cols-2 gap-3"
    >
      {ROLES.map((role) => {
        const isActive = selectedRole === role.id;

        return (
          <button
            key={role.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            disabled={disabled}
            onClick={() => onSelectRole(role.id)}
            className={`w-full rounded-2xl px-4 py-3 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 disabled:cursor-not-allowed disabled:opacity-60 ${
              isActive
                ? "bg-[linear-gradient(180deg,#2563EB_0%,#3B82F6_100%)] text-white shadow-blue-cta border border-transparent"
                : "bg-bg-subtle text-fg-primary border border-border-default hover:border-slate-300 hover:bg-slate-100/70"
            }`}
          >
            <p
              className={`text-[13.5px] font-bold leading-5 truncate ${
                isActive ? "text-white" : "text-fg-primary"
              }`}
            >
              {role.title}
            </p>
            <p
              className={`mt-0.5 text-[11px] leading-4 tracking-[-0.01em] whitespace-nowrap truncate ${
                isActive ? "text-white/90" : "text-fg-muted"
              }`}
            >
              {role.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
