import {
  Calculator,
  Calendar,
  Handshake,
  Inbox,
  LayoutGrid,
  Lock,
  ScrollText,
  ShieldCheck,
} from "lucide-react";

export const CREATOR_PRIMARY_NAV = [
  {
    id: "dashboard",
    label: "Dashboard",
    to: "/creator/dashboard",
    icon: LayoutGrid,
  },
  {
    id: "offers",
    label: "Daftar Tawaran",
    to: "/creator/offers",
    icon: Inbox,
  },
  {
    id: "pricing",
    label: "Rate Card & Kalkulator",
    to: "/creator/pricing",
    icon: Calculator,
  },
  {
    id: "schedule",
    label: "Jadwal & Pengingat (WIB)",
    to: "/creator/schedule",
    icon: Calendar,
  },
  {
    id: "approvals",
    label: "Approval Queue",
    to: "/creator/approvals",
    icon: ShieldCheck,
  },
];

export const CREATOR_SECONDARY_NAV = [
  {
    id: "deals",
    label: "Deal Saya",
    to: "/creator/deals",
    icon: Handshake,
  },
  {
    id: "agent-logs",
    label: "Agent Logs",
    to: "/creator/agent-logs",
    icon: ScrollText,
  },
  {
    id: "privacy",
    label: "Data Anda (Privasi)",
    to: "/creator/privacy",
    icon: Lock,
  },
];
