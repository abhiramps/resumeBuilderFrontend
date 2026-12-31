/**
 * Router Configuration
 * Defines all application routes
 */

import React, { Suspense, lazy } from "react";
import { createBrowserRouter, Navigate, useLocation } from "react-router-dom";
import {
  LandingPage,
  LoginPage,
  SignupPage,
  ForgotPasswordPage,
  EmailConfirmPage,
  DashboardPage,
  TemplatesPage,
  ProfilePage,
  EditorPage,
  SharePage,
  VersionsPage,
  TermsPage,
  PrivacyPolicyPage,
  OAuthCallbackPage,
  ResetPasswordPage,
  VerifyEmailPage,
  PricingPage,
  NotFoundPage,
} from "../pages";
import { useAuth } from "../contexts/AuthContext";
import { ResumeProvider } from "../contexts/ResumeContext";
import { RouteErrorFallback } from "../components/common/ErrorBoundary";

// Lazy-loaded Admin CMS chunks (never bundled into regular user pages)
const AdminLayout = lazy(() => import("../components/Admin/AdminLayout"));
const AdminDashboardPage = lazy(() => import("../pages/admin/AdminDashboardPage"));
const AdminTemplatesPage = lazy(() => import("../pages/admin/AdminTemplatesPage"));
const AdminTemplateEditorPage = lazy(() => import("../pages/admin/AdminTemplateEditorPage"));
const AdminUsersPage = lazy(() => import("../pages/admin/AdminUsersPage"));
const AdminUserDetailPage = lazy(() => import("../pages/admin/AdminUserDetailPage"));
const AdminResumesPage = lazy(() => import("../pages/admin/AdminResumesPage"));
const AdminResumeDetailPage = lazy(() => import("../pages/admin/AdminResumeDetailPage"));
const AdminAuditLogsPage = lazy(() => import("../pages/admin/AdminAuditLogsPage"));
const AdminSettingsPage = lazy(() => import("../pages/admin/AdminSettingsPage"));
const AdminPlansPage = lazy(() => import("../pages/admin/AdminPlansPage"));
const AdminBillingPage = lazy(() => import("../pages/admin/AdminBillingPage"));
const PublicResumePage = lazy(() => import("../pages/PublicResumePage"));

const AdminSuspenseFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-canvas">
    <div className="animate-spin rounded-full h-10 w-10 border-2 border-accent border-t-transparent"></div>
  </div>
);

// Admin Route Guard
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <AdminSuspenseFallback />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Suspense fallback={<AdminSuspenseFallback />}>{children}</Suspense>;
};

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-accent border-t-transparent"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Public Route Component (redirect to dashboard if authenticated)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isInitializing, pendingVerificationEmail } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-accent border-t-transparent"></div>
      </div>
    );
  }

  // Allow staying on signup page if verification is pending
  // This prevents redirect to dashboard when user hasn't verified email yet
  if (pendingVerificationEmail && location.pathname === "/signup") {
    return <>{children}</>;
  }

  if (isAuthenticated) {
    const redirectParam = new URLSearchParams(location.search).get("redirect");
    const safeRedirect =
      redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
        ? redirectParam
        : "/dashboard";
    return <Navigate to={safeRedirect} replace />;
  }

  return <>{children}</>;
};

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorFallback />,
    children: [
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/terms",
    element: <TermsPage />,
  },
  {
    path: "/privacy-policy",
    element: <PrivacyPolicyPage />,
  },
  {
    path: "/pricing",
    element: <PricingPage />,
  },
  {
    path: "/login",
    element: (
      <PublicRoute>
        <LoginPage />
      </PublicRoute>
    ),
  },
  {
    path: "/signup",
    element: (
      <PublicRoute>
        <SignupPage />
      </PublicRoute>
    ),
  },
  {
    path: "/forgot-password",
    element: (
      <PublicRoute>
        <ForgotPasswordPage />
      </PublicRoute>
    ),
  },
  {
    path: "/reset-password",
    element: <ResetPasswordPage />,
  },
  {
    path: "/auth/confirm",
    element: <EmailConfirmPage />,
  },
  {
    path: "/auth/callback",
    element: <OAuthCallbackPage />,
  },
  {
    path: "/verify",
    element: <VerifyEmailPage />,
  },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/templates",
    element: (
      <ProtectedRoute>
        <TemplatesPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/profile",
    element: (
      <ProtectedRoute>
        <ProfilePage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/editor/:id",
    element: (
      <ProtectedRoute>
        <ResumeProvider>
          <EditorPage />
        </ResumeProvider>
      </ProtectedRoute>
    ),
  },
  {
    path: "/share/:id",
    element: (
      <ProtectedRoute>
        <SharePage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/public/:slug",
    element: (
      <Suspense fallback={<AdminSuspenseFallback />}>
        <PublicResumePage />
      </Suspense>
    ),
  },
  {
    path: "/versions/:id",
    element: (
      <ProtectedRoute>
        <VersionsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/admin",
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
    children: [
      {
        index: true,
        element: <AdminDashboardPage />,
      },
      {
        path: "templates",
        element: <AdminTemplatesPage />,
      },
      {
        path: "templates/new",
        element: <AdminTemplateEditorPage />,
      },
      {
        path: "templates/:id",
        element: <AdminTemplateEditorPage />,
      },
      {
        path: "users",
        element: <AdminUsersPage />,
      },
      {
        path: "users/:id",
        element: <AdminUserDetailPage />,
      },
      {
        path: "resumes",
        element: <AdminResumesPage />,
      },
      {
        path: "resumes/:id",
        element: <AdminResumeDetailPage />,
      },
      {
        path: "audit-logs",
        element: <AdminAuditLogsPage />,
      },
      {
        path: "settings",
        element: <AdminSettingsPage />,
      },
      {
        path: "plans",
        element: <AdminPlansPage />,
      },
      {
        path: "billing",
        element: <AdminBillingPage />,
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
    ],
  },
]);
