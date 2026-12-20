import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { BrandMark } from "../UI/BrandMark";
import { Modal } from "../UI/Modal";
import { Button } from "../UI/Button";
import { ShieldCheck, FileText, LayoutGrid, CheckCircle2, Sparkles } from "lucide-react";

export type AppNavTab = "resumes" | "templates" | "profile" | "none";

interface AppShellProps {
  activeNav?: AppNavTab;
  children: React.ReactNode;
  /** Optional custom handler when Quick tour is triggered */
  onQuickTour?: () => void;
  /** Optional max width class for main container */
  maxWidthClass?: string;
}

const QUICK_TOUR_STEPS = [
  {
    title: "Start with your Resume outline",
    description:
      "Every resume opens on a clean section outline. Tap any section to edit without scrolling past unrelated fields, reorder with drag or keyboard, and hide or remove sections safely with Undo.",
    icon: FileText,
  },
  {
    title: "Compare templates with your real content",
    description:
      "Switch between Professional, Classic, Modern, Minimal, Academic, and Technical layouts using your actual resume data—and preview page count before applying.",
    icon: LayoutGrid,
  },
  {
    title: "Dial in layout & Direct edit",
    description:
      "Adjust typeface, text size, linked margins, and spacing in the Design tab. Turn on Direct edit above the live preview to click and edit text directly on the page.",
    icon: Sparkles,
  },
  {
    title: "Check ATS readiness & export PDF",
    description:
      "Review transparent contact and formatting checks with one-click Fix links, then download a crisp, watermark-free PDF matching your exact preview.",
    icon: CheckCircle2,
  },
];

export const getUserInitials = (fullName?: string | null, email?: string | null): string => {
  const source = (fullName || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const emailName = (email || "").split("@")[0];
  return (emailName.slice(0, 2) || "RB").toUpperCase();
};

export const AppShell: React.FC<AppShellProps> = ({
  activeNav = "none",
  children,
  onQuickTour,
  maxWidthClass = "max-w-[1280px]",
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const initials = getUserInitials(user?.fullName, user?.email);
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  const openTour = () => {
    if (onQuickTour) {
      onQuickTour();
      return;
    }
    setTourStep(0);
    setTourOpen(true);
  };

  const navPillClass = (isActive: boolean) =>
    `inline-flex items-center justify-center px-5 min-h-[42px] rounded-control text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
      isActive
        ? "bg-accent-soft text-accent border border-transparent"
        : "bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas"
    }`;

  const currentStep = QUICK_TOUR_STEPS[tourStep];
  const StepIcon = currentStep.icon;

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-surface border-b border-border-ui">
        <div className={`${maxWidthClass} mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4`}>
          {/* Left: Brand + Desktop Nav Pills */}
          <div className="flex items-center gap-6 lg:gap-10 min-w-0">
            <Link
              to="/dashboard"
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-control"
              aria-label="ResumeBuildr Home"
            >
              <BrandMark size="md" />
            </Link>

            <nav className="hidden md:flex items-center gap-2.5" aria-label="Primary navigation">
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className={navPillClass(activeNav === "resumes")}
                aria-current={activeNav === "resumes" ? "page" : undefined}
              >
                My resumes
              </button>
              <button
                type="button"
                onClick={() => navigate("/templates")}
                className={navPillClass(activeNav === "templates")}
                aria-current={activeNav === "templates" ? "page" : undefined}
              >
                Templates
              </button>
              <button
                type="button"
                onClick={openTour}
                className={navPillClass(false)}
              >
                Quick tour
              </button>
            </nav>
          </div>

          {/* Right: Admin (if applicable) + User Avatar */}
          <div className="flex items-center gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-control text-[13px] font-semibold bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas transition-colors"
                title="Open Admin CMS"
              >
                <ShieldCheck className="w-4 h-4 text-accent" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/profile")}
              aria-label="Account settings"
              aria-current={activeNav === "profile" ? "page" : undefined}
              className={`w-[42px] h-[42px] rounded-control flex items-center justify-center text-[14px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                activeNav === "profile"
                  ? "bg-accent text-white"
                  : "bg-accent-soft text-accent hover:bg-[#E2DCFF]"
              }`}
              title={user?.fullName || user?.email || "Account settings"}
            >
              {initials}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 w-full ${maxWidthClass} mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 md:pb-12`}>
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-border-ui px-3 py-2.5 grid grid-cols-3 gap-2"
        aria-label="Mobile navigation"
      >
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          aria-current={activeNav === "resumes" ? "page" : undefined}
          className={`min-h-[44px] rounded-control text-[14px] font-semibold transition-colors ${
            activeNav === "resumes"
              ? "bg-accent-soft text-accent"
              : "bg-surface text-ink border border-border-ui"
          }`}
        >
          Resumes
        </button>
        <button
          type="button"
          onClick={() => navigate("/templates")}
          aria-current={activeNav === "templates" ? "page" : undefined}
          className={`min-h-[44px] rounded-control text-[14px] font-semibold transition-colors ${
            activeNav === "templates"
              ? "bg-accent-soft text-accent"
              : "bg-surface text-ink border border-border-ui"
          }`}
        >
          Templates
        </button>
        <button
          type="button"
          onClick={openTour}
          className="min-h-[44px] rounded-control text-[14px] font-semibold bg-surface text-ink border border-border-ui hover:bg-canvas transition-colors"
        >
          Quick tour
        </button>
      </nav>

      {/* Skippable Quick Tour Modal */}
      <Modal
        isOpen={tourOpen}
        onClose={() => setTourOpen(false)}
        title="Quick tour"
        size="sm"
      >
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center flex-shrink-0">
              <StepIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wide text-accent">
                Step {tourStep + 1} of {QUICK_TOUR_STEPS.length}
              </p>
              <h3 className="text-[17px] font-bold text-ink">{currentStep.title}</h3>
            </div>
          </div>

          <p className="text-[14px] leading-relaxed text-ink-muted">
            {currentStep.description}
          </p>

          {/* Progress dots */}
          <div className="flex items-center gap-1.5 pt-1">
            {QUICK_TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setTourStep(idx)}
                aria-label={`Go to step ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === tourStep ? "w-6 bg-accent" : "w-2 bg-border-ui-strong"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border-ui">
            <Button variant="ghost" size="sm" onClick={() => setTourOpen(false)}>
              Skip
            </Button>
            <div className="flex items-center gap-2">
              {tourStep > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTourStep((s) => s - 1)}
                >
                  Back
                </Button>
              )}
              {tourStep < QUICK_TOUR_STEPS.length - 1 ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setTourStep((s) => s + 1)}
                >
                  Next
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setTourOpen(false)}
                >
                  Done
                </Button>
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AppShell;
