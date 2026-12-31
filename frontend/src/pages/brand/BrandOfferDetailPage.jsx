import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getBrandOffer, respondBrandOffer } from "@/features/brand/brandApi";
import { BrandNav } from "@/features/brand/BrandNav";
import { statuses } from "@/features/brand/statuses";

const wib = (value) =>
  `${new Date(value).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })} WIB`;

const choices = {
  agree: ["Setuju dengan Penawaran Kreator", "bg-emerald-600 text-white"],
  negotiate: ["Nego (Ajukan Balasan)", "bg-blue-600 text-white"],
  reject: ["Tolak Tawaran", "border border-red-200 text-red-600"],
};

export function BrandOfferDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [decision, setDecision] = useState(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(
    () => getBrandOffer(id).then(setData).catch((err) => setError(err.message || "Gagal memuat tawaran.")),
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function send() {
    setSending(true);
    setError("");
    try {
      await respondBrandOffer(id, decision, message.trim());
      setDecision(null);
      setMessage("");
      await load();
    } catch (err) {
      setError(err.message || "Respons gagal dikirim.");
    } finally {
      setSending(false);
    }
  }

  if (!data) {
    return (
      <div className="min-h-screen p-4 lg:pl-32">
        <BrandNav />
        <p className="text-sm text-slate-600">{error || "Memuat..."}</p>
      </div>
    );
  }

  const { offer, messages } = data;
  const [statusLabel] = statuses[offer.status] || [offer.status];
  const budget = offer.budgetAmount == null ? "Belum ditentukan" : `Rp ${offer.budgetAmount.toLocaleString("id-ID")}`;
  // Sama seperti aturan backend: hanya dua status ini yang bisa dijawab
  const canRespond = ["replied", "negotiating"].includes(offer.status);

  return (
    <div className="min-h-screen p-4 pb-28 lg:pb-8 lg:pl-32">
      <BrandNav />
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Detail Tawaran ({offer.id})</h1>
          <p className="text-sm text-slate-500">Hanya menampilkan balasan kreator yang telah disetujui.</p>
        </div>
        <span className="rounded-full bg-amber-100 px-4 py-2 text-xs font-semibold text-amber-800">Status: {statusLabel}</span>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_460px]">
        <section className="rounded-3xl bg-white p-6">
          <div className="rounded-2xl bg-slate-100 p-4">
            <h2 className="font-bold text-slate-900">Tawaran yang Anda Kirim</h2>
            <p className="text-sm text-blue-700">{offer.brandName} · Anggaran awal {budget}</p>
            <p className="text-xs text-slate-500">Dikirim {wib(offer.createdAt)}</p>
          </div>

          <ul className="mt-4 space-y-3">
            {messages.map((item) => (
              <li key={item.id} className={`rounded-2xl border p-4 ${item.senderRole === "creator" ? "border-emerald-200 bg-emerald-50" : "border-slate-200"}`}>
                <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  {item.senderRole === "creator" && <img src="/icons/WBR3.png" alt="" width={18} height={18} />}
                  {item.senderRole === "creator" ? "Balasan Resmi Kreator (Disetujui)" : "Respons Anda"}
                </p>
                <p className="text-xs text-slate-500">{wib(item.createdAt)}</p>
                <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-800">{item.body}</p>
              </li>
            ))}
          </ul>
          {messages.length === 0 && <p className="mt-4 text-sm text-slate-500">Belum ada balasan resmi dari kreator.</p>}
          {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-600">{error}</p>}

          {canRespond && (
            <div className="mt-5">
              <h3 className="mb-2 text-sm font-bold text-slate-900">Respons Brand Anda terhadap Balasan Ini</h3>
              <div className="flex flex-wrap gap-3">
                {Object.entries(choices).map(([key, [label, style]]) => (
                  <button key={key} type="button" disabled={sending} onClick={() => setDecision(key)} className={`rounded-full px-5 py-3 text-sm font-semibold ${style}`}>
                    {label}
                  </button>
                ))}
              </div>
              {decision && (
                <div className="mt-4 rounded-2xl bg-slate-100 p-4">
                  <label className="block text-sm font-semibold text-slate-700">
                    {decision === "negotiate" ? "Pesan negosiasi *" : "Pesan (opsional)"}
                    <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={4000} rows={3} className="mt-2 w-full rounded-xl bg-white p-3 font-normal" />
                  </label>
                  <div className="mt-3 flex gap-4">
                    <button type="button" onClick={send} disabled={sending || (decision === "negotiate" && !message.trim())} className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
                      {sending ? "Mengirim..." : `Kirim: ${choices[decision][0]}`}
                    </button>
                    <button type="button" onClick={() => setDecision(null)} disabled={sending} className="text-sm font-semibold text-slate-600">Batal</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <aside className="rounded-3xl bg-gradient-to-b from-blue-600 to-blue-400 p-6 text-white">
          <h2 className="font-bold">Ringkasan Status Tawaran</h2>
          <div className="mt-3 rounded-2xl bg-white/10 p-4">
            <p className="text-xs">Anggaran Awal Anda</p>
            <p className="text-2xl font-bold">{budget}</p>
          </div>
          <p className="mt-4 text-xs leading-5">Catatan privasi: Portal Brand hanya menampilkan balasan yang sudah disetujui kreator (tanpa rate card, harga minimum, draf internal, atau log agen kreator).</p>
        </aside>
      </div>
    </div>
  );
}