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
import { AgentLogsPage } from "@/pages/creator/AgentLogsPage";
import { AgentPlanDraftPage } from "@/pages/creator/AgentPlanDraftPage";
import { ApprovalDetailPage } from "@/pages/creator/ApprovalDetailPage";
import { ApprovalQueuePage } from "@/pages/creator/ApprovalQueuePage";
import { CreatorDashboardPage } from "@/pages/creator/CreatorDashboardPage";
import { CreatorProfilePage } from "@/pages/creator/CreatorProfilePage";
import { DealDetailPage } from "@/pages/creator/DealDetailPage";
import { DealsListPage } from "@/pages/creator/DealsListPage";
import { OfferDetailPage } from "@/pages/creator/OfferDetailPage";
import { OfferIntakePage } from "@/pages/creator/OfferIntakePage";
import { OfferListPage } from "@/pages/creator/OfferListPage";
import { PricingCalculatorPage } from "@/pages/creator/PricingCalculatorPage";
import { PrivacyPage } from "@/pages/creator/PrivacyPage";
import { RemindersPage } from "@/pages/creator/RemindersPage";
import { SchedulePage } from "@/pages/creator/SchedulePage";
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
                <PricingCalculatorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/schedule"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <SchedulePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/schedule/reminders"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <RemindersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/approvals"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <ApprovalQueuePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/approvals/draft"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <AgentPlanDraftPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/approvals/:id"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <ApprovalDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/deals"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <DealsListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/deals/:id"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <DealDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/agent-logs"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <AgentLogsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/privacy"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <PrivacyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/creator/profile"
            element={
              <ProtectedRoute allowedRoles={["creator"]}>
                <CreatorProfilePage />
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