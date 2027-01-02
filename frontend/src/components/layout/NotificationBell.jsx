import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Inbox,
  ShieldCheck,
} from "lucide-react";

const READ_STORAGE_KEY = "cekendorse_read_notifications_v1";
const SYNC_EVENT = "cekendorse-notifications-updated";

const SEED_NOTIFICATIONS = [
  {
    id: "notif-apr-091",
    category: "approval",
    title: "Balasan ke GlowNusa Skincare menunggu persetujuan",
    description:
      "Usulan tarif Rp 8.100.000 dan jadwal 29 Des siap Anda tinjau sebelum dikirim.",
    timeLabel: "Baru saja · 09:15 WIB",
    to: "/creator/approvals/APR-2026-091",
    defaultUnread: true,
  },
  {
    id: "notif-offer-nusawear",
    category: "offer",
    title: "Tawaran baru masuk dari NusaWear Studio",
    description:
      "1 TikTok + Whitelisting masuk lewat tautan pribadi Anda dan belum diperiksa.",
    timeLabel: "Hari ini · 08:00 WIB",
    to: "/creator/offers/offer-nusawear",
    defaultUnread: true,
  },
  {
    id: "notif-risk-glownusa",
    category: "risk",
    title: "Perlu perhatian pada tawaran GlowNusa Skincare",
    description:
      "Terdapat permintaan hak pakai selamanya dan jadwal tayang bentrok pada 26 Des.",
    timeLabel: "Hari ini · 07:45 WIB",
    to: "/creator/offers/offer-glownusa",
    defaultUnread: true,
  },
  {
    id: "notif-rem-loka",
    category: "reminder",
    title: "Pengingat besok: Upload Draft IG Reels",
    description:
      "Loka Coffee Roasters · Rabu, 23 Des 2026 pukul 14:00 WIB.",
    timeLabel: "Pengingat · Besok",
    to: "/creator/schedule/reminders",
    defaultUnread: false,
  },
  {
    id: "notif-deal-loka",
    category: "deal",
    title: "Kerja sama Loka Coffee Roasters disepakati",
    description:
      "1 IG Reels Review (Rp 3.200.000) terjadwal tayang pada 24 Des 2026.",
    timeLabel: "19 Des · 11:00 WIB",
    to: "/creator/deals",
    defaultUnread: false,
  },
];

const CATEGORY_STYLE = {
  approval: {
    icon: ShieldCheck,
    iconWrap: "bg-blue-50 text-brand-primary",
  },
  offer: {
    icon: Inbox,
    iconWrap: "bg-indigo-50 text-indigo-600",
  },
  risk: {
    icon: AlertTriangle,
    iconWrap: "bg-red-50 text-red-600",
  },
  reminder: {
    icon: CalendarClock,
    iconWrap: "bg-amber-50 text-amber-600",
  },
  deal: {
    icon: CheckCircle2,
    iconWrap: "bg-emerald-50 text-emerald-600",
  },
};

function loadReadIds() {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) {
      return SEED_NOTIFICATIONS.filter((n) => !n.defaultUnread).map(
        (n) => n.id,
      );
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveReadIds(ids) {
  try {
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

/**
 * Reusable Creator Header Notification Bell + Compact Popover Box.
 * Displays incoming offers, pending approvals, risk alerts, and upcoming reminders.
 */
export function NotificationBell({
  showDotOverride,
  className = "",
  buttonClassName = "",
}) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => loadReadIds());

  useEffect(() => {
    const handleSync = () => setReadIds(loadReadIds());
    window.addEventListener(SYNC_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(SYNC_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleClickOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const unreadSet = useMemo(() => {
    const readSet = new Set(readIds);
    return new Set(
      SEED_NOTIFICATIONS.filter((item) => !readSet.has(item.id)).map(
        (item) => item.id,
      ),
    );
  }, [readIds]);

  const unreadCount = unreadSet.size;
  const hasUnreadIndicator =
    unreadCount > 0 || (showDotOverride === true && unreadCount > 0);

  function markAsRead(id) {
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    setReadIds(next);
    saveReadIds(next);
  }

  function markAllAsRead() {
    const allIds = SEED_NOTIFICATIONS.map((item) => item.id);
    setReadIds(allIds);
    saveReadIds(allIds);
  }

  function handleSelectNotification(item) {
    markAsRead(item.id);
    setIsOpen(false);
    navigate(item.to);
  }

  return (
    <div ref={containerRef} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Notifikasi"
        aria-label={
          unreadCount > 0
            ? `Notifikasi (${unreadCount} belum dibaca)`
            : "Notifikasi"
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition-colors hover:bg-blue-50/70 cursor-pointer ${
          isOpen ? "bg-blue-50/80 ring-2 ring-brand-primary/20" : ""
        } ${buttonClassName}`}
      >
        <Bell
          className="h-[19px] w-[19px]"
          strokeWidth={2}
          aria-hidden="true"
        />
        {hasUnreadIndicator && (
          <span
            aria-hidden="true"
            className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand-primary ring-2 ring-bg-surface"
          />
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Daftar notifikasi masuk"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[336px] sm:w-[368px] overflow-hidden rounded-3xl border border-border-default/70 bg-bg-surface shadow-modal origin-top-right"
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between gap-3 border-b border-border-default/60 px-4.5 py-3.5">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[14.5px] font-bold tracking-[-0.01em] text-fg-primary">
                Notifikasi
              </h2>
              {unreadCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-primary/10 px-1.5 text-[11px] font-bold text-brand-primary tabular-nums">
                  {unreadCount} baru
                </span>
              )}
            </div>

            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tandai dibaca
              </button>
            ) : (
              <span className="text-[11.5px] font-medium text-fg-muted">
                Semua terbaca
              </span>
            )}
          </div>

          {/* Notification Items List */}
          <div className="max-h-[340px] divide-y divide-border-default/50 overflow-y-auto">
            {SEED_NOTIFICATIONS.map((item) => {
              const isUnread = unreadSet.has(item.id);
              const meta =
                CATEGORY_STYLE[item.category] || CATEGORY_STYLE.approval;
              const Icon = meta.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNotification(item)}
                  className={`flex w-full items-start gap-3 px-4.5 py-3.5 text-left transition-colors cursor-pointer ${
                    isUnread
                      ? "bg-blue-50/40 hover:bg-blue-50/75"
                      : "bg-bg-surface hover:bg-bg-subtle/70"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-2xl ${meta.iconWrap}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-[13px] leading-snug ${
                          isUnread
                            ? "font-semibold text-fg-primary"
                            : "font-medium text-fg-secondary"
                        }`}
                      >
                        {item.title}
                      </p>
                      {isUnread && (
                        <span
                          aria-label="Belum dibaca"
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-primary"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-fg-muted line-clamp-2">
                      {item.description}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-fg-muted/85">
                      {item.timeLabel}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Popover Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-border-default/60 bg-bg-subtle/50 px-4.5 py-2.5">
            <Link
              to="/creator/approvals"
              onClick={() => setIsOpen(false)}
              className="text-[12px] font-semibold text-brand-primary transition-colors hover:text-brand-primary-hover"
            >
              Lihat Persetujuan
            </Link>
            <Link
              to="/creator/schedule/reminders"
              onClick={() => setIsOpen(false)}
              className="text-[12px] font-semibold text-fg-secondary transition-colors hover:text-brand-primary"
            >
              Buka Pengingat
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
