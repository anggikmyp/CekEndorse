import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { AuthProvider } from "@/features/auth/context/AuthContext";
import { AccountInactivePage } from "@/pages/auth/AccountInactivePage";
import { AuthCallbackPage } from "@/pages/auth/AuthCallbackPage";
import { ForbiddenPage } from "@/pages/auth/ForbiddenPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { WorkspacePlaceholderPage } from "@/pages/WorkspacePlaceholderPage";

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/register" replace />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/account-inactive" element={<AccountInactivePage />} />
          <Route path="/403" element={<ForbiddenPage />} />

          <Route
            path="/creator/dashboard"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <WorkspacePlaceholderPage
                  title="Workspace Creator"
                  subtitle="Ruang kerja terisolasi untuk meninjau tawaran, risiko & Approval Gate"
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/brand/dashboard"
            element={
              <ProtectedRoute allowedRoles={["brand"]}>
                <WorkspacePlaceholderPage
                  title="Portal Brand"
                  subtitle="Pantau tawaran sendiri & respons balasan resmi yang disetujui"
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/accounts"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <WorkspacePlaceholderPage
                  title="Admin Console (Metadata-Only)"
                  subtitle="Pengelolaan akun, tautan tawaran & log metadata"
                />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/register" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
