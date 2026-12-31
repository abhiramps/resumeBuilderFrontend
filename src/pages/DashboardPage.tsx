/**
 * Dashboard Page
 * Calm, visual resume workspace with Continue Editing hero, real rendered thumbnails,
 * role-based naming, search/sort/view options, and full import/export/share management.
 */

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useUpgradePrompt } from '../contexts/UpgradePromptContext';
import { useTemplates, usePublicConfig } from '../hooks/useTemplates';
import { useUserSubscription } from '../hooks/useBilling';
import { normalizePlanLimits } from '../utils/planFormatting';
import { isUpgradeError } from '../utils/apiError';
import { presentError } from '../utils/errorMessages';
import { AppShell } from '../components/Layout/AppShell';
import { Button } from '../components/UI/Button';
import { InlineAlert } from '../components/UI/InlineAlert';
import { Modal } from '../components/UI/Modal';
import { NativeSelect } from '../components/UI/NativeSelect';
import { CreateResumeWizardModal } from '../components/UI/CreateResumeWizardModal';
import { ImportExportModal } from '../components/UI/ImportExportModal';
import { ImportResumeModal } from '../components/UI/ImportResumeModal';
import { LiveResumeThumbnail, getTemplateBackdropColor } from '../components/Templates/LiveResumeThumbnail';
import { SEO } from '../components/common/SEO';
import type { ResumeResponse } from '../types/api.types';
import {
  Plus,
  Upload,
  Search,
  MoreHorizontal,
  Copy,
  Trash2,
  Share2,
  Download,
  History,
  LayoutGrid,
  List,
  CheckSquare,
  SlidersHorizontal,
  Lock,
  ArrowRight,
  FileText,
  X,
} from 'lucide-react';

type SortOption = 'recent' | 'oldest' | 'title';

