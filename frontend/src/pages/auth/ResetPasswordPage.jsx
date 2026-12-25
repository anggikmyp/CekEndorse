import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { BentoField } from "@/components/ui/BentoField";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { AuthShellLayout } from "@/features/auth/components/AuthShellLayout";
import { updatePassword } from "@/features/auth/services/authApi";
import { validatePassword } from "@/features/auth/utils/authValidation";
import { ApiClientError } from "@/lib/apiClient";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formAlert, setFormAlert] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormAlert(null);

    const errors = {};
    const passErr = validatePassword(password);
    if (passErr) {
      errors.password = passErr;
    }
    if (!confirmPassword) {
      errors.confirmPassword = "Konfirmasi kata sandi wajib diisi.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Konfirmasi kata sandi tidak cocok.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await updatePassword(password);
      setIsSuccess(true);
    } catch (error) {
      setFormAlert({
        tone: "error",
        title: "Gagal memperbarui kata sandi",
        message:
          error instanceof ApiClientError
            ? error.message
            : "Terjadi kesalahan saat memperbarui kata sandi.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShellLayout>
      <div className="w-full lg:min-h-[calc(100vh-56px)] flex flex-col justify-center rounded-none lg:rounded-[28px] border-0 lg:border lg:border-border-default/80 bg-transparent lg:bg-bg-surface px-0 py-0 lg:px-12 lg:py-12 shadow-none lg:shadow-bento">
        <div className="w-full mx-auto max-w-[560px]">
          {isSuccess ? (
            <div className="py-4 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-status-success">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <h1 className="text-[24px] lg:text-[28px] font-bold tracking-[-0.02em] text-fg-primary">
                  Kata Sandi Diperbarui
                </h1>
                <p className="mx-auto max-w-md text-[13px] lg:text-[14px] text-fg-secondary leading-6">
                  Kata sandi baru Anda sudah tersimpan. Silakan masuk kembali
                  menggunakan kata sandi baru tersebut.
                </p>
              </div>
              <div className="pt-2">
                <Button
                  variant="primary"
                  fullWidth
                  rightIcon={ArrowRight}
                  onClick={() => navigate("/login", { replace: true })}
                >
                  Masuk Sekarang
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 text-left mb-8">
                <div className="space-y-1.5 lg:space-y-2">
                  <h1 className="text-[24px] lg:text-[28px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                    Atur Kata Sandi Baru
                  </h1>
                  <p className="text-[12px] lg:text-[14px] text-fg-muted lg:text-fg-secondary leading-5">
                    Buat kata sandi baru minimal 8 karakter untuk akun Anda.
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
                  label="Kata Sandi Baru (Min. 8 karakter)"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder="Minimal 8 karakter"
                  autoComplete="new-password"
                  error={fieldErrors.password}
                  disabled={isSubmitting}
                />

                <BentoField
                  label="Konfirmasi Kata Sandi"
                  name="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        confirmPassword: undefined,
                      }));
                    }
                  }}
                  placeholder="Ulangi kata sandi baru"
                  autoComplete="new-password"
                  error={fieldErrors.confirmPassword}
                  disabled={isSubmitting}
                />

                <div className="pt-4 lg:pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    isLoading={isSubmitting}
                    loadingText="Menyimpan..."
                    rightIcon={ArrowRight}
                  >
                    Simpan Kata Sandi Baru
                  </Button>
                </div>
              </form>

              <p className="text-center text-[12.5px] lg:text-[13px] text-fg-secondary mt-6">
                <Link
                  to="/login"
                  className="font-semibold text-brand-primary hover:text-blue-700 transition-colors no-underline"
                >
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
