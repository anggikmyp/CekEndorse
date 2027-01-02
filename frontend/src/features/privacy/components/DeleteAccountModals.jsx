import { useEffect, useRef, useState } from "react";
import { Check, Circle, Loader2, Trash2 } from "lucide-react";

const REQUIRED_PHRASE = "HAPUS AKUN SAYA";

function formatNowWib() {
  const parts = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  return `${parts.replace(".", ":")} WIB`;
}

export function DeleteAccountModals({
  onClose,
  onConfirmDelete,
  onDeletionComplete,
}) {
  const [step, setStep] = useState("confirm");
  const [phrase, setPhrase] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressStage, setProgressStage] = useState(1);
  const [startedAtWib, setStartedAtWib] = useState("");
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timerId) => clearTimeout(timerId));
      timersRef.current = [];
    };
  }, []);

  const isPhraseMatch = phrase.trim() === REQUIRED_PHRASE;

  async function handleConfirmSubmit(event) {
    event.preventDefault();
    if (!isPhraseMatch || isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);
    setStartedAtWib(formatNowWib());
    setStep("processing");
    setProgressStage(1);

    try {
      const stageTwoTimer = setTimeout(() => setProgressStage(2), 650);
      timersRef.current.push(stageTwoTimer);

      await onConfirmDelete(REQUIRED_PHRASE);

      const stageThreeTimer = setTimeout(() => {
        setProgressStage(3);
      }, 1300);
      const completeTimer = setTimeout(() => {
        onDeletionComplete();
      }, 2100);
      timersRef.current.push(stageThreeTimer, completeTimer);
    } catch (error) {
      timersRef.current.forEach((timerId) => clearTimeout(timerId));
      timersRef.current = [];
      setStep("confirm");
      setIsSubmitting(false);
      setErrorMessage(
        error?.message ||
          "Gagal memproses penghapusan akun. Silakan periksa koneksi lalu coba lagi."
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-modal-title"
    >
      {step === "confirm" ? (
        <form
          onSubmit={handleConfirmSubmit}
          className="w-full max-w-md rounded-3xl bg-white p-6 shadow-bento sm:p-7"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="delete-account-modal-title"
                className="text-lg font-bold tracking-tight text-fg-primary"
              >
                Konfirmasi Hapus Akun Permanen
              </h2>
              <p className="mt-0.5 text-xs text-fg-secondary">
                Tindakan ini tidak dapat dibatalkan setelah diproses.
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-fg-secondary">
            Seluruh tawaran, ekstraksi, rate card, jadwal, draf, dan log akun
            aktif akan dihapus. Salinan backup sistem mengikuti kebijakan
            retensi infrastruktur penyedia.
          </p>

          <div className="mt-4 rounded-2xl bg-red-50/45 p-3.5 ring-1 ring-inset ring-red-200/80">
            <label
              htmlFor="delete-account-confirm"
              className="block text-xs font-medium text-fg-secondary"
            >
              Ketik &ldquo;{REQUIRED_PHRASE}&rdquo; untuk konfirmasi eksplisit:
            </label>
            <input
              id="delete-account-confirm"
              name="confirmation"
              type="text"
              autoComplete="off"
              value={phrase}
              onChange={(event) => {
                setPhrase(event.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder={REQUIRED_PHRASE}
              className="mt-1.5 w-full rounded-xl bg-white px-3 py-2 text-sm font-bold tracking-wide text-fg-primary placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-400/60"
            />
          </div>

          {errorMessage && (
            <p className="mt-3 text-xs font-medium text-red-600" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-fg-primary shadow-btn transition hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isPhraseMatch || isSubmitting}
              className="rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white shadow-btn transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
            >
              Ya, Hapus Akun Permanen
            </button>
          </div>
        </form>
      ) : (
        <div className="w-full max-w-md rounded-3xl bg-linear-to-b from-[#2563EB] to-[#5492FF] p-6 text-white shadow-bento sm:p-7">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="delete-account-modal-title"
                className="text-lg font-bold tracking-tight text-white"
              >
                Status Penghapusan Asynchronous
              </h2>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-white/90">
            Permintaan penghapusan akun Anda sedang diproses secara asynchronous
            di backend. Sesi akan keluar otomatis segera setelah seluruh data
            aktif selesai dihapus.
          </p>

          <ul className="mt-5 space-y-2.5 rounded-2xl bg-white/14 p-4 text-xs">
            <li className="flex items-center gap-2.5 font-medium text-emerald-200">
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Tautan publik &amp; sesi login lain dinonaktifkan ({startedAtWib})
              </span>
            </li>

            <li
              className={`flex items-center gap-2.5 ${
                progressStage >= 3
                  ? "font-medium text-emerald-200"
                  : progressStage >= 2
                    ? "font-semibold text-white"
                    : "text-white/75"
              }`}
            >
              {progressStage >= 3 ? (
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <span
                  className="ml-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-white"
                  aria-hidden="true"
                />
              )}
              <span>Menghapus tawaran, rate card, jadwal &amp; log aktif...</span>
            </li>

            <li
              className={`flex items-center gap-2.5 ${
                progressStage >= 3
                  ? "font-semibold text-white"
                  : "text-white/65"
              }`}
            >
              {progressStage >= 3 ? (
                <Check className="h-4 w-4 shrink-0 text-emerald-200" aria-hidden="true" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>Menutup akun dan konfirmasi akhir backend</span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