function formatRelativeDate(dateStr?: string): string {
  if (!dateStr) return 'Recently';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays > 1 && diffDays < 7) return `${diffDays} days ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isEmailVerified, resendVerificationEmail } = useAuth();
  const toast = useToast();
  const [resendingVerification, setResendingVerification] = useState(false);
  const { showUpgradePrompt } = useUpgradePrompt();
  const { templates } = useTemplates();
  const { data: publicConfig } = usePublicConfig();
  const { data: subSummary } = useUserSubscription(!!user);
  const {
    resumes,
    isLoading,
    error,
    lastError,
    loadError,
    clearError,
    listResumes,
    prefetchResume,
    deleteResume,
    duplicateResume,
  } = useResumeBackend();

  const billingEnabled = Boolean(publicConfig?.billing?.enabled);
  const isAdminUser = user?.role === 'admin' || user?.role === 'super_admin';
  const resumeLimitInfo = useMemo(() => {
    if (isAdminUser) return null;
    const effectiveTier = (subSummary?.effectiveTier || 'free').toLowerCase();
    const matchedPlan = (publicConfig?.plans || []).find((p) => p.slug === effectiveTier);
    const maxResumes =
      subSummary?.limits?.maxResumes ??
      (matchedPlan ? normalizePlanLimits(matchedPlan).maxResumes : effectiveTier === 'free' ? 5 : -1);
    if (maxResumes === -1) return null;
    const used = resumes.length;
    return { used, limit: maxResumes, atLimit: used >= maxResumes, plan: effectiveTier };
  }, [isAdminUser, subSummary, publicConfig?.plans, resumes.length]);

  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showViewOptions, setShowViewOptions] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [bulkSelectMode, setBulkSelectMode] = useState(false);
  const [selectedResumes, setSelectedResumes] = useState<Set<string>>(new Set());

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [resumeToDelete, setResumeToDelete] = useState<ResumeResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showImportExportModal, setShowImportExportModal] = useState(false);
  const [showImportResumeModal, setShowImportResumeModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [selectedResume, setSelectedResume] = useState<ResumeResponse | null>(null);

  const viewOptionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listResumes({ limit: 100 }).catch((err) => console.error('Failed to load resumes:', err));
  }, [listResumes]);

  // Close menus on outside click / Escape
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (viewOptionsRef.current && !viewOptionsRef.current.contains(e.target as Node)) {
        setShowViewOptions(false);
      }
      if (activeMenu && !(e.target as HTMLElement).closest('[data-resume-menu]')) {
        setActiveMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowViewOptions(false);
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [activeMenu]);

  const templateNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    templates.forEach((t) => {
      map[t.slug] = t.name;
    });
    return map;
  }, [templates]);

  const getTemplateLabel = (slug?: string) => {
    if (!slug) return 'Professional';
    return (
      templateNameMap[slug] ||
      (slug === 'professional-sample-1'
        ? 'Technical'
        : slug.charAt(0).toUpperCase() + slug.slice(1))
    );
  };

  // Most recently updated resume for Continue Editing hero
  const latestResume = useMemo(() => {
    if (resumes.length === 0) return null;
    return [...resumes].sort(
      (a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()
    )[0];
  }, [resumes]);

  const filteredAndSortedResumes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? resumes.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            getTemplateLabel(r.templateId).toLowerCase().includes(q)
        )
      : [...resumes];

    filtered.sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      const timeA = new Date(a.updatedAt || a.createdAt).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt).getTime();
      return sortBy === 'oldest' ? timeA - timeB : timeB - timeA;
    });

    return filtered;
  }, [resumes, searchQuery, sortBy, templateNameMap]);

  const existingTitles = useMemo(() => resumes.map((r) => r.title), [resumes]);

  const openCreateDialog = () => {
    if (resumeLimitInfo?.atLimit) {
      showUpgradePrompt({
        resource: 'resumes',
        used: resumeLimitInfo.used,
        limit: resumeLimitInfo.limit,
        plan: resumeLimitInfo.plan,
        message: `You've used all ${resumeLimitInfo.limit} resumes included in your ${
          resumeLimitInfo.plan.charAt(0).toUpperCase() + resumeLimitInfo.plan.slice(1)
        } plan. Delete an existing resume or upgrade for more.`,
        upgradeUrl: '/pricing',
      });
      return;
    }
    setShowCreateModal(true);
  };

  const handleDuplicateResume = async (id: string) => {
    setActiveMenu(null);
    try {
      await duplicateResume(id);
      toast.success('Resume duplicated.');
    } catch (err) {
      if (isUpgradeError(err)) {
        showUpgradePrompt(err);
      } else {
        toast.fromError(err, {
          billingEnabled,
          onRetry: () => {
            void handleDuplicateResume(id);
          },
        });
      }
    }
  };

  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (!resumeToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteResume(resumeToDelete.id);
      setResumeToDelete(null);
    } catch (err: unknown) {
      console.error('Failed to delete resume:', err);
      setDeleteError(
        presentError(err, { fallbackMessage: 'Failed to delete resume. Please try again.' }).message
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportResume = (resume: ResumeResponse) => {
    setActiveMenu(null);
    if (!isEmailVerified) {
      setShowVerificationModal(true);
      return;
    }
    setSelectedResume(resume);
    setShowImportExportModal(true);
  };

  const handleBulkExport = () => {
    if (selectedResumes.size === 0) return;
    if (!isEmailVerified) {
      setShowVerificationModal(true);
      return;
    }
    setShowImportExportModal(true);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedResumes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedResumes.size === filteredAndSortedResumes.length) {
      setSelectedResumes(new Set());
    } else {
      setSelectedResumes(new Set(filteredAndSortedResumes.map((r) => r.id)));
    }
  };

  const handleImportSuccess = (importedResume: ResumeResponse) => {
    listResumes().catch(() => {});
    if (importedResume?.id) {
      navigate(`/editor/${importedResume.id}?tab=edit`);
      return;
    }
    setShowImportExportModal(false);
    setShowImportResumeModal(false);
  };

  return (
    <AppShell activeNav="resumes">
      <SEO title="My resumes" noindex />

      {/* Page Title & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 sm:gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <h1 className="text-[26px] sm:text-[32px] font-bold tracking-tight text-ink leading-tight">
            My resumes
          </h1>
          {resumeLimitInfo && !loadError && (
            <button
              type="button"
              onClick={() => {
                if (resumeLimitInfo.atLimit && billingEnabled) {
                  showUpgradePrompt({
                    resource: 'resumes',
                    used: resumeLimitInfo.used,
                    limit: resumeLimitInfo.limit,
                    plan: resumeLimitInfo.plan,
                    message: `You've used all ${resumeLimitInfo.limit} resumes on your ${
                      resumeLimitInfo.plan.charAt(0).toUpperCase() + resumeLimitInfo.plan.slice(1)
                    } plan. Upgrade to create more.`,
                    upgradeUrl: '/pricing',
                  });
                } else if (billingEnabled) {
                  navigate('/pricing');
                }
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold border whitespace-nowrap transition-colors ${
                resumeLimitInfo.atLimit
                  ? 'bg-danger-soft text-danger border-danger/25 hover:bg-danger/15'
                  : 'bg-surface text-ink-muted border-border-ui hover:border-accent/40 hover:text-ink'
              }`}
              title={
                resumeLimitInfo.atLimit
                  ? 'Resume limit reached — click to upgrade'
                  : 'Active resumes on your current plan'
              }
            >
              <span>
                {resumeLimitInfo.used} / {resumeLimitInfo.limit} resumes
              </span>
              {resumeLimitInfo.atLimit && billingEnabled && (
                <span className="underline">Upgrade</span>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3">
          <Button
            variant="secondary"
            onClick={() => setShowImportResumeModal(true)}
            className="w-full sm:w-auto px-3 sm:px-5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4 mr-1.5 sm:mr-2 flex-shrink-0" />
            <span>Import</span>
          </Button>
          <Button
            variant="primary"
            onClick={openCreateDialog}
            className="w-full sm:w-auto px-3 sm:px-5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 mr-1.5 flex-shrink-0" />
            <span>New resume</span>
          </Button>
        </div>
      </div>

      {/* Continue Editing Hero Card (or Zero-Documents Onboarding Card) */}
      {!isLoading && latestResume ? (
        <section
          aria-label="Continue editing"
          onMouseEnter={() => prefetchResume(latestResume.id)}
          className="relative overflow-hidden rounded-hero bg-ink text-white px-6 py-7 sm:px-9 sm:py-8 mb-8"
        >
          {/* Subtle decorative concentric circles on desktop */}
          <svg
            className="hidden md:block absolute right-6 top-1/2 -translate-y-1/2 w-[340px] h-[200px] pointer-events-none opacity-65"
            viewBox="0 0 340 200"
            fill="none"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <ellipse
                key={i}
                cx={110 + i * 14}
                cy="100"
                rx="82"
                ry="88"
                stroke="#8072DA"
                strokeWidth="1"
                strokeOpacity={0.22 + i * 0.04}
              />
            ))}
          </svg>

          <div className="relative z-10 max-w-xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-on-dark mb-1.5">
              Continue editing
            </p>
            <h2 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-white truncate mb-5">
              {latestResume.title}
            </h2>
            <div className="flex flex-wrap items-center gap-4 sm:gap-5">
              <button
                type="button"
                onMouseEnter={() => prefetchResume(latestResume.id)}
                onFocus={() => prefetchResume(latestResume.id)}
                onPointerDown={() => prefetchResume(latestResume.id)}
                onClick={() => navigate(`/editor/${latestResume.id}?tab=edit`)}
                className="inline-flex items-center justify-center gap-2 px-6 min-h-[44px] rounded-control bg-surface text-ink text-[14px] font-semibold hover:bg-accent-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                <span>Open editor</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseEnter={() => prefetchResume(latestResume.id)}
                onFocus={() => prefetchResume(latestResume.id)}
                onPointerDown={() => prefetchResume(latestResume.id)}
                onClick={() => navigate(`/editor/${latestResume.id}?tab=ats`)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-[14px] font-semibold text-white/90 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-control"
              >
                <span>
                  {typeof latestResume.atsScore === 'number'
                    ? `Review ATS (last score ${latestResume.atsScore})`
                    : 'Review ATS'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      ) : !isLoading && loadError && resumes.length === 0 ? (
        <section aria-label="Failed to load resumes" className="mb-8">
          {(() => {
            const presented = presentError(loadError, { billingEnabled });
            return (
              <InlineAlert
                variant="error"
                title={presented.title}
                message={presented.message}
                action={{
                  label: 'Try again',
                  icon: 'retry',
                  onClick: () => {
                    void listResumes({ limit: 100 }).catch(() => {});
                  },
                }}
              />
            );
          })()}
        </section>
      ) : !isLoading && resumes.length === 0 ? (
        <section
          aria-label="Get started"
          className="rounded-hero bg-surface border border-border-ui p-5 sm:px-9 sm:py-10 mb-8"
        >
          <div className="max-w-xl space-y-4">
            <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[20px] sm:text-[24px] font-bold text-ink leading-snug">
                Create your first ATS-ready resume
              </h2>
              <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
                Start fresh with a role-based resume, import an existing PDF or DOCX, or compare templates with sample content.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 pt-2">
              <Button
                variant="primary"
                onClick={openCreateDialog}
                className="w-full sm:w-auto whitespace-nowrap"
              >
                <Plus className="w-4 h-4 mr-1.5 flex-shrink-0" />
                <span>Create resume</span>
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowImportResumeModal(true)}
                className="w-full sm:w-auto whitespace-nowrap"
              >
                <Upload className="w-4 h-4 mr-2 flex-shrink-0" />
                <span>Import existing</span>
              </Button>
              <Button
                variant="soft"
                onClick={() => navigate('/templates')}
                className="w-full sm:w-auto whitespace-nowrap"
              >
                <span>Browse templates</span>
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      {/* Error Message */}
      {error && !loadError && (
        <div className="mb-6">
          {(() => {
            const presented = presentError(lastError || error, { billingEnabled });
            return (
              <InlineAlert
                variant={presented.severity}
                title={presented.title}
                message={presented.message}
                action={
                  presented.action?.kind === 'upgrade'
                    ? {
                        label: presented.action.label,
                        onClick: () => navigate(presented.action?.to || '/pricing'),
                      }
                    : undefined
                }
                onDismiss={clearError}
              />
            );
          })()}
        </div>
      )}

      {/* All Resumes Section Header & Controls */}
      {resumes.length > 0 && (
        <>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-ink">
                All resumes · {filteredAndSortedResumes.length}
              </h2>

              {/* Mobile Search Toggle */}
              <button
                type="button"
                onClick={() => setShowMobileSearch((prev) => !prev)}
                className="md:hidden text-[14px] font-semibold text-accent min-h-[40px] px-2 rounded-control hover:bg-accent-soft transition-colors"
              >
                {showMobileSearch ? 'Close' : 'Search'}
              </button>
            </div>

            {/* Desktop & Mobile Search, Sort & View Options (Sort & View always accessible on mobile!) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className={`${showMobileSearch ? 'block' : 'hidden md:block'} relative flex-1 sm:w-[230px]`}>
                <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search resumes..."
                  aria-label="Search resumes"
                  className="w-full min-h-[42px] pl-10 pr-8 bg-surface border border-border-ui rounded-control text-[16px] sm:text-[14px] text-ink placeholder-[#8A95AA] focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded flex items-center justify-center text-ink-muted hover:text-ink"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <NativeSelect
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort resumes"
                  containerClassName="flex-1 sm:flex-none sm:min-w-[160px]"
                >
                  <option value="recent">Recent first ↓</option>
                  <option value="oldest">Oldest first ↑</option>
                  <option value="title">Name A–Z</option>
                </NativeSelect>

                {/* View options popover (Grid/List & Bulk Select) */}
                <div className="relative" ref={viewOptionsRef}>
                  <button
                    type="button"
                    onClick={() => setShowViewOptions((v) => !v)}
                    aria-label="View options"
                    aria-expanded={showViewOptions}
                    className={`min-h-[42px] min-w-[42px] px-2.5 rounded-control border flex items-center justify-center transition-colors ${
                      bulkSelectMode || showViewOptions
                        ? 'bg-accent-soft text-accent border-accent-border'
                        : 'bg-surface text-ink-subtle border-border-ui hover:border-border-ui-strong'
                    }`}
                    title="View & selection options"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>

                  {showViewOptions && (
                    <div className="absolute right-0 mt-2 w-52 bg-surface border border-border-ui rounded-card shadow-lg py-1.5 z-30">
                      <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Layout
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('grid');
                          setShowViewOptions(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-[13px] font-medium flex items-center gap-2.5 ${
                          viewMode === 'grid' ? 'text-accent bg-accent-soft/60' : 'text-ink hover:bg-canvas'
                        }`}
                      >
                        <LayoutGrid className="w-4 h-4" />
                        <span>Grid view</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('list');
                          setShowViewOptions(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-[13px] font-medium flex items-center gap-2.5 ${
                          viewMode === 'list' ? 'text-accent bg-accent-soft/60' : 'text-ink hover:bg-canvas'
                        }`}
                      >
                        <List className="w-4 h-4" />
                        <span>List view</span>
                      </button>
                      <div className="my-1.5 border-t border-border-ui" />
                      <button
                        type="button"
                        onClick={() => {
                          setBulkSelectMode((prev) => !prev);
                          setSelectedResumes(new Set());
                          setShowViewOptions(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-[13px] font-medium flex items-center gap-2.5 ${
                          bulkSelectMode ? 'text-accent bg-accent-soft/60' : 'text-ink hover:bg-canvas'
                        }`}
                      >
                        <CheckSquare className="w-4 h-4" />
                        <span>{bulkSelectMode ? 'Exit bulk select' : 'Select multiple'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bulk Actions Bar */}
          {bulkSelectMode && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 mb-5 bg-accent-soft border border-accent-border/40 rounded-card">
              <div className="flex items-center gap-3">
                <Button variant="secondary" size="sm" onClick={handleSelectAll}>
                  {selectedResumes.size === filteredAndSortedResumes.length ? 'Deselect all' : 'Select all'}
                </Button>
                <span className="text-[13px] font-medium text-ink">
                  {selectedResumes.size} of {filteredAndSortedResumes.length} selected
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleBulkExport}
                  disabled={selectedResumes.size === 0}
                >
                  <Download className="w-4 h-4 mr-1.5" />
                  Export selected
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setBulkSelectMode(false);
                    setSelectedResumes(new Set());
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-surface border border-border-ui rounded-card p-3 animate-pulse"
            >
              <div className="h-64 rounded-control bg-canvas mb-4" />
              <div className="h-5 w-40 bg-canvas rounded mb-2" />
              <div className="h-4 w-28 bg-canvas rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Zero-Search Match State */}
      {!isLoading && resumes.length > 0 && filteredAndSortedResumes.length === 0 && (
        <div className="bg-surface border border-border-ui rounded-card py-12 px-6 text-center">
          <p className="text-[16px] font-semibold text-ink">
            No resumes match &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-[14px] text-ink-muted mt-1 mb-5">
            Try another title or template name, or clear your search filter.
          </p>
          <Button variant="soft" onClick={() => setSearchQuery('')}>
            Clear search
          </Button>
        </div>
      )}

      {/* Resumes Grid (Desktop 3-col) & Mobile List Rows */}
      {!isLoading && filteredAndSortedResumes.length > 0 && (
        <>
          {/* Mobile Compact List (matches Mobile-Dashboard.svg) */}
          <div className={`${viewMode === 'list' ? 'block' : 'md:hidden'} space-y-3`}>
            {filteredAndSortedResumes.map((resume) => {
              const isSelected = selectedResumes.has(resume.id);
              return (
                <div
                  key={resume.id}
                  onMouseEnter={() => !bulkSelectMode && prefetchResume(resume.id)}
                  onPointerDown={() => !bulkSelectMode && prefetchResume(resume.id)}
                  onClick={() =>
                    bulkSelectMode
                      ? handleToggleSelect(resume.id)
                      : navigate(`/editor/${resume.id}`)
                  }
                  className={`relative bg-surface border rounded-card p-3.5 flex items-center gap-3.5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-accent ring-1 ring-accent bg-accent-soft/20'
                      : 'border-border-ui hover:border-border-ui-strong'
                  }`}
                >
                  {bulkSelectMode && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSelect(resume.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${resume.title}`}
                      className="w-4 h-4 rounded border-border-ui-strong text-accent focus:ring-accent"
                    />
                  )}

                  <LiveResumeThumbnail
                    backendResume={resume}
                    variant="compact"
                    className="w-[54px] h-[72px]"
                  />

                  <div className="flex-1 min-w-0">
                    <h3 className="text-[16px] font-bold text-ink truncate">
                      {resume.title}
                    </h3>
                    <p className="text-[13px] text-ink-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span>{formatRelativeDate(resume.updatedAt || resume.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="hidden sm:inline">{getTemplateLabel(resume.templateId)}</span>
                      <span className="sm:hidden font-semibold text-accent">Edit →</span>
                    </p>
                  </div>

                  <div className="hidden sm:flex items-center gap-2">
                    <Button
                      variant="soft"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/editor/${resume.id}`);
                      }}
                    >
                      Edit
                    </Button>
                  </div>

                  {!bulkSelectMode && (
                    <div className="relative" data-resume-menu>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenu(activeMenu === resume.id ? null : resume.id);
                        }}
                        aria-label={`More actions for ${resume.title}`}
                        className="w-10 h-10 rounded-control flex items-center justify-center text-ink-subtle hover:bg-canvas transition-colors"
                      >
                        <MoreHorizontal className="w-5 h-5" />
                      </button>

                      {activeMenu === resume.id && (
                        <ResumeActionMenu
                          resume={resume}
                          onExport={() => handleExportResume(resume)}
                          onShare={() => {
                            setActiveMenu(null);
                            navigate(`/share/${resume.id}`);
                          }}
                          onVersions={() => {
                            setActiveMenu(null);
                            navigate(`/versions/${resume.id}`);
                          }}
                          onDuplicate={() => handleDuplicateResume(resume.id)}
                          onDelete={() => {
                            setActiveMenu(null);
                            setResumeToDelete(resume);
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop 3-Column Visual Card Grid (matches Web-Dashboard.svg) */}
          {viewMode === 'grid' && (
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAndSortedResumes.map((resume, idx) => {
                const isSelected = selectedResumes.has(resume.id);
                const tint = getTemplateBackdropColor(resume.templateId || 'professional', idx);

                return (
                  <article
                    key={resume.id}
                    onMouseEnter={() => !bulkSelectMode && prefetchResume(resume.id)}
                    onPointerDown={() => !bulkSelectMode && prefetchResume(resume.id)}
                    onClick={() =>
                      bulkSelectMode
                        ? handleToggleSelect(resume.id)
                        : navigate(`/editor/${resume.id}`)
                    }
                    className={`group relative bg-surface border rounded-card p-3 flex flex-col cursor-pointer transition-all duration-150 ${
                      isSelected
                        ? 'border-accent ring-2 ring-accent/25'
                        : 'border-border-ui hover:border-border-ui-strong hover:shadow-[0_6px_24px_rgba(24,33,57,0.06)]'
                    }`}
                  >
                    {bulkSelectMode && (
                      <div className="absolute top-5 left-5 z-20">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(resume.id)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${resume.title}`}
                          className="w-5 h-5 rounded border-border-ui-strong text-accent focus:ring-accent bg-surface cursor-pointer"
                        />
                      </div>
                    )}

                    {/* Real rendered live thumbnail inside pastel frame */}
                    <LiveResumeThumbnail
                      backendResume={resume}
                      backdropColor={tint}
                      className="w-full h-[270px]"
                    />

                    {/* Card Footer */}
                    <div className="flex items-center justify-between gap-3 pt-4 pb-1 px-2">
                      <div className="min-w-0">
                        <h3 className="text-[17px] font-bold text-ink truncate">
                          {resume.title}
                        </h3>
                        <p className="text-[13px] text-ink-muted mt-0.5 truncate">
                          {formatRelativeDate(resume.updatedAt || resume.createdAt)} ·{' '}
                          {getTemplateLabel(resume.templateId)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onFocus={() => prefetchResume(resume.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/editor/${resume.id}`);
                          }}
                          className="px-4 min-h-[38px] rounded-control bg-accent-soft text-accent text-[13px] font-semibold hover:bg-[#E2DCFF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          Edit
                        </button>

                        {!bulkSelectMode && (
                          <div className="relative" data-resume-menu>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenu(activeMenu === resume.id ? null : resume.id);
                              }}
                              aria-label={`More actions for ${resume.title}`}
                              className="w-10 h-10 rounded-control flex items-center justify-center text-ink-subtle hover:bg-canvas transition-colors"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>

                            {activeMenu === resume.id && (
                              <ResumeActionMenu
                                resume={resume}
                                onExport={() => handleExportResume(resume)}
                                onShare={() => {
                                  setActiveMenu(null);
                                  navigate(`/share/${resume.id}`);
                                }}
                                onVersions={() => {
                                  setActiveMenu(null);
                                  navigate(`/versions/${resume.id}`);
                                }}
                                onDuplicate={() => handleDuplicateResume(resume.id)}
                                onDelete={() => {
                                  setActiveMenu(null);
                                  setResumeToDelete(resume);
                                }}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Fast 2-Step Skippable Create Resume Wizard */}
      <CreateResumeWizardModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        existingTitles={existingTitles}
        onSwitchToImport={() => {
          setShowCreateModal(false);
          setShowImportResumeModal(true);
        }}
        onCreated={(createdId) =>
          navigate(`/editor/${createdId}?tab=edit`, {
            state: { justCreated: true },
          })
        }
      />

      {/* Delete Resume Confirmation Modal */}
      <Modal
        isOpen={!!resumeToDelete}
        onClose={() => {
          if (!isDeleting) {
            setResumeToDelete(null);
            setDeleteError(null);
          }
        }}
        disableClose={isDeleting}
        title="Delete resume"
        size="sm"
      >
        <div className="space-y-4">
          {deleteError && (
            <InlineAlert
              variant="error"
              message={deleteError}
              onDismiss={() => setDeleteError(null)}
            />
          )}
          <p className="text-[14px] text-ink-muted leading-relaxed">
            Are you sure you want to permanently delete{' '}
            <span className="font-semibold text-ink">{resumeToDelete?.title}</span>? This cannot be undone.
          </p>
          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setResumeToDelete(null);
                setDeleteError(null);
              }}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} loading={isDeleting}>
              Delete resume
            </Button>
          </div>
        </div>
      </Modal>

      {/* Verification Required Modal */}
      <Modal
        isOpen={showVerificationModal && !!user}
        onClose={() => setShowVerificationModal(false)}
        title="Verify your email to export"
        size="sm"
      >
        {user && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center flex-shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <p className="text-[14px] text-ink-muted leading-relaxed">
                Please verify <strong className="text-ink">{user.email}</strong> before exporting resumes.
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2.5 pt-1">
              <Button variant="secondary" onClick={() => setShowVerificationModal(false)}>
                Close
              </Button>
              <Button
                variant="primary"
                loading={resendingVerification}
                onClick={async () => {
                  setResendingVerification(true);
                  try {
                    await resendVerificationEmail(user.email);
                    toast.success(`Verification email sent to ${user.email}.`);
                    setShowVerificationModal(false);
                  } catch (err) {
                    toast.fromError(err, { fallbackMessage: 'Could not resend verification email.' });
                  } finally {
                    setResendingVerification(false);
                  }
                }}
              >
                Resend verification email
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Export / Bulk Export Modal */}
      <ImportExportModal
        isOpen={showImportExportModal}
        onClose={() => {
          setShowImportExportModal(false);
          setSelectedResume(null);
        }}
        resume={selectedResume || undefined}
        resumes={
          selectedResumes.size > 0
            ? filteredAndSortedResumes.filter((r) => selectedResumes.has(r.id))
            : []
        }
        mode={selectedResumes.size > 0 ? 'bulk' : 'single'}
        onImportSuccess={handleImportSuccess}
      />

      {/* Resume Import Wizard Modal */}
      <ImportResumeModal
        isOpen={showImportResumeModal}
        onClose={() => setShowImportResumeModal(false)}
        onImportSuccess={handleImportSuccess}
      />
    </AppShell>
  );
};

interface ResumeActionMenuProps {
  resume: ResumeResponse;
  onExport: () => void;
  onShare: () => void;
  onVersions: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const ResumeActionMenu: React.FC<ResumeActionMenuProps> = ({
  onExport,
  onShare,
  onVersions,
  onDuplicate,
  onDelete,
}) => {
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [openUpward, setOpenUpward] = React.useState(false);

  React.useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const bottomSafeClearance = window.innerWidth < 768 ? 96 : 16;
    if (rect.bottom > window.innerHeight - bottomSafeClearance) {
      setOpenUpward(true);
    }
  }, []);

  return (
    <div
      ref={menuRef}
      role="menu"
      className={`absolute right-0 ${
        openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
      } w-48 bg-surface border border-border-ui rounded-card shadow-lg py-1.5 z-40`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onDuplicate}
        className="w-full px-3.5 py-2.5 min-h-[40px] text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5"
      >
        <Copy className="w-4 h-4 text-ink-muted" />
        <span>Duplicate</span>
      </button>
      <button
        type="button"
        onClick={onShare}
        className="w-full px-3.5 py-2.5 min-h-[40px] text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5"
      >
        <Share2 className="w-4 h-4 text-ink-muted" />
        <span>Share link</span>
      </button>
      <button
        type="button"
        onClick={onVersions}
        className="w-full px-3.5 py-2.5 min-h-[40px] text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5"
      >
        <History className="w-4 h-4 text-ink-muted" />
        <span>Version history</span>
      </button>
      <button
        type="button"
        onClick={onExport}
        className="w-full px-3.5 py-2.5 min-h-[40px] text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2.5"
      >
        <Download className="w-4 h-4 text-ink-muted" />
        <span>Export JSON</span>
      </button>
      <div className="my-1 border-t border-border-ui" />
      <button
        type="button"
        onClick={onDelete}
        className="w-full px-3.5 py-2.5 min-h-[40px] text-left text-[13px] font-medium text-danger hover:bg-danger-soft flex items-center gap-2.5"
      >
        <Trash2 className="w-4 h-4" />
        <span>Delete</span>
      </button>
    </div>
  );
};
