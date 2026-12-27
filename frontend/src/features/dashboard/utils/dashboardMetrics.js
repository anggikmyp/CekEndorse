export function getFirstName(displayName) {
  const trimmed = (displayName || "").trim();
  if (!trimmed) return "Kreator";
  return trimmed.split(/\s+/)[0];
}

export function getInitials(name) {
  const parts = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "CR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function formatRupiah(amount) {
  if (typeof amount !== "number" || Number.isNaN(amount)) {
    return "Tidak ditemukan";
  }
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(amount))}`;
}

export function formatRupiahCompact(amount) {
  if (typeof amount !== "number" || Number.isNaN(amount) || amount <= 0) {
    return "Rp 0";
  }
  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000;
    const formatted = jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace(".", ",");
    return `Rp ${formatted} jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)} rb`;
  }
  return formatRupiah(amount);
}

/**
 * Normalizes live backend responses (/api/offers, /api/approvals, /api/events)
 * into the Creator Dashboard view model.
 */
export function buildDashboardFromLiveData({ offers = [], approvals = [], events = [] }) {
  const totalOffers = offers.length;
  const pendingApprovals = approvals.filter(
    (item) => item.status === "awaiting_approval" || item.status === "pending",
  ).length;

  let safeCount = 0;
  let highRiskCount = 0;
  let evaluatedCount = 0;
  let potentialDealValue = 0;

  const queueItems = offers.slice(0, 6).map((offer) => {
    const brandName = offer.brandName || offer.extractedData?.brandName || "Brand Tidak Ditemukan";
    const budget =
      typeof offer.extractedData?.budget === "number"
        ? offer.extractedData.budget
        : typeof offer.budget === "number"
          ? offer.budget
          : null;

    const riskLevel = offer.riskLevel || offer.analysis?.riskLevel || null;
    if (riskLevel === "high") {
      highRiskCount += 1;
    } else if (riskLevel === "low" || riskLevel === "medium") {
      safeCount += 1;
      if (budget) potentialDealValue += budget;
    }

    if (offer.analysisStatus === "succeeded" || riskLevel) {
      evaluatedCount += 1;
    }

    const isHighRisk = riskLevel === "high";
    const isDealActive = offer.status === "deal_active" || offer.status === "accepted";
    const isAwaitingApproval = offer.status === "under_review" || offer.status === "replied";

    let statusLabel = "Tawaran Baru";
    let mobileStatusLabel = "Baru";
    let statusTone = "info";
    let progressLabel = "Tahap: 1/5";
    let progressFilled = 2;
    let progressTotal = 7;
    let progressColor = "blue";

    if (isHighRisk) {
      statusLabel = "Indikasi Risiko Tinggi";
      mobileStatusLabel = "Risiko Tinggi";
      statusTone = "destructive";
      progressLabel = "Risiko: 2/6";
      progressFilled = 5;
      progressColor = "red";
    } else if (isDealActive) {
      statusLabel = "Deal Aktif";
      mobileStatusLabel = "Deal Aktif";
      statusTone = "success";
      progressLabel = "Tahap: 5/5";
      progressFilled = 7;
      progressColor = "green";
    } else if (isAwaitingApproval) {
      statusLabel = "Menunggu Approval";
      mobileStatusLabel = "Pending";
      statusTone = "warning";
      progressLabel = "Tahap: 4/5";
      progressFilled = 5;
      progressColor = "blue";
    }

    return {
      id: offer.id,
      initials: getInitials(brandName),
      title: offer.title || `${brandName} · ${offer.source || "Tawaran"}`,
      mobileTitle: brandName,
      subtitle: budget
        ? `Estimasi ${formatRupiah(budget)} · ${offer.status || "Baru"}`
        : "Menunggu analisis ekstraksi & risiko",
      mobileSubtitle: budget ? `${formatRupiah(budget)} · Belum dikirim` : "Menunggu analisis",
      progressLabel,
      progressFilled,
      progressTotal,
      progressColor,
      statusLabel,
      mobileStatusLabel,
      statusTone,
    };
  });

  const maxSlots = 8;
  const activeSlots = Math.min(maxSlots, events.length);
  const now = new Date();
  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now);
  const dealProjects = offers
    .filter((o) => Number(o.budgetAmount ?? o.budget ?? 0) > 0)
    .slice(0, 8)
    .map((o, idx) => {
      const d = o.createdAt ? new Date(o.createdAt) : now;
      const dateLabel = !Number.isNaN(d.getTime())
        ? new Intl.DateTimeFormat("id-ID", {
            day: "2-digit",
            month: "short",
            timeZone: "Asia/Jakarta",
          }).format(d)
        : `P${idx + 1}`;
      return {
        id: o.id || `proj-${idx}`,
        brand: o.brandName || o.title || `Proyek ${idx + 1}`,
        deliverable: o.deliverablesSummary || o.source || "Endorse",
        dateLabel,
        amount: Number(o.budgetAmount ?? o.budget ?? 0),
      };
    });

  return {
    summary: {
      totalOffers,
      safeOffersCount: safeCount,
      potentialDealValue,
      highRiskCount,
      pendingApprovalsCount: pendingApprovals,
      evaluatedCount,
      evaluatedTarget: Math.max(totalOffers, 1),
      activeSlots,
      maxSlots,
      monthLabel,
      dateRangeLabel: `Bulan ${monthLabel}`,
      dealProjects,
    },
    calendar: buildDefaultCalendarFromEvents(events),
    queueItems,
  };
}

function buildDefaultCalendarFromEvents(events) {
  const now = new Date();
  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now);

  const todayDay = now.getDate();
  const eventCounts = {};
  const overdueDays = new Set();
  for (const ev of events) {
    const rawDate = ev.eventDate || ev.scheduledAt || ev.date;
    if (!rawDate) continue;
    const d = new Date(rawDate);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === now.getMonth()) {
      const day = d.getDate();
      eventCounts[day] = (eventCounts[day] || 0) + 1;
      const statusLower = String(ev.status || "").toLowerCase();
      const isCompleted =
        statusLower === "done" ||
        statusLower === "completed" ||
        statusLower === "selesai";
      if (day < todayDay && !isCompleted) {
        overdueDays.add(day);
      }
    }
  }

  const conflictDays = Object.entries(eventCounts)
    .filter(([, count]) => count > 1)
    .map(([day]) => Number(day));

  const days = [];
  const startDay = Math.max(1, todayDay - 15);
  for (let i = 0; i < 28; i += 1) {
    const dayNum = ((startDay + i - 1) % 31) + 1;
    let type = "normal";
    if (dayNum === todayDay) type = "today";
    else if (conflictDays.includes(dayNum)) type = "conflict";
    else if (overdueDays.has(dayNum)) type = "overdue";
    else if (eventCounts[dayNum]) type = dayNum < todayDay ? "done" : "scheduled";

    days.push({
      day: dayNum,
      muted: startDay + i > 31,
      type,
    });
  }

  const mobileStrip = [0, 2, 4, 7, 8].map((offset) => {
    const dayNum = ((todayDay + offset - 1) % 31) + 1;
    let type = "normal";
    if (offset === 0) type = "today";
    else if (conflictDays.includes(dayNum)) type = "conflict";
    else if (eventCounts[dayNum]) type = "scheduled";
    return { day: dayNum, type };
  });

  const agendaItems = events.map((ev, idx) => {
    const rawDate = ev.eventDate || ev.scheduledAt || ev.date;
    const d = rawDate ? new Date(rawDate) : null;
    const day = d && !Number.isNaN(d.getTime()) ? d.getDate() : todayDay;
    const dateLabel =
      d && !Number.isNaN(d.getTime())
        ? new Intl.DateTimeFormat("id-ID", {
            day: "2-digit",
            month: "short",
            timeZone: "Asia/Jakarta",
          }).format(d)
        : "Jadwal";
    const isConflict = conflictDays.includes(day);
    const statusLower = String(ev.status || "").toLowerCase();
    const isCompleted =
      statusLower === "done" ||
      statusLower === "completed" ||
      statusLower === "selesai";
    const isOverdue = !isConflict && day < todayDay && !isCompleted;
    return {
      id: ev.id || `ev-${idx}`,
      day,
      dateLabel,
      title: ev.title || ev.brandName || "Jadwal Tayang",
      detail: isConflict
        ? "Bentrok Jadwal"
        : isOverdue
          ? "Terlewat"
          : isCompleted
            ? "Selesai"
            : ev.status || "Terjadwal",
      type: isConflict
        ? "conflict"
        : isOverdue
          ? "overdue"
          : isCompleted || day < todayDay
            ? "done"
            : "scheduled",
    };
  });

  return {
    monthLabel,
    conflictSummary:
      conflictDays.length > 0
        ? `${conflictDays.length} Bentrok · ${conflictDays[0]} ${monthLabel.split(" ")[0]}`
        : "Tidak ada bentrok",
    conflictLegend:
      conflictDays.length > 0
        ? `Bentrok (${conflictDays[0]} ${monthLabel.split(" ")[0]})`
        : "Bentrok (0)",
    days,
    mobileStrip,
    agendaItems,
  };
}
