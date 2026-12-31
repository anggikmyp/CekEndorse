import { LandingPage } from "@/pages/public/LandingPage";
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
import { BrandDashboardPage } from "@/pages/brand/BrandDashboardPage";
import { BrandOfferDetailPage } from "@/pages/brand/BrandOfferDetailPage";
import { BrandOffersPage } from "@/pages/brand/BrandOffersPage";
import { CreatorDashboardPage } from "@/pages/creator/CreatorDashboardPage";
import { CreatorModulePlaceholderPage } from "@/pages/creator/CreatorModulePlaceholderPage";
import { OfferDetailPage } from "@/pages/creator/OfferDetailPage";
import { OfferIntakePage } from "@/pages/creator/OfferIntakePage";
import { OfferListPage } from "@/pages/creator/OfferListPage";
import { OfferLinkGate } from "@/pages/public/OfferLinkGate";
import { WorkspacePlaceholderPage } from "@/pages/WorkspacePlaceholderPage";

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/account-inactive" element={<AccountInactivePage />} />
          <Route path="/403" element={<ForbiddenPage />} />

          {/* Creator Workspace Routes */}
          <Route
            path="/creator/dashboard"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <CreatorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/offers"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <OfferListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/offers/new"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <OfferIntakePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/offers/:id"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <OfferDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/pricing"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <CreatorModulePlaceholderPage
                  phase="Phase F4.1"
                  title="Rate Card & Kalkulator Harga"
                  description="Pengaturan rate card privat dan kalkulator rekomendasi harga berbasis backend akan dibangun pada Phase F4.1."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/schedule"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <CreatorModulePlaceholderPage
                  phase="Phase F4.2"
                  title="Jadwal & Pengingat (WIB)"
                  description="Kalender jadwal tayang WIB, deteksi bentrok tanggal, dan pengingat akan dibangun pada Phase F4.2."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/approvals"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <CreatorModulePlaceholderPage
                  phase="Phase F5"
                  title="Approval Queue (Manual Gate)"
                  description="Antrean persetujuan human-in-the-loop untuk meninjau, mengedit, menyetujui, atau menolak aksi agen akan dibangun pada Phase F5."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/deals"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <CreatorModulePlaceholderPage
                  phase="Phase F7.1"
                  title="Deal Saya"
                  description="Pelacakan 6 status deal dan timeline perubahan status akan dibangun pada Phase F7.1."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/agent-logs"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <CreatorModulePlaceholderPage
                  phase="Phase F7.2"
                  title="Agent Logs (Safe Creator View)"
                  description="Riwayat aktivitas agen yang aman tanpa secret/token akan dibangun pada Phase F7.2."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/privacy"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <CreatorModulePlaceholderPage
                  phase="Phase F7.4"
                  title="Data Anda & Privasi"
                  description="Transparansi penyimpanan data, penghapusan tawaran, dan penghapusan akun akan dibangun pada Phase F7.4."
                />
              </ProtectedRoute>
            }
          />

          {/* Brand & Admin Workspace Routes */}
          <Route
            path="/brand/dashboard"
            element={
              <ProtectedRoute allowedRoles={["brand"]}>
                <BrandDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/brand/offers"
            element={
              <ProtectedRoute allowedRoles={["brand"]}>
                <BrandOffersPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/brand/offers/:id"
            element={
              <ProtectedRoute allowedRoles={["brand"]}>
                <BrandOfferDetailPage />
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

          {/* Public Routes */}
          <Route
            path="/offer/:token"
            element={
              <ProtectedRoute allowedRoles={["brand"]}>
                <OfferLinkGate />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/register" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}