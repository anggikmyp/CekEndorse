import { NavLink } from "react-router-dom";
import { Inbox, LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";

const linkClass = ({ isActive }) => `rounded-full p-3 ${isActive ? "bg-blue-600 text-white" : "text-slate-500"}`;

export function BrandNav() {
  const { profile, logout } = useAuth();
  const initials = (profile?.displayName || "B").split(" ").slice(0, 2).map((word) => word[0]).join("");

  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-center gap-6 bg-white p-3 lg:inset-y-0 lg:right-auto lg:w-28 lg:flex-col lg:items-center lg:justify-between lg:bg-transparent lg:py-8">
      <div className="hidden flex-col items-center gap-1 lg:flex">
        <span className="rounded-xl bg-blue-600 p-2 text-white"><ShieldCheck size={22} /></span>
        <strong className="text-xs">CekEndorse</strong>
        <span className="rounded-full bg-amber-100 px-2 text-[10px] font-bold text-amber-700">BRAND</span>
      </div>
      <div className="flex gap-3 rounded-full bg-white p-2 lg:flex-col">
        <NavLink to="/brand/dashboard" aria-label="Dashboard" className={linkClass}><LayoutDashboard size={20} /></NavLink>
        <NavLink to="/brand/offers" aria-label="Daftar tawaran" className={linkClass}><Inbox size={20} /></NavLink>
      </div>
      <div className="flex items-center gap-2 rounded-full bg-white p-2 lg:flex-col">
        <button type="button" onClick={logout} aria-label="Keluar" className="p-2 text-slate-500"><LogOut size={20} /></button>
        <span className="grid size-10 place-items-center rounded-full bg-amber-100 text-xs font-bold text-amber-700">{initials}</span>
      </div>
    </nav>
  );
}
