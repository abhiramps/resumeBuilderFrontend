import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ResumeBackendProvider } from "./contexts/ResumeBackendContext";
import { ToastProvider } from "./contexts/ToastContext";
import { UpgradePromptProvider } from "./contexts/UpgradePromptContext";
import { QueryProvider } from "./lib/QueryProvider";
import { router } from "./router";
import { SystemBanner } from "./components/common/SystemBanner";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { ToastViewport } from "./components/UI/ToastViewport";
import { UpgradePromptModal } from "./components/UI/UpgradePromptModal";
import "./index.css";

import { HelmetProvider } from "react-helmet-async";

const navigateViaRouter = (to: string) => {
  void router.navigate(to);
};

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <HelmetProvider>
        <QueryProvider>
          <ToastProvider>
            <UpgradePromptProvider>
              <AuthProvider>
                <ResumeBackendProvider>
                  <SystemBanner />
                  <RouterProvider router={router} />
                  <UpgradePromptModal onNavigate={navigateViaRouter} />
                  <ToastViewport onNavigate={navigateViaRouter} />
                </ResumeBackendProvider>
              </AuthProvider>
            </UpgradePromptProvider>
          </ToastProvider>
        </QueryProvider>
      </HelmetProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
