import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  Calculator,
  Check,
  Clock,
  Copy,
  FileText,
  Globe,
  Handshake,
  Inbox,
  Info,
  Link2,
  Lock,
  Pencil,
  Repeat,
  ShieldCheck,
} from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { useAuth } from "@/features/auth/context/AuthContext";
import {
  formatRupiah,
  getInitials,
} from "@/features/dashboard/utils/dashboardMetrics";
import { createPublicOfferLink } from "@/features/offers/services/offerApi";
import { CreatorProfileEditModal } from "@/features/profile/components/CreatorProfileEditModal";
import {
  computeProfileCompletion,
  fetchCreatorProfileOverview,
  loadCreatorProfileData,
  saveCreatorProfileData,
} from "@/features/profile/services/creatorProfileApi";

export function CreatorProfilePage() {
  const navigate = useNavigate();
  const { profile: authProfile, refreshProfile } = useAuth();

  const [profileData, setProfileData] = useState(() =>
    loadCreatorProfileData(authProfile),
  );
  const [overview, setOverview] = useState({
    stats: { totalOffers: 0, pendingApprovals: 0, activeAndDoneDeals: 0 },
    rateCards: [],
    publicLink: null,
  });
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [feedbackAlert, setFeedbackAlert] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchCreatorProfileOverview({ signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setOverview(data);
      })
      .finally(() => {
        if (active) setIsLoadingOverview(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const initials = getInitials(profileData.displayName);
  const completion = useMemo(
    () => computeProfileCompletion(profileData),
    [profileData],
  );

  async function handleSaveProfile(nextValues) {
    const saved = await saveCreatorProfileData(authProfile, nextValues);
    setProfileData(saved);
    setIsEditOpen(false);
    setFeedbackAlert({
      tone: "success",
      title: "Profil berhasil disimpan",
      message: "Perubahan data diri dan batas kerja sama Anda sudah tersimpan.",
    });
    if (typeof refreshProfile === "function") {
      refreshProfile().catch(() => {});
    }
  }

  async function handleCopyOfferLink() {
    if (!overview.publicLink?.url) return;
    try {
      await navigator.clipboard.writeText(overview.publicLink.url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setFeedbackAlert({
        tone: "warning",
        title: "Gagal menyalin otomatis",
        message: `Salin tautan secara manual: ${overview.publicLink.url}`,
      });
    }
  }

  async function handleCreateOfferLink() {
    setIsGeneratingLink(true);
    try {
      const created = await createPublicOfferLink();
      setOverview((prev) => ({ ...prev, publicLink: created }));
      setFeedbackAlert({
        tone: "success",
        title: "Tautan berhasil dibuat",
        message:
          "Anda bisa langsung membagikan tautan ini ke brand yang ingin mengirim tawaran.",
      });
    } catch (error) {
      setFeedbackAlert({
        tone: "error",
        title: "Gagal membuat tautan",
        message: error?.message || "Silakan coba lagi beberapa saat.",
      });
    } finally {
      setIsGeneratingLink(false);
    }
  }

  const statItems = [
    {
      id: "offers",
      label: "Tawaran Masuk",
      value: overview.stats.totalOffers,
      icon: Inbox,
      to: "/creator/offers",
    },
    {
      id: "approvals",
      label: "Perlu Persetujuan",
      value: overview.stats.pendingApprovals,
      icon: ShieldCheck,
      to: "/creator/approvals",
    },
    {
      id: "deals",
      label: "Kerja Sama Berjalan",
      value: overview.stats.activeAndDoneDeals,
      icon: Handshake,
      to: "/creator/deals",
    },
  ];

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col gap-5 pb-8 lg:pb-6">
        {/* Consistent CekEndorse Bento Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          <div className="min-w-0">
            <h1 className="text-[19px] sm:text-[20px] lg:text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Profil Saya
            </h1>
            <p className="mt-1 hidden text-[13px] xl:text-[13.5px] text-fg-muted leading-snug sm:block">
              Atur data diri, batas kerja sama, dan informasi akun Anda di satu
              tempat.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/creator/approvals")}
              aria-label="Lihat daftar persetujuan"
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition hover:bg-blue-50/70 sm:flex"
            >
              <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <Button
              type="button"
              variant="primary"
              leftIcon={Pencil}
              onClick={() => setIsEditOpen(true)}
            >
              Ubah Profil
            </Button>
          </div>
        </header>

        {feedbackAlert && (
          <InlineAlert
            tone={feedbackAlert.tone}
            title={feedbackAlert.title}
            message={feedbackAlert.message}
          />
        )}

        {/* Main White Bento Wrapper Card */}
        <div className="flex flex-1 flex-col rounded-3xl lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
          {/* Balanced 2-Column Split: Left (Blue Identity + Intake Link stretched full height) | Right Main Content */}
          <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          {/* LEFT COLUMN (4 cols): Blue Identity Card + White Personal Offer Link filling full column height */}
          <aside className="flex flex-col gap-5 lg:col-span-4">
            {/* 1. Blue Gradient Identity Card */}
            <section
              aria-label="Kartu Identitas Kreator"
              className="flex flex-1 flex-col justify-between rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-5 xl:p-6 text-white shadow-bento"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-[70px] w-[70px] xl:h-[76px] xl:w-[76px] items-center justify-center rounded-full bg-white/20 text-[21px] xl:text-[22px] font-bold tracking-tight text-white ring-2 ring-white/30">
                    {initials}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {overview.publicLink?.url && (
                      <button
                        type="button"
                        onClick={handleCopyOfferLink}
                        title="Salin tautan tawaran pribadi"
                        aria-label="Salin tautan tawaran pribadi"
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white shadow-btn transition hover:bg-white/25"
                      >
                        {copiedLink ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsEditOpen(true)}
                      title="Edit profil"
                      aria-label="Edit profil"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white shadow-btn transition hover:bg-white/25"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[20px] font-bold tracking-[-0.02em] text-white leading-snug">
                      {profileData.displayName}
                    </h2>
                    {authProfile?.isDemo && (
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[13.5px] text-white/85">
                    {profileData.handle} · {profileData.primaryPlatform}
                  </p>
                </div>

                {/* Clean Platform Labels */}
                {profileData.socialChannels.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {profileData.socialChannels.map((ch, idx) => (
                      <span
                        key={`${ch.platform}-${idx}`}
                        className="rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-medium text-white"
                      >
                        {ch.platform}
                      </span>
                    ))}
                  </div>
                )}

                {/* Subtle Workspace Controls */}
                <div className="mt-5 divide-y divide-white/15 border-y border-white/15">
                  <Link
                    to="/creator/privacy"
                    className="group flex items-center justify-between py-2.5 text-[13px] font-medium text-white/95 transition hover:text-white"
                  >
                    <span className="flex items-center gap-2.5">
                      <Lock
                        className="h-4 w-4 text-white/80"
                        aria-hidden="true"
                      />
                      Privasi &amp; Data Saya
                    </span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-white/75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>

                  <Link
                    to="/creator/agent-logs"
                    className="group flex items-center justify-between py-2.5 text-[13px] font-medium text-white/95 transition hover:text-white"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileText
                        className="h-4 w-4 text-white/80"
                        aria-hidden="true"
                      />
                      Riwayat Bantuan Asisten
                    </span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-white/75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>

              {/* Profile Completeness (Excludes Optional Rate Card) */}
              <div className="mt-5 pt-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] font-bold text-white tabular-nums">
                    {completion.percent}%
                  </span>
                  <span className="text-[12px] text-white/80">
                    Kelengkapan profil
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-300"
                    style={{ width: `${completion.percent}%` }}
                  />
                </div>
                <p className="mt-2.5 text-[12px] leading-relaxed text-white/85">
                  Lengkapi batas revisi dan hak pakai agar CekEndorse lebih
                  mudah membantu menilai tawaran. Daftar harga tetap boleh
                  dikosongkan.
                </p>

                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  className="mt-4 w-full rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-brand-primary shadow-btn transition hover:bg-blue-50"
                >
                  Ubah Profil
                </button>
              </div>
            </section>

            {/* 2. Personal Offer Intake Link (Blue Gradient Card matching Identity Card) */}
            <section
              aria-label="Tautan Terima Tawaran"
              className="rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-5 xl:p-6 text-white shadow-bento shrink-0"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link2
                    className="h-4 w-4 text-white/90"
                    aria-hidden="true"
                  />
                  <h2 className="text-[15.5px] font-bold tracking-tight text-white">
                    Tautan Terima Tawaran
                  </h2>
                </div>
                {overview.publicLink?.url && (
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Aktif
                  </span>
                )}
              </div>

              <p className="mt-2 text-[12.5px] leading-relaxed text-white/88">
                Bagikan tautan ini ke brand yang ingin mengirim tawaran kerja
                sama ke Anda. Tautan ini bersifat pribadi dan tidak menampilkan
                daftar harga Anda.
              </p>

              {overview.publicLink?.displayUrl ? (
                <div className="mt-3.5 rounded-2xl bg-white/15 px-3.5 py-2.5 font-mono text-[12px] text-white truncate">
                  {overview.publicLink.displayUrl}
                </div>
              ) : isLoadingOverview ? (
                <div className="mt-3.5 h-10 rounded-2xl bg-white/15" />
              ) : null}

              <div className="mt-3.5">
                {overview.publicLink?.url ? (
                  <button
                    type="button"
                    onClick={handleCopyOfferLink}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[12.5px] font-semibold text-brand-primary shadow-btn transition hover:bg-blue-50"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Tautan Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Salin Tautan
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isGeneratingLink}
                    onClick={handleCreateOfferLink}
                    className="inline-flex w-full items-center justify-center rounded-full bg-white px-4 py-2.5 text-[12.5px] font-semibold text-brand-primary shadow-btn transition hover:bg-blue-50 disabled:opacity-60"
                  >
                    {isGeneratingLink ? "Membuat..." : "Buat Tautan"}
                  </button>
                )}
              </div>
            </section>
          </aside>

          {/* RIGHT COLUMN (8 cols): Stacked Editorial Bento Cards */}
          <div className="flex flex-col gap-5 lg:col-span-8">
            {/* 1. Clean 3-Stat Activity Summary Strip (Parallel-inspired, zero nested boxes) */}
            <section
              aria-label="Ringkasan Aktivitas Kreator"
              className="rounded-3xl bg-white px-2 py-4 sm:px-3 sm:py-5 shadow-bento"
            >
              <div className="grid grid-cols-1 divide-y divide-border-default/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {statItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      to={item.to}
                      className="group flex items-center gap-3.5 px-4 py-3 sm:py-1 transition"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-primary/8 text-brand-primary transition group-hover:bg-brand-primary group-hover:text-white">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[20px] font-bold tracking-tight text-fg-primary tabular-nums leading-none">
                          {isLoadingOverview ? "—" : item.value}
                        </p>
                        <p className="mt-1 truncate text-[12.5px] text-fg-secondary group-hover:text-fg-primary">
                          {item.label}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* 2. About Creator & Default Terms */}
            <section
              aria-label="Tentang Saya"
              className="rounded-3xl bg-white p-6 shadow-bento"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[16px] font-bold tracking-[-0.015em] text-fg-primary">
                  Tentang Saya
                </h2>
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  className="cursor-pointer text-[12.5px] font-semibold text-brand-primary transition-colors duration-200 hover:text-brand-primary/70"
                >
                  Ubah
                </button>
              </div>

              <p className="mt-2.5 text-[14px] leading-relaxed text-fg-secondary">
                {profileData.bio ||
                  "Belum ada deskripsi singkat. Ceritakan sedikit tentang konten yang biasa Anda buat."}
              </p>

              {/* Inline Metadata Strip — Blue Accent */}
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-border-default/60 pt-4 text-[13px] font-medium text-brand-primary">
                <span className="inline-flex items-center gap-2">
                  <Globe
                    className="h-4 w-4 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-brand-primary">
                      {profileData.primaryPlatform}
                    </strong>{" "}
                    (Utama)
                  </span>
                </span>

                <span className="inline-flex items-center gap-2">
                  <Clock
                    className="h-4 w-4 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>Waktu Indonesia Barat (WIB)</span>
                </span>

                <span className="inline-flex items-center gap-2">
                  <Repeat
                    className="h-4 w-4 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {profileData.maxRevisionsDefault !== null &&
                    profileData.maxRevisionsDefault !== undefined
                      ? `Maks. ${profileData.maxRevisionsDefault}x revisi`
                      : "Batas revisi belum diatur"}
                  </span>
                </span>

                <span className="inline-flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {profileData.usageRightsPolicy
                      ? `Hak pakai: ${profileData.usageRightsPolicy}`
                      : "Hak pakai belum diatur"}
                  </span>
                </span>
              </div>
            </section>

            {/* 3. Equal-Height 2-Column Row: Topik Konten | Media Sosial */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:items-stretch">
              <section
                aria-label="Topik dan Jenis Konten"
                className="flex flex-col rounded-3xl bg-white p-6 shadow-bento"
              >
                <h2 className="text-[16px] font-bold tracking-[-0.015em] text-fg-primary">
                  Topik &amp; Jenis Konten
                </h2>
                <p className="mt-1 text-[12.5px] text-fg-muted">
                  Membantu menilai apakah tawaran brand sesuai dengan gaya
                  konten Anda.
                </p>

                {profileData.niches.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {profileData.niches.map((niche) => (
                      <span
                        key={niche}
                        className="rounded-full border border-brand-primary bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-brand-primary"
                      >
                        {niche}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-[13px] text-fg-secondary">
                    Belum ada topik yang dipilih. Klik Ubah Profil untuk
                    menambahkannya.
                  </p>
                )}
              </section>

              <section
                aria-label="Media Sosial Saya"
                className="flex flex-col rounded-3xl bg-white p-6 shadow-bento"
              >
                <h2 className="text-[16px] font-bold tracking-[-0.015em] text-fg-primary">
                  Media Sosial Saya
                </h2>
                <p className="mt-1 text-[12.5px] text-fg-muted">
                  Hanya catatan pribadi Anda, tidak ditampilkan ke orang lain.
                </p>

                {profileData.socialChannels.length > 0 ? (
                  <ul className="mt-3 divide-y divide-border-default/50">
                    {profileData.socialChannels.map((ch, idx) => (
                      <li
                        key={`${ch.platform}-${ch.handle}-${idx}`}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-fg-primary">
                            {ch.platform}{" "}
                            <span className="font-medium text-brand-primary">
                              {ch.handle}
                            </span>
                          </p>
                          {ch.note && (
                            <p className="truncate text-[12px] text-fg-muted">
                              {ch.note}
                            </p>
                          )}
                        </div>
                        {ch.platform === profileData.primaryPlatform && (
                          <span
                            title="Media sosial utama Anda"
                            className="inline-flex shrink-0 items-center text-brand-primary"
                          >
                            <Info className="h-4 w-4" aria-hidden="true" />
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-[13px] text-fg-secondary">
                    Belum ada akun media sosial yang dicatat.
                  </p>
                )}
              </section>
            </div>

            {/* 4. Optional Rate Card (PRD FR-05 & UN-08) */}
            <section
              aria-label="Daftar Harga Opsional"
              className="rounded-3xl bg-white p-6 shadow-bento"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[16px] font-bold tracking-[-0.015em] text-fg-primary">
                      Daftar Harga (Opsional)
                    </h2>
                    <span
                      title="Boleh dikosongkan — tidak wajib diisi"
                      className="inline-flex items-center text-brand-primary"
                    >
                      <Info className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-fg-secondary">
                    Anda tidak wajib mengisi daftar harga. Harga tetap bisa
                    ditentukan langsung saat menerima tawaran.
                  </p>
                </div>

                <Link
                  to="/creator/pricing"
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-[12.5px] font-semibold text-white shadow-btn transition-colors duration-200 hover:bg-brand-primary/90"
                >
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  Buka Kalkulator Harga
                </Link>
              </div>

              {isLoadingOverview ? (
                <div className="mt-4 min-h-[124px] border-t border-border-default/50 pt-3 space-y-3">
                  <div className="h-11 rounded-xl bg-brand-primary/6" />
                  <div className="h-11 rounded-xl bg-brand-primary/6" />
                </div>
              ) : overview.rateCards.length > 0 ? (
                <ul className="mt-4 divide-y divide-border-default/50 border-t border-border-default/50">
                  {overview.rateCards.map((card) => (
                    <li
                      key={card.id || card.contentType}
                      className="flex items-center justify-between gap-4 py-3 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-fg-primary">
                          {card.contentType}
                        </p>
                        <p className="mt-0.5 text-[12px] text-fg-muted">
                          {card.minimumPrice
                            ? `Harga terendah: ${formatRupiah(card.minimumPrice)}`
                            : "Tanpa batas harga terendah"}
                        </p>
                      </div>
                      <p className="shrink-0 text-[14.5px] font-bold text-fg-primary tabular-nums">
                        {formatRupiah(card.baseRate)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 border-t border-border-default/50 pt-3.5 text-[13px] text-fg-secondary">
                  Belum ada daftar harga yang disimpan. Anda tetap bisa
                  menghitung perkiraan harga lewat Kalkulator Harga kapan saja.
                </p>
              )}
            </section>
          </div>
        </div>
        </div>
      </div>

      {isEditOpen && (
        <CreatorProfileEditModal
          key={profileData.displayName + profileData.handle}
          initialData={profileData}
          onClose={() => setIsEditOpen(false)}
          onSave={handleSaveProfile}
        />
      )}
    </CreatorWorkspaceLayout>
  );
}
