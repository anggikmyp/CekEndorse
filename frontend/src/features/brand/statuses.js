import { createElement } from "react";
import { Ban } from "lucide-react";

// Ikon hasil ekspor dari Figma (folder public/icons)
const figmaIcon = (file) => () =>
  createElement("img", { src: `/icons/${file}.png`, alt: "", width: 18, height: 18 });
const NegoIcon = figmaIcon("WBR1");
const WaitingIcon = figmaIcon("WBR2");
const DoneIcon = figmaIcon("WBR3");

export const statuses = {
  submitted: ["Menunggu Kreator", "bg-blue-50 text-blue-700", WaitingIcon],
  under_review: ["Sedang Ditinjau", "bg-blue-50 text-blue-700", WaitingIcon],
  replied: ["Balasan Masuk", "bg-amber-100 text-amber-800", NegoIcon],
  negotiating: ["Balasan Nego Masuk", "bg-amber-100 text-amber-800", NegoIcon],
  accepted: ["Disetujui", "bg-emerald-50 text-emerald-700", DoneIcon],
  deal_active: ["Deal Berjalan", "bg-emerald-50 text-emerald-700", DoneIcon],
  completed: ["Selesai (Ditutup)", "bg-emerald-50 text-emerald-700", DoneIcon],
  rejected: ["Ditolak", "bg-red-50 text-red-700", Ban],
  cancelled: ["Dibatalkan", "bg-slate-100 text-slate-600", Ban],
};