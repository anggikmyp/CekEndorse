import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { BentoField } from "@/components/ui/BentoField";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { AuthShellLayout } from "@/features/auth/components/AuthShellLayout";
import { requestPasswordReset } from "@/features/auth/services/authApi";
import { validateEmail } from "@/features/auth/utils/authValidation";
import { ApiClientError } from "@/lib/apiClient";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState(null);
  const [formAlert, setFormAlert] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormAlert(null);

    const err = validateEmail(email);
    if (err) {
      setEmailError(err);
      return;
    }

    setEmailError(null);
    setIsSubmitting(true);

    try {
      await requestPasswordReset(email);
      setIsSent(true);
    } catch (error) {
      setFormAlert({
        tone: "error",
        title: "Gagal mengirim tautan",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Terjadi kesalahan saat memproses permintaan.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShellLayout>
      <div className="w-full lg:min-h-[calc(100vh-56px)] flex flex-col justify-center rounded-none lg:rounded-[28px] border-0 lg:border lg:border-border-default/80 bg-transparent lg:bg-bg-surface px-0 py-0 lg:px-12 lg:py-12 shadow-none lg:shadow-bento">
        <div className="w-full mx-auto max-w-[560px]">
          {isSent ? (
            <div className="py-4 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-status-success">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <h1 className="text-[24px] lg:text-[28px] font-bold tracking-[-0.02em] text-fg-primary">
                  Periksa Email Anda
                </h1>
                <p className="mx-auto max-w-md text-[13px] lg:text-[14px] text-fg-secondary leading-6">
                  Jika <span className="font-semibold text-fg-primary">{email.trim()}</span>{" "}
                  terdaftar di CekEndorse, kami telah mengirimkan tautan untuk
                  mengatur ulang kata sandi Anda.
                </p>
              </div>

              <div className="pt-2 space-y-3">
                <Link to="/login" className="block">
                  <Button variant="primary" fullWidth rightIcon={ArrowRight}>
                    Kembali ke Sign In
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={() => setIsSent(false)}
                  className="text-[13px] font-semibold text-brand-primary hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Gunakan email lain
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 text-left mb-8 lg:mb-8">
                <div className="space-y-1.5 lg:space-y-2">
                  <h1 className="text-[24px] lg:text-[28px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                    Lupa Kata Sandi
                  </h1>
                  <p className="text-[12px] lg:text-[14px] text-fg-muted lg:text-fg-secondary leading-5">
                    Masukkan email akun Anda untuk menerima tautan reset kata sandi.
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="hidden lg:flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-brand-primary text-white shadow-blue-cta"
                >
                  <ShieldCheck className="h-6 w-6" />
                </span>
              </div>

              {formAlert && (
                <div className="mb-5 lg:mb-6">
                  <InlineAlert
                    tone={formAlert.tone}
                    title={formAlert.title}
                    message={formAlert.message}
                  />
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <BentoField
                  label="Alamat Email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError(null);
                  }}
                  placeholder="nadya@pratama.id"
                  autoComplete="email"
                  error={emailError}
                  disabled={isSubmitting}
                />

                <div className="pt-4 lg:pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    isLoading={isSubmitting}
                    loadingText="Mengirim Tautan..."
                    rightIcon={ArrowRight}
                  >
                    Kirim Tautan Reset
                  </Button>
                </div>
              </form>

              <p className="text-center text-[12.5px] lg:text-[13px] text-fg-secondary mt-6">
                <Link
                  to="/login"
                  className="font-semibold text-brand-primary hover:text-blue-700 transition-colors no-underline inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Kembali ke Sign In
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </AuthShellLayout>
  );
}
