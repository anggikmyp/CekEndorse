import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, Bell, RefreshCw, Trash2 } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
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
    0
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
              "Gagal memuat ringkasan privasi akun dari server. Silakan coba lagi."
            )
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
          error?.message || "Gagal memuat ringkasan data privasi Anda."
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
        {/* Header Card */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl lg:rounded-[28px] bg-bg-surface px-4 py-3 sm:px-5 lg:px-6 shadow-bento shrink-0">
          <div className="min-w-0">
            <h1 className="text-[19px] sm:text-[24px] xl:text-[26px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              <span className="sm:hidden">Data Anda (Privasi)</span>
              <span className="hidden sm:inline">
                Data Anda &amp; Transparansi Privasi
              </span>
            </h1>
            <p className="mt-0.5 hidden text-[13.5px] text-fg-muted sm:block">
              Penjelasan jujur tentang data yang kami simpan, tujuan pemrosesan,
              penyedia infrastruktur nyata, dan hak penghapusan Anda.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/creator/approvals")}
            aria-label="Lihat notifikasi dan antrean persetujuan"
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
              Ringkasan Privasi Gagal Dimuat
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
              Muat Ulang
            </button>
          </section>
        ) : (
          /* Desktop 7:5 Split Bento & Mobile Stacked Cards */
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            {/* LEFT COLUMN (7 cols on Desktop) */}
            <div className="flex flex-col gap-5 lg:col-span-7">
              {/* Card 1: Kategori Data */}
              <section className="rounded-3xl bg-white p-5 shadow-bento sm:p-6">
                <h2 className="text-base font-bold tracking-tight text-fg-primary sm:text-lg">
                  <span className="sm:hidden">Kategori Data &amp; Tujuan</span>
                  <span className="hidden sm:inline">
                    Kategori Data yang Disimpan &amp; Tujuan Pemrosesan
                  </span>
                </h2>

                {/* Mobile Compact Copy */}
                <p className="mt-2 text-sm leading-relaxed text-fg-secondary sm:hidden">
                  Teks tawaran, rate card privat, jadwal WIB, dan log agen
                  disimpan khusus untuk ruang kerja Anda. Brand &amp; Admin
                  tidak melihat data privat Anda.
                </p>

                {/* Desktop 3 Numbered Boxes */}
                <div className="mt-4 hidden flex-col gap-3 sm:flex">
                  <div className="rounded-2xl bg-brand-primary/6 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-fg-primary">
                        1. Teks Tawaran, Ekstraksi 8 Field &amp; Indikasi Risiko
                      </h3>
                      {!isLoading && offerCategoryCount !== null && (
                        <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-fg-secondary tabular-nums">
                          {offerCategoryCount} entri
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                      Disimpan agar Anda dapat meninjau rincian kerja sama,
                      mengoreksi field secara manual, dan melihat kutipan pemicu
                      tanda bahaya.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-brand-primary/6 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-fg-primary">
                        2. Rate Card, Harga Minimum &amp; Jadwal Pribadi (Privat
                        Penuh)
                      </h3>
                      {!isLoading && pricingScheduleCount !== null && (
                        <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-fg-secondary tabular-nums">
                          {pricingScheduleCount} entri
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                      Digunakan khusus untuk kalkulator rekomendasi harga dan
                      deteksi bentrok tanggal tayang (WIB). Tidak pernah dibuka
                      ke Brand atau Admin.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-brand-primary/6 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-fg-primary">
                        3. Draf Balasan, Antrean Approval &amp; Log Aktivitas
                        Agen
                      </h3>
                      {!isLoading && approvalLogsCount !== null && (
                        <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-fg-secondary tabular-nums">
                          {approvalLogsCount} entri
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                      Menjadi jejak audit kendali manual Anda atas seluruh aksi
                      eksternal. Draf belum disetujui tidak pernah dikirim ke
                      Brand.
                    </p>
                  </div>
                </div>
              </section>

              {/* Card 2: Lokasi Penyimpanan & Backup Jujur */}
              <section className="rounded-3xl bg-brand-primary/6 p-5 shadow-bento sm:bg-white sm:p-6">
                <h2 className="text-base font-bold tracking-tight text-fg-primary sm:text-lg">
                  <span className="sm:hidden">
                    Penyedia Nyata &amp; Catatan Backup Jujur
                  </span>
                  <span className="hidden sm:inline">
                    Lokasi Penyimpanan, Penyedia Nyata &amp; Pernyataan Jujur
                    Backup
                  </span>
                </h2>

                {/* Mobile Compact Copy */}
                <p className="mt-2 text-sm leading-relaxed text-fg-secondary sm:hidden">
                  Penghapusan menghapus data aktif di aplikasi. Salinan backup
                  terenkripsi mengikuti retensi sistem penyedia dan tidak
                  dijanjikan hilang seketika.
                </p>

                {/* Desktop Provider Bullets + Honest Backup Box */}
                <div className="mt-3.5 hidden flex-col gap-3.5 sm:flex">
                  <ul className="space-y-2 text-xs font-medium leading-relaxed text-brand-primary">
                    <li className="flex items-start gap-2">
                      <span aria-hidden="true">•</span>
                      <span>
                        Basis data aktif: Managed PostgreSQL pada region
                        infrastruktur sesuai konfigurasi produksi backend (Asia
                        Tenggara).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span aria-hidden="true">•</span>
                      <span>
                        Pemrosesan analisis teks: Diproses melalui layanan model
                        API yang terkonfigurasi pada server backend CekEndorse.
                      </span>
                    </li>
                  </ul>

                  <div className="rounded-2xl bg-brand-primary/6 p-4 ring-1 ring-inset ring-brand-primary/15">
                    <h3 className="text-xs font-bold text-fg-primary">
                      Pernyataan Jujur Mengenai Salinan Cadangan (Backup)
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                      Penghapusan tawaran atau akun akan menghapus data aktif
                      Anda dari aplikasi. Salinan backup terenkripsi pada
                      penyedia infrastruktur mengikuti siklus retensi sistem
                      yang berlaku; kami tidak menjanjikan penghapusan instan
                      pada backup di luar jaminan sistem.
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN (5 cols on Desktop) */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              {/* Blue Gradient Card: Batas Isolasi Antar Peran */}
              <section className="hidden rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento sm:block">
                <h2 className="text-lg font-bold tracking-tight text-white">
                  Batas Isolasi Antar Peran
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-white/95">
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true">•</span>
                    <span>
                      Portal Brand hanya melihat tawaran miliknya dan balasan
                      yang telah Anda setujui.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true">•</span>
                    <span>
                      Admin Console hanya dapat melihat metadata log (nama tool,
                      status, tingkat risiko, waktu), bukan isi pesan atau rate
                      card Anda.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true">•</span>
                    <span>
                      Tautan publik tidak menampilkan harga minimum Anda.
                    </span>
                  </li>
                </ul>
              </section>

              {/* Soft Red Card: Kendali Penghapusan Data */}
              <section className="rounded-3xl bg-[#FFF5F5] p-5 shadow-bento ring-1 ring-inset ring-red-200/70 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-100/80 text-red-600 sm:flex">
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold tracking-tight text-red-900 sm:text-lg sm:text-fg-primary">
                      Kendali Penghapusan Data
                    </h2>
                    <p className="mt-0.5 hidden text-xs text-fg-secondary sm:block">
                      Setiap penghapusan memerlukan konfirmasi eksplisit.
                    </p>
                  </div>
                </div>

                {/* Mobile Single Full-Width Red CTA */}
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="mt-4 w-full rounded-full bg-red-600 px-5 py-3 text-xs font-semibold text-white shadow-btn transition hover:bg-red-700 sm:hidden"
                >
                  Hapus Akun &amp; Data Permanen
                </button>

                {/* Desktop 2 Inner Boxes */}
                <div className="mt-4 hidden flex-col gap-3.5 sm:flex">
                  <div className="rounded-2xl bg-white p-4 shadow-bento">
                    <h3 className="text-sm font-bold text-fg-primary">
                      Hapus 1 Tawaran Tertentu
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                      Hapus satu tawaran beserta hasil ekstraksi, risiko, dan
                      draf internalnya tanpa memengaruhi akun Anda.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/creator/offers")}
                      className="mt-3.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-fg-primary shadow-btn transition hover:bg-slate-50"
                    >
                      Pilih Tawaran di Daftar Tawaran
                    </button>
                  </div>

                  <div className="rounded-2xl bg-white p-4 shadow-bento ring-1 ring-inset ring-red-200/70">
                    <h3 className="text-sm font-bold text-red-700">
                      Hapus Akun &amp; Seluruh Data Permanen
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                      Menonaktifkan tautan publik Anda dan menghapus seluruh
                      tawaran, rate card, jadwal, serta log akun secara
                      permanen.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(true)}
                      className="mt-3.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-btn transition hover:bg-red-700"
                    >
                      Ajukan Penghapusan Akun Saya
                    </button>
                  </div>
                </div>
              </section>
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
