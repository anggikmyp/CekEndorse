const ROLES = [
  {
    id: "creator",
    title: "Creator",
    description: "Kelola & cek tawaran endorse",
  },
  {
    id: "brand",
    title: "Brand",
    description: "Kirim & pantau tawaran endorse",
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
      className="grid grid-cols-2 gap-2 lg:gap-3"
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
            className={`w-full rounded-[14px] lg:rounded-2xl px-2.5 py-2.5 lg:px-4 lg:py-3.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 disabled:cursor-not-allowed disabled:opacity-60 ${
              isActive
                ? "bg-[linear-gradient(180deg,#2563EB_0%,#3B82F6_100%)] text-white shadow-blue-cta"
                : "bg-white/85 hover:bg-white lg:bg-[#F1F5F9] lg:hover:bg-[#EAEFF5] text-fg-primary"
            }`}
          >
            <p
              className={`text-[11.5px] sm:text-[12.5px] lg:text-[13.5px] font-bold leading-4 lg:leading-5 truncate ${
                isActive ? "text-white" : "text-fg-primary"
              }`}
            >
              {role.title}
            </p>
            <p
              className={`mt-0.5 text-[9.5px] sm:text-[10.5px] lg:text-[11px] leading-3.5 lg:leading-4 tracking-[-0.01em] whitespace-nowrap truncate ${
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
