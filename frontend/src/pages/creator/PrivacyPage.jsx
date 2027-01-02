import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Check,
  Database,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { useAuth } from "@/features/auth/context/AuthContext";
import { DeleteAccountModals } from "@/features/privacy/components/DeleteAccountModals";
import {
  fetchPrivacyDataSummary,
  requestAccountDeletion,
} from "@/features/privacy/services/privacyApi";

function sumCategories(categories, keys) {
  if (!Array.isArray(categories)) return null;
  const keySet = new Set(keys);
  return categories.reduce(
    (total, item) => (keySet.has(item.key) ? total + (item.count || 0) : total),
    0,
  );
}

export function PrivacyPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { logout } = useAuth();

  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const forcedState = searchParams.get("state");

  useEffect(() => {
    let active = true;

    const task =
      forcedState === "error"
        ? Promise.reject(
            new Error(
              "Gagal memuat informasi privasi akun Anda. Silakan coba lagi.",
            ),
          )
        : fetchPrivacyDataSummary();

    task
      .then((data) => {
        if (!active) return;
        setSummary(data);
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error?.message || "Gagal memuat ringkasan data privasi Anda.",
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [forcedState, reloadTick]);

  function handleRetry() {
    setIsLoading(true);
    setErrorMessage("");
    setReloadTick((prev) => prev + 1);
  }

  const offerCategoryCount = sumCategories(summary?.categories, [
    "offers",
    "offer_analyses",
  ]);
  const pricingScheduleCount = sumCategories(summary?.categories, [
    "rate_cards",
    "events",
    "scheduled_jobs",
  ]);
  const approvalLogsCount = sumCategories(summary?.categories, [
    "approvals",
    "agent_tool_calls",
  ]);

  const dataCategories = [
    {
      num: "01",
      title: "Pesan Tawaran, Ringkasan & Tanda Bahaya",
      description:
        "Disimpan agar Anda bisa membaca rincian tawaran dengan rapi, memperbaiki informasi yang kurang pas, dan melihat bagian pesan yang perlu diwaspadai.",
      count: offerCategoryCount,
    },
    {
      num: "02",
      title: "Daftar Harga & Jadwal Tayang Pribadi",
      description:
        "Hanya dipakai untuk membantu menghitung usulan harga dan mengecek bentrok jadwal tayang Anda. Tidak pernah dibagikan ke brand atau pihak lain.",
      count: pricingScheduleCount,
    },
    {
      num: "03",
      title: "Draf Balasan, Persetujuan & Riwayat Bantuan",
      description:
        "Menjadi catatan kendali penuh Anda atas setiap tindakan. Draf balasan yang belum Anda setujui tidak akan pernah terkirim ke brand.",
      count: approvalLogsCount,
    },
  ];

  async function handleDeletionComplete() {
    setShowDeleteModal(false);
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <CreatorWorkspaceLayout>
      <div className="flex-1 flex flex-col gap-5 pb-8 lg:pb-6">
        {/* Consistent CekEndorse Bento Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-5 py-3.5 sm:px-6 sm:py-4 lg:px-7 lg:py-4.5 shadow-bento shrink-0">
          <div className="min-w-0">
            <h1 className="text-[19px] sm:text-[20px] lg:text-[22px] xl:text-[24px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              <span className="sm:hidden">Privasi &amp; Data Saya</span>
              <span className="hidden sm:inline">Privasi &amp; Data Saya</span>
            </h1>
            <p className="mt-1 hidden text-[13px] xl:text-[13.5px] text-fg-muted leading-snug sm:block">
              Penjelasan jujur tentang data yang disimpan, siapa yang bisa
              melihatnya, dan cara menghapusnya kapan saja.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/creator/approvals")}
            aria-label="Lihat daftar persetujuan"
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg-surface text-brand-primary shadow-btn transition hover:bg-blue-50/70 sm:flex"
          >
            <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </header>

        {/* Error State */}
        {errorMessage ? (
          <section className="flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-12 text-center shadow-bento">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-bold text-fg-primary">
              Informasi Privasi Gagal Dimuat
            </h2>
            <p className="mt-1 max-w-md text-sm text-fg-secondary">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white shadow-btn transition hover:bg-brand-primary/90"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba Lagi
            </button>
          </section>
        ) : (
          /* Main White Bento Wrapper matching Creator Dashboard & Profile */
          <div className="flex flex-1 flex-col rounded-3xl lg:rounded-[28px] bg-bg-surface p-4 sm:p-5 lg:p-6 shadow-bento">
            <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
              {/* LEFT COLUMN (7 cols): What Data We Store + Where & Honest Backup Note */}
              <div className="flex flex-col gap-5 lg:col-span-7">
                {/* Card 1: Data yang Disimpan */}
                <section className="rounded-3xl bg-white p-5 sm:p-6 shadow-bento">
                  <h2 className="text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
                    Data yang Kami Simpan &amp; Kegunaannya
                  </h2>

                  {/* Mobile Compact Copy */}
                  <p className="mt-2 text-[13.5px] leading-relaxed text-fg-secondary sm:hidden">
                    Isi tawaran, daftar harga pribadi, jadwal tayang, dan
                    riwayat bantuan disimpan khusus untuk akun Anda. Brand dan
                    tim pengelola tidak bisa melihat data pribadi Anda.
                  </p>

                  {/* Desktop Hairlined Editorial List (Zero nested boxes) */}
                  <ul className="mt-4 hidden divide-y divide-border-default/60 sm:block">
                    {dataCategories.map((item) => (
                      <li
                        key={item.num}
                        className="flex items-start gap-4 py-4 first:pt-1 last:pb-0"
                      >
                        <span className="mt-0.5 text-[13px] font-bold text-brand-primary tabular-nums">
                          {item.num}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-3">
                            <h3 className="text-[14px] font-bold text-fg-primary">
                              {item.title}
                            </h3>
                            {!isLoading && item.count !== null && (
                              <span className="shrink-0 text-[12px] font-semibold text-brand-primary tabular-nums">
                                {item.count} data
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[13px] leading-relaxed text-fg-secondary">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* Card 2: Lokasi Penyimpanan & Catatan Cadangan Jujur */}
                <section className="flex flex-1 flex-col justify-between rounded-3xl bg-white p-5 sm:p-6 shadow-bento">
                  <div>
                    <h2 className="text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] text-fg-primary">
                      Di Mana Data Disimpan &amp; Cara Penghapusannya
                    </h2>

                    {/* Mobile Compact Copy */}
                    <p className="mt-2 text-[13.5px] leading-relaxed text-fg-secondary sm:hidden">
                      Data yang Anda hapus langsung hilang dari akun Anda. Untuk
                      salinan cadangan di server, penghapusan mengikuti jadwal
                      pembersihan otomatis penyedia layanan.
                    </p>

                    {/* Desktop Clean Points */}
                    <ul className="mt-4 hidden space-y-3 text-[13px] leading-relaxed text-fg-secondary sm:block">
                      <li className="flex items-start gap-2.5">
                        <Database
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-semibold text-fg-primary">
                            Lokasi penyimpanan:
                          </strong>{" "}
                          Seluruh data akun, tawaran, dan jadwal Anda tersimpan
                          di server berbasis cloud.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <ShieldCheck
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-semibold text-fg-primary">
                            Saat pesan diperiksa:
                          </strong>{" "}
                          Nomor telepon dan alamat email di dalam pesan akan
                          disamarkan terlebih dahulu sebelum dirangkum dan dicek
                          tanda bahayanya.
                        </span>
                      </li>
                    </ul>
                  </div>

                  {/* Honest Backup Note — Clean hairline separation, no extra box */}
                  <div className="mt-5 hidden border-t border-border-default/60 pt-4 sm:block">
                    <h3 className="text-[13px] font-bold text-fg-primary">
                      Catatan tentang Salinan Cadangan
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-fg-secondary">
                      Data yang Anda hapus akan langsung hilang dari aplikasi.
                      Namun, salinan cadangannya mungkin membutuhkan waktu lebih
                      lama untuk terhapus sepenuhnya.
                    </p>
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN (5 cols): Who Can See Your Data (Blue) + Delete Controls */}
              <div className="flex flex-col gap-5 lg:col-span-5">
                {/* Blue Gradient Card: Batas Akses */}
                <section className="hidden rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento sm:block">
                  <h2 className="text-[17px] font-bold tracking-[-0.015em] text-white">
                    Siapa yang Bisa Melihat Data Anda?
                  </h2>
                  <ul className="mt-4 space-y-3 text-[13px] leading-relaxed text-white/95">
                    <li className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-white"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      <span>
                        Brand hanya bisa melihat tawaran mereka sendiri dan
                        balasan yang sudah Anda setujui.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-white"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      <span>
                        Tim pengelola hanya melihat catatan ringkas sistem
                        (seperti waktu dan status), bukan isi pesan atau daftar
                        harga Anda.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-white"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      <span>
                        Tautan terima tawaran Anda tidak pernah menampilkan
                        daftar harga maupun harga terendah Anda.
                      </span>
                    </li>
                  </ul>
                </section>

                {/* Red Card: Kendali Penghapusan Data (matched to Poin Penting Tawaran red) */}
                <section className="flex flex-1 flex-col justify-between rounded-3xl bg-red-100/70 p-5 sm:p-6 shadow-bento ring-1 ring-inset ring-red-300/80">
                  <div>
                    <div className="flex items-center gap-3">
                      <Trash2
                        className="hidden h-5 w-5 shrink-0 text-status-destructive sm:block"
                        aria-hidden="true"
                      />
                      <div>
                        <h2 className="text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] text-status-destructive sm:text-fg-primary">
                          Hapus Data Anda
                        </h2>
                        <p className="mt-0.5 hidden text-[12.5px] text-fg-secondary sm:block">
                          Setiap penghapusan selalu meminta konfirmasi Anda
                          terlebih dulu.
                        </p>
                      </div>
                    </div>

                    {/* Mobile Single Full-Width Red CTA */}
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(true)}
                      className="mt-4 w-full rounded-full bg-status-destructive px-5 py-3 text-[13px] font-semibold text-white shadow-btn transition hover:bg-red-700 sm:hidden"
                    >
                      Hapus Akun &amp; Semua Data
                    </button>

                    {/* Desktop 2 Hairlined Action Rows (No double nested boxes) */}
                    <div className="mt-5 hidden divide-y divide-red-300/50 border-t border-red-300/50 sm:block">
                      <div className="py-4">
                        <h3 className="text-[14px] font-bold text-fg-primary">
                          Hapus Satu Tawaran Saja
                        </h3>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-fg-secondary">
                          Hapus satu tawaran tertentu beserta ringkasan dan draf
                          balasannya tanpa memengaruhi akun Anda.
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate("/creator/offers")}
                          className="mt-3.5 rounded-full bg-brand-primary px-4 py-2 text-[12.5px] font-semibold text-white shadow-btn transition-colors duration-200 hover:bg-brand-primary/90"
                        >
                          Pilih di Daftar Tawaran
                        </button>
                      </div>

                      <div className="pt-4">
                        <h3 className="text-[14px] font-bold text-status-destructive">
                          Hapus Akun &amp; Seluruh Data Permanen
                        </h3>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-fg-secondary">
                          Menonaktifkan tautan terima tawaran Anda dan menghapus
                          seluruh tawaran, daftar harga, jadwal, serta riwayat
                          akun secara permanen.
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowDeleteModal(true)}
                          className="mt-3.5 rounded-full bg-status-destructive px-4 py-2 text-[12.5px] font-semibold text-white shadow-btn transition-colors duration-200 hover:bg-red-700"
                        >
                          Hapus Akun Saya
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}
      </div>

      {showDeleteModal && (
        <DeleteAccountModals
          onClose={() => setShowDeleteModal(false)}
          onConfirmDelete={(confirmation) =>
            requestAccountDeletion(confirmation)
          }
          onDeletionComplete={handleDeletionComplete}
        />
      )}
    </CreatorWorkspaceLayout>
  );
}
