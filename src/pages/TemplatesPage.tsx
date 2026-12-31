/**
 * Templates Gallery Page (/templates)
 * Compare layouts rendered with the user's actual resume content,
 * inspect page count in a live preview modal, and apply without losing data.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/Layout/AppShell';
import { SEO } from '../components/common/SEO';
import { Button } from '../components/UI/Button';
import { Modal } from '../components/UI/Modal';
import { InlineAlert } from '../components/UI/InlineAlert';
import { NativeSelect } from '../components/UI/NativeSelect';
import { AppApiError, isUpgradeError, normalizeError } from '../utils/apiError';
import { presentError } from '../utils/errorMessages';
import { useUpgradePrompt } from '../contexts/UpgradePromptContext';
import {
  LiveResumeThumbnail,
  getTemplateBackdropColor,
  getSamplePreviewResume,
} from '../components/Templates/LiveResumeThumbnail';
import { ResumePreview } from '../components/Preview/ResumePreview';
import { useTemplates, usePublicConfig } from '../hooks/useTemplates';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { useAuth } from '../contexts/AuthContext';
import { useResumePagination } from '../hooks/useResumePagination';
import { backendToFrontendResume } from '../utils/resumeConverter';
import { defaultSections } from '../constants/defaultResume';
import type { ApiResumeTemplate } from '../types/template.types';
import type { ResumeContent } from '../types/api.types';
import { Check, Lock, ArrowRight } from 'lucide-react';

export const TemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showUpgradePrompt } = useUpgradePrompt();
  const { templates, isLoading: templatesLoading } = useTemplates();
  const { data: publicConfig } = usePublicConfig();
  const { resumes, listResumes, loadResume, updateResume, createResume } = useResumeBackend();

  const [previewTemplate, setPreviewTemplate] = useState<ApiResumeTemplate | null>(null);
  const [targetResumeId, setTargetResumeId] = useState<string>('latest');
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<AppApiError | null>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [previewContainerWidth, setPreviewContainerWidth] = useState<number>(560);

  useEffect(() => {
    if (!previewTemplate) {
      setApplyError(null);
      return;
    }
    const el = previewContainerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const style = window.getComputedStyle(el);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const available = Math.max(180, el.clientWidth - padX);
      setPreviewContainerWidth(Math.min(560, available));
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [previewTemplate]);

  const previewScale = Math.min(0.705, Math.max(0.22, previewContainerWidth / 794));
  const scaledPageWidth = Math.round(794 * previewScale);
  const scaledPageHeight = Math.round(1121 * previewScale);

  useEffect(() => {
    if (resumes.length === 0) {
      listResumes().catch(() => {});
    }
  }, [resumes.length, listResumes]);

  const sortedResumes = useMemo(() => {
    return [...resumes].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );
  }, [resumes]);

  const latestBackendResume = sortedResumes[0] ?? null;

  const selectedBackendResume = useMemo(() => {
    if (targetResumeId === '__new__') return null;
    if (targetResumeId === 'latest') return latestBackendResume;
    return sortedResumes.find((r) => r.id === targetResumeId) || latestBackendResume;
  }, [targetResumeId, sortedResumes, latestBackendResume]);

  const baseResume = useMemo(() => {
    if (!selectedBackendResume) return getSamplePreviewResume();
    const converted = backendToFrontendResume(selectedBackendResume);
    const hasContent =
      Boolean(converted.personalInfo?.fullName?.trim()) || converted.sections.length > 0;
    return hasContent ? converted : getSamplePreviewResume();
  }, [selectedBackendResume]);

  const currentSlug = latestBackendResume?.templateId || 'professional';

  const premiumGatingEnabled = publicConfig?.settings?.enable_premium_templates === true;
  const billingEnabled = Boolean(publicConfig?.billing?.enabled);
  const userTier = user?.subscriptionTier || 'free';
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const isLocked = (requiredTier?: string) =>
    premiumGatingEnabled &&
    !isAdmin &&
    Boolean(requiredTier) &&
    requiredTier !== 'free' &&
    userTier === 'free';

  const previewResumeForModal = useMemo(() => {
    if (!previewTemplate) return baseResume;
    return { ...baseResume, template: previewTemplate.slug };
  }, [baseResume, previewTemplate]);

  const { paginatedResumes } = useResumePagination(previewResumeForModal, {
    paused: !previewTemplate,
  });
  const previewPageCount = Math.max(1, paginatedResumes.length);

  const handleApplyTemplate = async () => {
    if (!previewTemplate) return;
    setIsApplying(true);
    setApplyError(null);
    try {
      if (selectedBackendResume) {
        await loadResume(selectedBackendResume.id);
        await updateResume({ templateId: previewTemplate.slug });
        setPreviewTemplate(null);
        navigate(`/editor/${selectedBackendResume.id}`);
      } else {
        const initialContent: ResumeContent = {
          personalInfo: {
            fullName: user?.fullName?.trim() || 'Maya Nair',
            email: user?.email?.trim() || 'you@example.com',
            phone: '(555) 123-4567',
            location: 'San Francisco, CA',
            linkedin: 'https://linkedin.com/in/yourprofile',
            github: 'https://github.com/yourhandle',
            website: 'https://yourportfolio.com',
          } as any,
        };
        defaultSections.forEach((section) => {
          if (section.type === 'summary' && 'summary' in section.content)
            initialContent.summary = section.content.summary;
          if (section.type === 'experience' && 'experiences' in section.content)
            initialContent.experience = section.content.experiences;
          if (section.type === 'education' && 'education' in section.content)
            initialContent.education = section.content.education;
          if (section.type === 'skills' && 'skills' in section.content)
            initialContent.skills = section.content.skills;
          if (section.type === 'projects' && 'projects' in section.content)
            initialContent.projects = section.content.projects;
        });

        const created = await createResume({
          title: `${previewTemplate.name} Resume`,
          templateId: previewTemplate.slug,
          content: initialContent,
        });
        setPreviewTemplate(null);
        navigate(`/editor/${created.id}`);
      }
    } catch (err: unknown) {
      console.error('Failed to apply template:', err);
      const apiErr = normalizeError(err, 'Failed to apply template. Please try again.');
      setApplyError(apiErr);
      if (isUpgradeError(apiErr)) {
        setPreviewTemplate(null);
        showUpgradePrompt(apiErr);
      }
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <AppShell activeNav="templates">
      <SEO title="Templates" noindex />

      <div className="mb-7">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
          Templates
        </h1>
        <p className="text-[14px] sm:text-[15px] text-ink-muted mt-1">
          Compare layouts with your content.
        </p>
      </div>

      {/* 2-col on mobile, 3-col on desktop matching Mobile-Templates & Web-Templates */}
      {templatesLoading && templates.length === 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-surface border border-border-ui rounded-card p-3 animate-pulse">
              <div className="w-full h-[185px] sm:h-[275px] rounded-[10px] bg-canvas" />
              <div className="h-5 w-28 bg-canvas rounded mt-3.5" />
            </div>
          ))}
        </div>
      ) : (
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
        {templates.map((template, idx) => {
          const isCurrent = template.slug === currentSlug;
          const locked = isLocked(template.requiredTier);
          const backdrop = getTemplateBackdropColor(template.slug, idx);

          return (
            <button
              key={template.id}
              type="button"
              disabled={locked && !billingEnabled}
              onClick={() => {
                if (locked) {
                  if (billingEnabled) navigate('/pricing');
                  return;
                }
                setTargetResumeId(latestBackendResume ? latestBackendResume.id : '__new__');
                setPreviewTemplate(template);
              }}
              className={`group text-left bg-surface rounded-card p-2.5 sm:p-3 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                locked
                  ? billingEnabled
                    ? 'border border-warning/35 hover:border-warning/60 opacity-90'
                    : 'border border-border-ui opacity-70 cursor-not-allowed'
                  : isCurrent
                  ? 'border-2 border-accent-border shadow-[0_6px_24px_rgba(87,66,206,0.08)]'
                  : 'border border-border-ui hover:border-border-ui-strong hover:shadow-[0_6px_24px_rgba(24,33,57,0.06)]'
              }`}
            >
              <LiveResumeThumbnail
                resume={baseResume}
                templateOverride={template.slug}
                backdropColor={backdrop}
                className="w-full h-[185px] sm:h-[275px]"
              />

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pt-3 pb-1 px-1.5">
                <span className="text-[15px] sm:text-[17px] font-bold text-ink truncate">
                  {template.name}
                </span>

                {locked ? (
                  <span className="inline-flex items-center gap-1 text-[12px] sm:text-[13px] font-semibold text-warning">
                    <Lock className="w-3.5 h-3.5" />
                    <span>{billingEnabled ? 'Upgrade to Pro' : 'Pro'}</span>
                  </span>
                ) : isCurrent ? (
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent">
                    <Check className="w-3.5 h-3.5" />
                    <span>Current</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent group-hover:underline">
                    <span>Preview</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      )}

      {/* Live Preview & Apply Modal (shows exact page count, preserves data on Cancel) */}
      <Modal
        isOpen={!!previewTemplate}
        onClose={() => {
          if (!isApplying) setPreviewTemplate(null);
        }}
        disableClose={isApplying}
        title={previewTemplate ? `${previewTemplate.name} template` : 'Preview template'}
        size="lg"
      >
        {previewTemplate && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-border-ui">
              <div>
                <p className="text-[14px] text-ink-muted">
                  {previewTemplate.description}
                </p>
                <p className="text-[13px] font-medium text-ink mt-1">
                  {previewPageCount === 1 ? '1 page' : `${previewPageCount} pages`} · A4 ·{' '}
                  {selectedBackendResume
                    ? `Previewing "${selectedBackendResume.title}"`
                    : 'Previewing sample content'}
                </p>
              </div>
              {sortedResumes.length > 0 && (
                <NativeSelect
                  label="Apply to"
                  selectSize="sm"
                  containerClassName="sm:w-64 flex-shrink-0"
                  value={targetResumeId}
                  onChange={(e) => setTargetResumeId(e.target.value)}
                >
                  {sortedResumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                  <option value="__new__">+ Create new resume</option>
                </NativeSelect>
              )}
            </div>

            {applyError && (() => {
              const presented = presentError(applyError, { billingEnabled });
              return (
                <InlineAlert
                  variant={presented.severity}
                  title={presented.title}
                  message={presented.message}
                  action={
                    presented.action?.kind === 'upgrade'
                      ? {
                          label: presented.action.label,
                          onClick: () => {
                            setPreviewTemplate(null);
                            navigate(presented.action?.to || '/pricing');
                          },
                        }
                      : undefined
                  }
                  onDismiss={() => setApplyError(null)}
                />
              );
            })()}

            {/* Scaled multi-page preview */}
            <div
              ref={previewContainerRef}
              className="bg-canvas rounded-card border border-border-ui p-3 sm:p-6 max-h-[42vh] sm:max-h-[55vh] overflow-y-auto flex flex-col items-center gap-4"
            >
              {paginatedResumes.map((pageResume, pageIdx) => (
                <div
                  key={pageIdx}
                  className="bg-white shadow-md ring-1 ring-ink/5 overflow-hidden flex-shrink-0"
                  style={{
                    width: `${scaledPageWidth}px`,
                    height: `${scaledPageHeight}px`,
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      width: '794px',
                      height: '1121px',
                      transform: `scale(${previewScale})`,
                      transformOrigin: 'top left',
                      padding: `${(pageResume.layout?.pageMargins?.top ?? 0.5) * 96}px ${(pageResume.layout?.pageMargins?.right ?? 0.5) * 96}px ${(pageResume.layout?.pageMargins?.bottom ?? 0.5) * 96}px ${(pageResume.layout?.pageMargins?.left ?? 0.5) * 96}px`,
                    }}
                    className="pointer-events-none select-none"
                  >
                    <ResumePreview resume={pageResume} printMode hideHeader={pageIdx > 0} />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
              <p className="text-[12px] text-ink-muted">
                All your resume text and sections remain intact when switching templates.
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2.5 flex-shrink-0">
                <Button
                  variant="secondary"
                  onClick={() => setPreviewTemplate(null)}
                  disabled={isApplying}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleApplyTemplate}
                  loading={isApplying}
                >
                  {selectedBackendResume ? 'Apply template' : 'Create resume with template'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
};
