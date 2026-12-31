import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ChevronRight, Menu, X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { BrandMark } from "../UI/BrandMark";
import type { BreadcrumbItem } from "../../seo/catalog";
import { PUBLIC_TEMPLATES } from "../../seo/catalog";

interface PublicLayoutProps {
  children: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
}

const NAV_LINKS = [
  { to: "/resume-templates", label: "Templates" },
  { to: "/ats-resume-checker", label: "ATS Checker" },
  { to: "/ai-resume-builder", label: "AI Builder" },
  { to: "/ats-resume-guide", label: "ATS Guide" },
  { to: "/pricing", label: "Pricing" },
];

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children, breadcrumbs }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-control focus:bg-accent focus:text-white focus:font-semibold"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 h-16 bg-surface/90 backdrop-blur-md border-b border-border-ui">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link to="/" aria-label="ResumeBuildr home">
            <BrandMark size="md" />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 text-[14px] font-semibold">
            {NAV_LINKS.map((item) => {
              const active =
                location.pathname === item.to ||
                (item.to === "/resume-templates" &&
                  location.pathname.startsWith("/resume-templates/"));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`transition-colors ${
                    active ? "text-accent" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2.5">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center px-5 min-h-[42px] rounded-control bg-accent text-white text-[13px] font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  My resumes
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-4 min-h-[42px] rounded-control bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/signup"
                    className="inline-flex items-center justify-center px-5 min-h-[42px] rounded-control bg-accent text-white hover:bg-accent-hover text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    Get started free
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-menu"
              className="lg:hidden w-11 h-11 rounded-control flex items-center justify-center text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            id="public-mobile-menu"
            className="lg:hidden bg-surface border-b border-border-ui px-4 py-4 space-y-3 shadow-lg"
          >
            <div className="flex flex-col space-y-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="px-3 py-2.5 rounded-control text-[15px] font-semibold text-ink hover:bg-canvas"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="md:hidden grid grid-cols-2 gap-2.5 pt-2 border-t border-border-ui">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="col-span-2 inline-flex items-center justify-center min-h-[44px] rounded-control bg-accent text-white text-[14px] font-semibold hover:bg-accent-hover transition-colors"
                >
                  Open my resumes
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center min-h-[44px] rounded-control bg-surface text-ink border border-border-ui text-[14px] font-semibold hover:bg-canvas transition-colors"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/signup"
                    className="inline-flex items-center justify-center min-h-[44px] rounded-control bg-accent text-white text-[14px] font-semibold hover:bg-accent-hover transition-colors"
                  >
                    Sign up free
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="bg-surface/60 border-b border-border-ui/70">
          <nav
            aria-label="Breadcrumb"
            className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 text-[13px] text-ink-muted flex flex-wrap items-center gap-1.5"
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={crumb.path}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-ink-muted/60" aria-hidden="true" />}
                  {isLast ? (
                    <span className="font-semibold text-ink" aria-current="page">
                      {crumb.name}
                    </span>
                  ) : (
                    <Link to={crumb.path} className="hover:text-accent transition-colors">
                      {crumb.name}
                    </Link>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        </div>
      )}

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="mt-auto bg-surface border-t border-border-ui py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-10 border-b border-border-ui">
            <div className="col-span-2 md:col-span-1 space-y-3">
              <Link to="/" aria-label="ResumeBuildr home">
                <BrandMark size="sm" />
              </Link>
              <p className="text-[13px] text-ink-muted leading-relaxed max-w-xs">
                AI-first ATS resume builder with live A4 preview, transparent ATS checks, and
                watermark-free PDF exports.
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-ink">Product</h2>
              <ul className="space-y-2 text-[13px] text-ink-muted">
                <li>
                  <Link to="/ai-resume-builder" className="hover:text-ink transition-colors">
                    AI Resume Builder
                  </Link>
                </li>
                <li>
                  <Link to="/ats-resume-checker" className="hover:text-ink transition-colors">
                    Free ATS Resume Checker
                  </Link>
                </li>
                <li>
                  <Link to="/resume-templates" className="hover:text-ink transition-colors">
                    ATS Resume Templates
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-ink transition-colors">
                    Pricing &amp; Plans
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-ink">Templates</h2>
              <ul className="space-y-2 text-[13px] text-ink-muted">
                {PUBLIC_TEMPLATES.map((tpl) => (
                  <li key={tpl.slug}>
                    <Link
                      to={`/resume-templates/${tpl.slug}`}
                      className="hover:text-ink transition-colors"
                    >
                      {tpl.name} Template
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-[12px] font-bold uppercase tracking-wider text-ink">Resources</h2>
              <ul className="space-y-2 text-[13px] text-ink-muted">
                <li>
                  <Link to="/ats-resume-guide" className="hover:text-ink transition-colors">
                    Complete ATS Resume Guide
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-ink transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/privacy-policy" className="hover:text-ink transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-ink transition-colors">
                    Sign In
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-ink-muted">
            <p>© {new Date().getFullYear()} ResumeBuildr. All rights reserved.</p>
            <p>Built for Workday, Greenhouse, Lever &amp; modern ATS parsers.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
