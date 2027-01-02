import { useState } from "react";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SelectCard } from "@/components/ui/SelectCard";
import {
  CREATOR_NICHE_SUGGESTIONS,
  CREATOR_PLATFORM_OPTIONS,
} from "../services/creatorProfileApi";

const INPUT_BASE =
  "h-10 w-full rounded-xl bg-brand-primary/6 px-3.5 text-[13.5px] text-fg-primary placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 transition";

export function CreatorProfileEditModal({
  initialData,
  onClose,
  onSave,
}) {
  const [displayName, setDisplayName] = useState(
    initialData?.displayName || "",
  );
  const [handle, setHandle] = useState(initialData?.handle || "");
  const [bio, setBio] = useState(initialData?.bio || "");
  const [primaryPlatform, setPrimaryPlatform] = useState(
    initialData?.primaryPlatform || "Instagram",
  );
  const [niches, setNiches] = useState(
    Array.isArray(initialData?.niches) ? initialData.niches : [],
  );
  const [customNiche, setCustomNiche] = useState("");
  const [socialChannels, setSocialChannels] = useState(
    Array.isArray(initialData?.socialChannels) &&
      initialData.socialChannels.length > 0
      ? initialData.socialChannels
      : [{ platform: "Instagram", handle: "", note: "" }],
  );
  const [maxRevisionsDefault, setMaxRevisionsDefault] = useState(
    initialData?.maxRevisionsDefault ?? 2,
  );
  const [usageRightsPolicy, setUsageRightsPolicy] = useState(
    initialData?.usageRightsPolicy || "30 hari organik",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function toggleNiche(tag) {
    setNiches((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  function handleAddCustomNiche() {
    const clean = customNiche.trim();
    if (!clean) return;
    if (!niches.includes(clean)) {
      setNiches((prev) => [...prev, clean]);
    }
    setCustomNiche("");
  }

  function handleChannelChange(index, field, value) {
    setSocialChannels((prev) =>
      prev.map((ch, idx) => (idx === index ? { ...ch, [field]: value } : ch)),
    );
  }

  function handleAddChannel() {
    setSocialChannels((prev) => [
      ...prev,
      { platform: "TikTok", handle: "", note: "" },
    ]);
  }

  function handleRemoveChannel(index) {
    setSocialChannels((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!displayName.trim()) {
      setErrorMessage("Nama lengkap wajib diisi.");
      return;
    }

    setErrorMessage("");
    setIsSaving(true);
    try {
      await onSave({
        displayName,
        handle,
        bio,
        primaryPlatform,
        niches,
        socialChannels,
        maxRevisionsDefault,
        usageRightsPolicy,
      });
    } catch (error) {
      setErrorMessage(
        error?.message || "Gagal menyimpan perubahan. Silakan coba lagi.",
      );
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-creator-profile-title"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-bento"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-border-default/60 px-6 py-4">
          <div className="min-w-0">
            <h2
              id="edit-creator-profile-title"
              className="text-[18px] font-bold tracking-[-0.015em] text-fg-primary"
            >
              Ubah Profil Saya
            </h2>
            <p className="mt-0.5 text-[12.5px] text-fg-secondary">
              Perbarui data diri dan aturan kerja sama yang biasa Anda pakai.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela ubah profil"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-fg-secondary shadow-btn transition hover:bg-bg-subtle hover:text-fg-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body with Clean Hairline Sections */}
        <div className="flex-1 divide-y divide-border-default/60 overflow-y-auto px-6">
          {errorMessage && (
            <div className="py-4">
              <p
                className="rounded-xl bg-red-50 px-4 py-2.5 text-[12.5px] font-medium text-status-destructive"
                role="alert"
              >
                {errorMessage}
              </p>
            </div>
          )}

          {/* Section 1: Data Diri */}
          <section className="space-y-4 py-5">
            <h3 className="text-[13px] font-bold tracking-tight text-fg-primary">
              Data Diri
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-display-name"
                  className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                >
                  Nama Lengkap
                </label>
                <input
                  id="profile-display-name"
                  name="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Nadya Pratama"
                  className={INPUT_BASE}
                />
              </div>

              <div>
                <label
                  htmlFor="profile-handle"
                  className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                >
                  Nama Akun
                </label>
                <input
                  id="profile-handle"
                  name="handle"
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="Contoh: @nadyapratama"
                  className={INPUT_BASE}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-bio"
                className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
              >
                Tentang Saya
              </label>
              <textarea
                id="profile-bio"
                name="bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ceritakan singkat tentang konten yang biasa Anda buat..."
                className="w-full resize-none rounded-xl bg-brand-primary/6 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-fg-primary placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/25 transition"
              />
            </div>
          </section>

          {/* Section 2: Aturan Kerja Sama */}
          <section className="space-y-4 py-5">
            <div>
              <h3 className="text-[13px] font-bold tracking-tight text-fg-primary">
                Aturan Kerja Sama Anda
              </h3>
              <p className="mt-0.5 text-[12px] text-fg-muted">
                Dipakai sebagai acuan saat CekEndorse membantu memeriksa tawaran
                masuk.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="profile-primary-platform"
                  className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                >
                  Media Sosial Utama
                </label>
                <SelectCard
                  id="profile-primary-platform"
                  name="primaryPlatform"
                  value={primaryPlatform}
                  onChange={setPrimaryPlatform}
                  options={CREATOR_PLATFORM_OPTIONS}
                />
              </div>

              <div>
                <label
                  htmlFor="profile-max-revisions"
                  className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                >
                  Maksimal Revisi
                </label>
                <div className="flex h-10 w-full items-center justify-between gap-2 rounded-xl bg-brand-primary/6 px-2 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-primary/25">
                  <button
                    type="button"
                    disabled={(Number(maxRevisionsDefault) || 0) <= 0}
                    onClick={() =>
                      setMaxRevisionsDefault(
                        Math.max(0, (Number(maxRevisionsDefault) || 0) - 1),
                      )
                    }
                    aria-label="Kurangi maksimal revisi"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-fg-secondary shadow-btn transition-colors hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <div className="flex items-center justify-center gap-1 min-w-0">
                    <input
                      id="profile-max-revisions"
                      name="maxRevisionsDefault"
                      type="number"
                      min={0}
                      max={10}
                      value={maxRevisionsDefault}
                      onChange={(e) => setMaxRevisionsDefault(e.target.value)}
                      className="no-spinner w-9 bg-transparent text-center text-[13.5px] font-bold text-fg-primary tabular-nums focus:outline-none"
                    />
                    <span className="text-[12.5px] font-medium text-fg-muted">
                      kali
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={(Number(maxRevisionsDefault) || 0) >= 10}
                    onClick={() =>
                      setMaxRevisionsDefault(
                        Math.min(10, (Number(maxRevisionsDefault) || 0) + 1),
                      )
                    }
                    aria-label="Tambah maksimal revisi"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-fg-secondary shadow-btn transition-colors hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-usage-policy"
                  className="mb-1.5 block text-[12.5px] font-medium text-fg-secondary"
                >
                  Batas Hak Pakai
                </label>
                <input
                  id="profile-usage-policy"
                  name="usageRightsPolicy"
                  type="text"
                  value={usageRightsPolicy}
                  onChange={(e) => setUsageRightsPolicy(e.target.value)}
                  placeholder="Mis. 30 hari organik"
                  className={INPUT_BASE}
                />
              </div>
            </div>
          </section>

          {/* Section 3: Topik Konten */}
          <section className="space-y-3.5 py-5">
            <div>
              <h3 className="text-[13px] font-bold tracking-tight text-fg-primary">
                Topik &amp; Jenis Konten
              </h3>
              <p className="mt-0.5 text-[12px] text-fg-muted">
                Pilih satu atau lebih topik yang sering Anda bahas.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {CREATOR_NICHE_SUGGESTIONS.map((tag) => {
                const selected = niches.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleNiche(tag)}
                    className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium shadow-btn transition ${
                      selected
                        ? "bg-brand-primary text-white"
                        : "bg-white text-fg-secondary hover:bg-bg-subtle hover:text-fg-primary"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <input
                id="profile-custom-niche"
                name="customNiche"
                type="text"
                value={customNiche}
                onChange={(e) => setCustomNiche(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomNiche();
                  }
                }}
                placeholder="Tulis topik lain jika belum ada di atas..."
                className={`${INPUT_BASE} flex-1`}
              />
              <button
                type="button"
                onClick={handleAddCustomNiche}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-semibold text-brand-primary shadow-btn transition hover:bg-blue-50/70"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah
              </button>
            </div>
          </section>

          {/* Section 4: Akun Media Sosial */}
          <section className="space-y-3.5 py-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-[13px] font-bold tracking-tight text-fg-primary">
                  Akun Media Sosial Saya
                </h3>
                <p className="mt-0.5 text-[12px] text-fg-muted">
                  Hanya untuk catatan pribadi Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddChannel}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-semibold text-brand-primary shadow-btn transition hover:bg-blue-50/70"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Akun
              </button>
            </div>

            <div className="space-y-2.5">
              {socialChannels.map((ch, idx) => (
                <div
                  key={`${ch.platform}-${idx}`}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[135px_1fr_1fr_36px] sm:items-center"
                >
                  <SelectCard
                    id={`social-platform-${idx}`}
                    name={`socialPlatform_${idx}`}
                    ariaLabel="Pilih media sosial"
                    value={ch.platform}
                    onChange={(val) =>
                      handleChannelChange(idx, "platform", val)
                    }
                    options={CREATOR_PLATFORM_OPTIONS}
                  />

                  <input
                    id={`social-handle-${idx}`}
                    name={`socialHandle_${idx}`}
                    aria-label="Nama akun"
                    type="text"
                    value={ch.handle}
                    onChange={(e) =>
                      handleChannelChange(idx, "handle", e.target.value)
                    }
                    placeholder="@namaakun"
                    className={INPUT_BASE}
                  />

                  <input
                    id={`social-note-${idx}`}
                    name={`socialNote_${idx}`}
                    aria-label="Jenis konten"
                    type="text"
                    value={ch.note}
                    onChange={(e) =>
                      handleChannelChange(idx, "note", e.target.value)
                    }
                    placeholder="Mis. Reels & Story"
                    className={INPUT_BASE}
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveChannel(idx)}
                      aria-label="Hapus akun media sosial"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-fg-secondary shadow-btn transition hover:bg-red-50 hover:text-status-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border-default/60 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-fg-primary shadow-btn transition hover:bg-bg-subtle disabled:opacity-50"
          >
            Batal
          </button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSaving}
            loadingText="Menyimpan..."
          >
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </div>
  );
}
