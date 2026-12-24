import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { AuthIllustration } from "@/features/auth/components/AuthIllustration";
import { AuthShellLayout } from "@/features/auth/components/AuthShellLayout";
import { BrandRegisterFields } from "@/features/auth/components/BrandRegisterFields";
import { CreatorRegisterFields } from "@/features/auth/components/CreatorRegisterFields";
import { RoleSelectorCards } from "@/features/auth/components/RoleSelectorCards";
import { useAuth } from "@/features/auth/context/AuthContext";
import { getRoleHomePath } from "@/features/auth/services/authApi";
import {
  validateBrandRegister,
  validateCreatorRegister,
} from "@/features/auth/utils/authValidation";
import { ApiClientError } from "@/lib/apiClient";

const INITIAL_CREATOR = {
  displayName: "",
  email: "",
  password: "",
  primaryPlatform: "",
};

const INITIAL_BRAND = {
  brandName: "",
  email: "",
  password: "",
  businessCategory: "",
};

export function RegisterPage() {
  const navigate = useNavigate();
  const { profile, isAuthenticated, registerCreator, registerBrand } =
    useAuth();

  const [selectedRole, setSelectedRole] = useState("creator");
  const [creatorValues, setCreatorValues] = useState(INITIAL_CREATOR);
  const [brandValues, setBrandValues] = useState(INITIAL_BRAND);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formAlert, setFormAlert] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailConfirmSent, setEmailConfirmSent] = useState(false);

  useEffect(() => {
    if (isAuthenticated && profile?.role) {
      navigate(getRoleHomePath(profile.role), { replace: true });
    }
  }, [isAuthenticated, profile, navigate]);

  function handleRoleChange(role) {
    if (role === selectedRole || isSubmitting) {
      return;
    }
    setSelectedRole(role);
    setFieldErrors({});
    setFormAlert(null);
  }

  function handleCreatorChange(e) {
    const { name, value } = e.target;
    setCreatorValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function handleBrandChange(e) {
    const { name, value } = e.target;
    setBrandValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormAlert(null);

    const validationErrors =
      selectedRole === "creator"
        ? validateCreatorRegister(creatorValues)
        : validateBrandRegister(brandValues);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result =
        selectedRole === "creator"
          ? await registerCreator(creatorValues)
          : await registerBrand(brandValues);

      if (result.requiresEmailConfirmation) {
        setEmailConfirmSent(true);
        return;
      }

      if (result.profile?.role) {
        navigate(getRoleHomePath(result.profile.role), { replace: true });
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.status === 400 && error.details?.fieldErrors) {
          const serverErrors = {};
          for (const [key, messages] of Object.entries(
            error.details.fieldErrors,
          )) {
            if (Array.isArray(messages) && messages.length > 0) {
              serverErrors[key] = messages[0];
            }
          }
          setFieldErrors(serverErrors);
        } else if (error.status === 409) {
          setFieldErrors({
            email:
              "Email sudah terdaftar. Silakan masuk atau gunakan email lain.",
          });
        } else if (error.status === 429) {
          setFormAlert({
            tone: "warning",
            title: "Terlalu banyak percobaan",
            message:
              "Batas pendaftaran tercapai sementara. Tunggu beberapa menit sebelum mencoba lagi.",
          });
        } else {
          setFormAlert({
            tone: "error",
            title: "Pendaftaran gagal",
            message: error.message,
          });
        }
      } else {
        setFormAlert({
          tone: "error",
          title: "Terjadi kesalahan",
          message: "Gagal membuat akun. Silakan coba lagi.",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShellLayout aside={<AuthIllustration />}>
      <div className="w-full lg:min-h-[calc(100vh-56px)] flex flex-col justify-center rounded-none lg:rounded-[28px] border-0 lg:border lg:border-border-default/80 bg-transparent lg:bg-bg-surface px-0 py-2 lg:px-12 lg:py-12 shadow-none lg:shadow-bento">
        <div className="w-full max-w-[640px] mx-auto">
          {emailConfirmSent ? (
            <div className="py-6 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-status-success">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <h1 className="text-[24px] lg:text-[28px] font-bold tracking-[-0.02em] text-fg-primary">
                  Akun Berhasil Dibuat
                </h1>
                <p className="mx-auto max-w-md text-[14px] text-fg-secondary leading-6">
                  Periksa kotak masuk email Anda untuk mengonfirmasi alamat
                  email sebelum masuk ke ruang kerja CekEndorse.
                </p>
              </div>
              <div className="pt-2">
                <Link to="/login">
                  <Button variant="primary" rightIcon={ArrowRight}>
                    Lanjut ke Halaman Masuk
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-0 lg:space-y-5">
              <div className="flex items-center justify-between gap-4 text-left mb-7 lg:mb-0 lg:pb-4">
                <div className="space-y-1.5 lg:space-y-2">
                  <h1 className="text-[24px] lg:text-[28px] font-bold tracking-[-0.02em] text-fg-primary leading-tight">
                    Register
                  </h1>
                  <p className="text-[12px] lg:text-[14px] text-fg-muted lg:text-fg-secondary leading-5">
                    Lengkapi data di bawah ini untuk membuat akun baru.
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 lg:h-12 lg:w-12 shrink-0 items-center justify-center rounded-[14px] bg-brand-primary text-white shadow-blue-cta"
                >
                  <ShieldCheck className="h-5 w-5 lg:h-6 lg:w-6" />
                </span>
              </div>

              <div className="mb-5 lg:mb-0">
                <RoleSelectorCards
                  selectedRole={selectedRole}
                  onSelectRole={handleRoleChange}
                  disabled={isSubmitting}
                />
              </div>

              {formAlert && (
                <div className="mb-4 lg:mb-0">
                  <InlineAlert
                    tone={formAlert.tone}
                    title={formAlert.title}
                    message={formAlert.message}
                  />
                </div>
              )}

              <div className="lg:min-h-[324px]">
                {selectedRole === "creator" ? (
                  <CreatorRegisterFields
                    values={creatorValues}
                    errors={fieldErrors}
                    onChange={handleCreatorChange}
                    disabled={isSubmitting}
                  />
                ) : (
                  <BrandRegisterFields
                    values={brandValues}
                    errors={fieldErrors}
                    onChange={handleBrandChange}
                    disabled={isSubmitting}
                  />
                )}
              </div>

              <div className="mt-7 lg:mt-0 lg:pt-1 space-y-6 lg:space-y-4">
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  isLoading={isSubmitting}
                  loadingText="Membuat Akun..."
                  rightIcon={ArrowRight}
                >
                  Sign Up
                </Button>

                <p className="text-center text-[12.5px] lg:text-[13px] text-fg-secondary">
                  Sudah punya akun?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-brand-primary hover:text-blue-700 transition-colors no-underline inline-flex items-center gap-1"
                  >
                    Sign In{" "}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </AuthShellLayout>
  );
}
