import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { BentoField } from "@/components/ui/BentoField";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { AuthShellLayout } from "@/features/auth/components/AuthShellLayout";
import { useAuth } from "@/features/auth/context/AuthContext";
import { getRoleHomePath } from "@/features/auth/services/authApi";
import { validateLogin } from "@/features/auth/utils/authValidation";
import { ApiClientError } from "@/lib/apiClient";

const ENABLE_PASSWORD_RESET =
  import.meta.env.VITE_ENABLE_PASSWORD_RESET === "true";

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { profile, isAuthenticated, login } = useAuth();

  const [values, setValues] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formAlert, setFormAlert] = useState(() => {
    if (searchParams.get("reason") === "session_expired") {
      return {
        tone: "warning",
        title: "Sesi Anda telah berakhir",
        message: "Silakan masuk kembali untuk melanjutkan pekerjaan Anda.",
      };
    }
    return null;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && profile?.role) {
      navigate(getRoleHomePath(profile.role), { replace: true });
    }
  }, [isAuthenticated, profile, navigate]);

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormAlert(null);

    const errors = validateLogin(values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await login(values);
      if (result.profile?.role) {
        navigate(getRoleHomePath(result.profile.role), { replace: true });
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.status === 403) {
          navigate("/account-inactive", { replace: true });
          return;
        }
        setFormAlert({
          tone: error.status === 429 ? "warning" : "error",
          title:
            error.status === 401
              ? "Gagal masuk"
              : "Tidak dapat memproses login",
          message: error.message,
        });
      } else {
        setFormAlert({
          tone: "error",
          title: "Terjadi kesalahan",
          message: "Gagal masuk ke CekEndorse. Silakan coba lagi.",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShellLayout
      topActionLabel="Beranda"
      topActionTo="/"
      topActionTone="neutral"
    >
      <div className="w-full lg:min-h-[calc(100vh-56px)] flex flex-col justify-center rounded-[28px] border border-border-default/80 bg-bg-surface px-6 py-8 sm:px-10 lg:px-12 lg:py-12 shadow-bento">
        <div className="w-full mx-auto max-w-[560px] space-y-6">
          <div className="text-left lg:text-center space-y-3 pb-4">
            <h1 className="text-[26px] lg:text-[28px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
              Masuk ke CekEndorse
            </h1>
            <p className="text-[13px] lg:text-[14px] text-fg-secondary leading-5">
              <span className="lg:hidden">
                Gunakan akun Creator atau Brand Anda untuk membuka ruang kerja
                terisolasi.
              </span>
              <span className="hidden lg:inline">
                Gunakan email dan kata sandi akun Creator atau Brand Anda.
              </span>
            </p>
          </div>

          {formAlert && (
            <InlineAlert
              tone={formAlert.tone}
              title={formAlert.title}
              message={formAlert.message}
            />
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <BentoField
              label="Alamat Email"
              name="email"
              type="email"
              value={values.email}
              onChange={handleChange}
              placeholder="nadya@pratama.id"
              autoComplete="email"
              error={fieldErrors.email}
              disabled={isSubmitting}
            />

            <BentoField
              label="Kata Sandi"
              name="password"
              type="password"
              value={values.password}
              onChange={handleChange}
              placeholder="Masukkan kata sandi"
              autoComplete="current-password"
              error={fieldErrors.password}
              disabled={isSubmitting}
              labelAction={
                ENABLE_PASSWORD_RESET ? (
                  <Link
                    to="/forgot-password"
                    className="text-[12px] font-semibold text-brand-primary hover:text-blue-700 transition-colors no-underline"
                  >
                    Lupa kata sandi?
                  </Link>
                ) : null
              }
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                fullWidth
                isLoading={isSubmitting}
                loadingText="Memverifikasi..."
                rightIcon={ArrowRight}
              >
                Masuk ke Ruang Kerja
              </Button>
            </div>
          </form>

          <p className="text-center text-[13px] text-fg-secondary pt-1">
            Belum punya akun?{" "}
            <Link
              to="/register"
              className="font-semibold text-brand-primary hover:text-blue-700 transition-colors no-underline inline-flex items-center gap-1"
            >
              <span className="lg:hidden">Daftar Creator / Brand</span>
              <span className="hidden lg:inline">
                Daftar sebagai Creator atau Brand
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </p>
        </div>
      </div>
    </AuthShellLayout>
  );
}
