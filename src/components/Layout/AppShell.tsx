import React, { useState, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { usePublicConfig } from "../../hooks/useTemplates";
import { BrandMark } from "../UI/BrandMark";
import { Modal } from "../UI/Modal";
import { Button } from "../UI/Button";
import {
  ShieldCheck,
  ListOrdered,
  LayoutGrid,
  MousePointerClick,
  Palette,
  Download,
  Check,
  ArrowRight,
  ArrowLeft,
  Crown,
} from "lucide-react";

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
    title: "Start from your Resume outline",
    description:
      "Every resume opens on a clean section outline. Tap any section to edit without scrolling past unrelated fields, drag or use keyboard arrows to reorder, and use ⋯ to hide, move, or remove with Undo.",
    tip: 'Use "Next section →" at the bottom of each form to step straight through your resume.',
    icon: ListOrdered,
  },
  {
    title: "Live A4 preview & Direct edit",
    description:
      "Changes render instantly on A4 paper and automatically scroll & highlight the section you are editing. Turn on Direct edit to click and edit text right on the resume canvas.",
    tip: "On mobile, opening any resume shows the live Preview first so you can review at a glance.",
    icon: MousePointerClick,
  },
  {
    title: "Compare templates with your content",
    description:
      "Switch between Professional, Classic, Modern, Minimal, Academic, and Technical layouts rendered with your actual resume—and inspect page count before applying.",
    tip: "Switching templates preserves all your sections and text.",
    icon: LayoutGrid,
  },
  {
    title: "Fine-tune Design & page margins",
    description:
      "Pick typeface, text size, line spacing, and page margins with presets or the precision range slider. Unlink margins for independent sides or expand Advanced typography.",
    tip: "All layout changes autosave automatically.",
    icon: Palette,
  },
  {
    title: "Transparent ATS check with Fix links",
    description:
      "ATS check separates contact details from formatting rules, explains every check plainly, and links Fix → straight to the exact field that needs attention.",
    tip: "Checks cover formatting and basic details without making misleading guarantees.",
    icon: ShieldCheck,
  },
  {
    title: "Versions, Share & watermark-free PDF",
    description:
      "Save role-specific version snapshots, create revocable recruiter links, back up to JSON, and download crisp A4 PDFs matching your exact preview.",
    tip: "You can also replay the interactive spotlight tour anytime from the editor ⋯ menu.",
    icon: Download,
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
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { resumes } = useResumeBackend();
  const { data: publicConfig } = usePublicConfig();
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const initials = getUserInitials(user?.fullName, user?.email);
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  const billingEnabled = Boolean(publicConfig?.billing?.enabled);
  const isFreeTier = (user?.subscriptionTier || "free") === "free";

  // Auto-open tour modal if ?tour=1 is passed (e.g., from Replay tour with 0 resumes)
  useEffect(() => {
    const tourParam = searchParams.get("tour");
    if (tourParam === "1" || tourParam === "true") {
      setTourStep(0);
      setTourOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("tour");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Keyboard navigation while tour modal is open
  useEffect(() => {
    if (!tourOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setTourStep((s) => Math.min(QUICK_TOUR_STEPS.length - 1, s + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setTourStep((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [tourOpen]);

  const latestResume =
    resumes.length > 0
      ? [...resumes].sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt).getTime() -
            new Date(a.updatedAt || a.createdAt).getTime()
        )[0]
      : null;

  const openTour = () => {
    if (onQuickTour) {
      onQuickTour();
      return;
    }
    setTourStep(0);
    setTourOpen(true);
  };

  const launchInteractiveEditorTour = () => {
    if (!latestResume) return;
    setTourOpen(false);
    navigate(`/editor/${latestResume.id}?tab=edit&tour=1`);
  };

  const navPillClass = (isActive: boolean) =>
    `inline-flex items-center justify-center px-3 lg:px-5 min-h-[42px] rounded-control text-[14px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
      isActive
        ? "bg-accent-soft text-accent border border-transparent"
        : "bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas"
    }`;

  const currentStep = QUICK_TOUR_STEPS[tourStep];
  const StepIcon = currentStep.icon;
  const progressPercent = Math.round(((tourStep + 1) / QUICK_TOUR_STEPS.length) * 100);

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink flex flex-col">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-surface border-b border-border-ui">
        <div
          className={`${maxWidthClass} mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4`}
        >
          {/* Left: Brand + Desktop Nav Pills */}
          <div className="flex items-center gap-3 md:gap-4 lg:gap-10 min-w-0">
            <Link
              to="/dashboard"
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-control min-w-0 flex-shrink-0"
              aria-label="ResumeBuildr Home"
            >
              <BrandMark
                size="md"
                className="gap-2 sm:gap-2.5 [&>span:first-child]:w-8 [&>span:first-child]:h-8 sm:[&>span:first-child]:w-9 sm:[&>span:first-child]:h-9 [&>span:last-child]:text-[16px] sm:[&>span:last-child]:text-[18px]"
              />
            </Link>

            <nav className="hidden md:flex items-center gap-1.5 lg:gap-2.5" aria-label="Primary navigation">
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
              <button type="button" onClick={openTour} className={navPillClass(false)}>
                Quick tour
              </button>
            </nav>
          </div>

          {/* Right: Upgrade (if billing enabled) + Admin + User Avatar */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 flex-shrink-0">
            {billingEnabled && (
              <button
                type="button"
                onClick={() => navigate("/pricing")}
                className={`inline-flex items-center justify-center gap-1.5 w-10 h-10 lg:w-auto lg:h-auto lg:px-3.5 lg:min-h-[42px] rounded-control text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                  isFreeTier
                    ? "bg-accent text-white hover:bg-accent-hover shadow-sm"
                    : "bg-accent-soft text-accent border border-transparent hover:bg-[#E2DCFF]"
                }`}
                title={isFreeTier ? "Upgrade to Pro" : "View Plan & Pricing"}
                aria-label={isFreeTier ? "Upgrade to Pro" : "View Plan & Pricing"}
              >
                <Crown className="w-4 h-4 flex-shrink-0" />
                <span className="hidden lg:inline">
                  {isFreeTier ? "Upgrade" : user?.subscriptionTier?.toUpperCase() || "Pro"}
                </span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className="inline-flex items-center justify-center gap-1.5 w-10 h-10 lg:w-auto lg:h-auto lg:px-3.5 lg:min-h-[42px] rounded-control text-[13px] font-semibold whitespace-nowrap bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                title="Open Admin CMS"
                aria-label="Open Admin CMS"
              >
                <ShieldCheck className="w-4 h-4 text-accent flex-shrink-0" />
                <span className="hidden lg:inline">Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/profile")}
              aria-label="Account settings"
              aria-current={activeNav === "profile" ? "page" : undefined}
              className={`w-10 h-10 sm:w-[42px] sm:h-[42px] rounded-control flex items-center justify-center text-[13px] sm:text-[14px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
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
      <main
        className={`flex-1 w-full ${maxWidthClass} mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-12`}
      >
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-border-ui px-2.5 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] grid grid-cols-3 gap-1.5"
        aria-label="Mobile navigation"
      >
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          aria-current={activeNav === "resumes" ? "page" : undefined}
          className={`min-h-[44px] px-1.5 rounded-control text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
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
          className={`min-h-[44px] px-1.5 rounded-control text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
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
          className="min-h-[44px] px-1.5 rounded-control text-[13px] font-semibold whitespace-nowrap bg-surface text-ink border border-border-ui hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Quick tour
        </button>
      </nav>

      {/* Polished Quick Tour Modal (synced with the new Editor spotlight tour) */}
      <Modal
        isOpen={tourOpen}
        onClose={() => setTourOpen(false)}
        title="Quick tour"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center flex-shrink-0">
              <StepIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-accent">
                Step {tourStep + 1} of {QUICK_TOUR_STEPS.length}
              </p>
              <h3 className="text-[17px] font-bold text-ink leading-snug">
                {currentStep.title}
              </h3>
            </div>
          </div>

          <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p className="text-[14px] leading-relaxed text-ink-muted">
            {currentStep.description}
          </p>

          {currentStep.tip && (
            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-control bg-accent-soft/70 border border-accent-border/20">
              <Check className="w-4 h-4 text-accent stroke-[2.5] flex-shrink-0 mt-0.5" />
              <p className="text-[13px] font-medium text-ink leading-snug">
                {currentStep.tip}
              </p>
            </div>
          )}

          {/* Progress dots */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center">
              {QUICK_TOUR_STEPS.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setTourStep(idx)}
                  aria-label={`Go to step ${idx + 1}: ${s.title}`}
                  className="min-h-[32px] px-1 inline-flex items-center justify-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                >
                  <span
                    className={`h-2 rounded-full transition-all ${
                      idx === tourStep
                        ? "w-6 bg-accent"
                        : idx < tourStep
                        ? "w-2 bg-accent/45 group-hover:bg-accent/70"
                        : "w-2 bg-border-ui-strong group-hover:bg-ink-muted"
                    }`}
                  />
                </button>
              ))}
            </div>

            {latestResume && (
              <button
                type="button"
                onClick={launchInteractiveEditorTour}
                className="min-h-[36px] px-1 text-[13px] font-semibold text-accent hover:underline"
              >
                Try in editor →
              </button>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border-ui">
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
                  <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                  Back
                </Button>
              )}
              {tourStep < QUICK_TOUR_STEPS.length - 1 ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setTourStep((s) => s + 1)}
                >
                  <span>Next</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setTourOpen(false)}
                >
                  <Check className="w-3.5 h-3.5 mr-1.5" />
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
