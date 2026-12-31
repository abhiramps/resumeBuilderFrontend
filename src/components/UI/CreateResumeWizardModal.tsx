import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  Lock,
  Upload,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useResumeBackend } from '../../contexts/ResumeBackendContext';
import { useTemplates, usePublicConfig } from '../../hooks/useTemplates';
import { AppApiError, normalizeError } from '../../utils/apiError';
import { presentError } from '../../utils/errorMessages';
import { defaultSections } from '../../constants/defaultResume';
import {
  LiveResumeThumbnail,
  getTemplateBackdropColor,
  getSamplePreviewResume,
} from '../Templates/LiveResumeThumbnail';
import { Button } from './Button';
import { InlineAlert } from './InlineAlert';
import { Input } from './Input';
import { BrandMark } from './BrandMark';
import type { ResumeContent } from '../../types/api.types';

export interface CreateResumeWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingTitles?: string[];
  onSwitchToImport: () => void;
  onCreated: (resumeId: string) => void;
}

const ROLE_SUGGESTIONS = [
  'Backend Engineer',
  'Frontend Developer',
  'Full-Stack Engineer',
  'Product Manager',
  'Data Analyst',
  'DevOps Engineer',
];

const WIZARD_STEPS = [
  { key: 'basics', label: 'Basics & template' },
  { key: 'personal', label: 'Personal details' },
] as const;

const normalizeOptionalUrl = (raw?: string): string | undefined => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return undefined;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
};

const isValidEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export const CreateResumeWizardModal: React.FC<CreateResumeWizardModalProps> = ({
  isOpen,
  onClose,
  existingTitles = [],
  onSwitchToImport,
  onCreated,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { createResume, updateResume } = useResumeBackend();
  const { templates } = useTemplates();
  const { data: publicConfig } = usePublicConfig();
  const billingEnabled = publicConfig?.billing?.enabled !== false;

  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [creationPhase, setCreationPhase] = useState<'idle' | 'creating' | 'styling' | 'opening'>('idle');
  const [submitError, setSubmitError] = useState<AppApiError | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  // Step 1: Basics & Template
  const [resumeTitle, setResumeTitle] = useState('Backend Engineer');
  const [selectedTemplate, setSelectedTemplate] = useState('professional');

  // Step 2: Personal Details (skippable)
  const [fullName, setFullName] = useState('');
  const [professionalTitle, setProfessionalTitle] = useState('');
  const [headlineTouched, setHeadlineTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [showOnlineLinks, setShowOnlineLinks] = useState(false);
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [portfolio, setPortfolio] = useState('');

  const premiumGatingEnabled = publicConfig?.settings?.enable_premium_templates === true;
  const userTier = (user as any)?.subscriptionTier || 'free';
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const isTemplateLocked = (requiredTier?: string) =>
    premiumGatingEnabled &&
    !isAdmin &&
    Boolean(requiredTier) &&
    requiredTier !== 'free' &&
    userTier === 'free';

  // Reset wizard ONLY on closed -> open transition (never mid-submit when resumes list updates)
  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;

    const existingLower = new Set(existingTitles.map((t) => t.toLowerCase()));
    const suggestedTitle =
      ROLE_SUGGESTIONS.find((role) => !existingLower.has(role.toLowerCase())) ||
      `Software Engineer ${existingTitles.length + 1}`;

    const defaultUnlockedTemplate =
      templates.find((t) => t.slug === 'professional' && !isTemplateLocked(t.requiredTier))?.slug ||
      templates.find((t) => !isTemplateLocked(t.requiredTier))?.slug ||
      'professional';

    setStep(0);
    setSubmitError(null);
    setIsSubmitting(false);
    setCreationPhase('idle');
    setResumeTitle(suggestedTitle);
    setSelectedTemplate(defaultUnlockedTemplate);

    setFullName(user?.fullName?.trim() || '');
    setProfessionalTitle(suggestedTitle);
    setHeadlineTouched(false);
    setEmail(user?.email?.trim() || '');
    setPhone('');
    setLocation('');
    setShowOnlineLinks(false);
    setLinkedin('');
    setGithub('');
    setPortfolio('');
  }, [isOpen, existingTitles, user?.fullName, user?.email]);

  // Scroll body back to top on step transitions
  useEffect(() => {
    if (isOpen && scrollBodyRef.current) {
      scrollBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step, isOpen]);

  // Escape key closes modal when not submitting
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = 'unset';
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, isSubmitting, onClose]);

  const sampleResume = useMemo(() => getSamplePreviewResume(), []);

  const handleTitleUpdate = (value: string) => {
    setResumeTitle(value);
    if (!headlineTouched) {
      setProfessionalTitle(value);
    }
  };

  const handleCreate = async (options?: { skipPersonal?: boolean }) => {
    setIsSubmitting(true);
    setCreationPhase('creating');
    setSubmitError(null);

    try {
      const finalTitle = resumeTitle.trim() || 'Backend Engineer';

      // Build personalInfo compatible with backend POST /resumes createResumeSchema
      const safeFullName =
        (!options?.skipPersonal && fullName.trim()) ||
        user?.fullName?.trim() ||
        'Maya Nair';
      const candidateEmail = !options?.skipPersonal ? email.trim() : '';
      const safeEmail = isValidEmail(candidateEmail)
        ? candidateEmail
        : user?.email && isValidEmail(user.email)
        ? user.email
        : 'you@example.com';

      const personalInfoForCreate: Record<string, string> = {
        fullName: safeFullName,
        email: safeEmail,
      };

      if (!options?.skipPersonal) {
        if (phone.trim()) personalInfoForCreate.phone = phone.trim();
        if (location.trim()) personalInfoForCreate.location = location.trim();
        const normLinkedin = normalizeOptionalUrl(linkedin);
        const normGithub = normalizeOptionalUrl(github);
        const normWebsite = normalizeOptionalUrl(portfolio);
        if (normLinkedin) personalInfoForCreate.linkedin = normLinkedin;
        if (normGithub) personalInfoForCreate.github = normGithub;
        if (normWebsite) personalInfoForCreate.website = normWebsite;
      }

      // Pre-fill all remaining sections with default starter data as before
      const content: ResumeContent = {
        personalInfo: personalInfoForCreate as any,
      };

      defaultSections.forEach((section) => {
        if (section.type === 'summary' && 'summary' in section.content) {
          content.summary = section.content.summary;
        } else if (section.type === 'experience' && 'experiences' in section.content) {
          content.experience = section.content.experiences;
        } else if (section.type === 'education' && 'education' in section.content) {
          content.education = section.content.education;
        } else if (section.type === 'skills' && 'skills' in section.content) {
          content.skills = section.content.skills;
        } else if (section.type === 'projects' && 'projects' in section.content) {
          content.projects = section.content.projects;
        } else if (section.type === 'certifications' && 'certifications' in section.content) {
          content.certifications = section.content.certifications;
        } else if (section.type === 'additional-info' && 'additionalInfo' in section.content) {
          content.additionalInfo = section.content.additionalInfo;
        }
      });

      const created = await createResume({
        title: finalTitle,
        templateId: selectedTemplate || 'professional',
        content,
      });

      // Persist Professional title / portfolio via updateResume (supported by personalInfoUpdateSchema)
      const headlineToSave = !options?.skipPersonal ? professionalTitle.trim() : '';
      const portfolioUrl = !options?.skipPersonal ? normalizeOptionalUrl(portfolio) : undefined;
      if (headlineToSave || portfolioUrl) {
        setCreationPhase('styling');
        await updateResume({
          content: {
            ...content,
            personalInfo: {
              ...personalInfoForCreate,
              ...(headlineToSave ? { title: headlineToSave } : {}),
              ...(portfolioUrl ? { portfolio: portfolioUrl } : {}),
            } as any,
          },
        }).catch(() => {
          // Non-fatal: resume is already created
        });
      }

      // Brief completion beat before handing off straight to the Editor route (no onClose() Dashboard flash)
      setCreationPhase('opening');
      await new Promise((resolve) => setTimeout(resolve, 180));
      onCreated(created.id);
    } catch (err: unknown) {
      setSubmitError(normalizeError(err, 'Could not create resume. Please try again.'));
      setCreationPhase('idle');
      setIsSubmitting(false);
    }
  };

  const handleMobileFocusCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      typeof window !== 'undefined' &&
      window.innerWidth < 768 &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
    ) {
      setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 180);
    }
  };

  if (!isOpen) return null;

  const progressPercent = step === 0 ? 50 : 100;
  const selectedTemplateName =
    templates.find((t) => t.slug === selectedTemplate)?.name || 'Professional';
  const creationProgressPercent =
    creationPhase === 'creating' ? 45 : creationPhase === 'styling' ? 80 : 100;
  const creationPhaseLabel =
    creationPhase === 'creating'
      ? 'Creating your resume…'
      : creationPhase === 'styling'
      ? 'Applying template & details…'
      : 'Opening editor…';

  return createPortal(
    <div
      className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Create new resume"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={() => !isSubmitting && onClose()}
      />

      {/* Full-viewport sheet on mobile (100dvh), centered dialog on sm+ */}
      <div
        className="relative z-10 w-full sm:max-w-[640px] h-[100dvh] sm:h-auto sm:max-h-[92vh] bg-surface sm:border sm:border-border-ui rounded-none sm:rounded-card shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Seamless Preparing Overlay during creation & route handoff */}
        {isSubmitting && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-30 bg-surface flex flex-col items-center justify-center px-6 py-12 text-center animate-editor-enter"
          >
            <div className="relative mb-6">
              <div className="w-16 h-16 rounded-[18px] bg-accent-soft flex items-center justify-center">
                {creationPhase === 'opening' ? (
                  <div className="w-10 h-10 rounded-[10px] bg-success text-white flex items-center justify-center">
                    <Check className="w-5 h-5 stroke-[2.5]" />
                  </div>
                ) : (
                  <BrandMark size="md" showText={false} />
                )}
              </div>
              {creationPhase !== 'opening' && (
                <div className="absolute -inset-1.5 rounded-[22px] border-2 border-accent/25 border-t-accent animate-spin" />
              )}
            </div>

            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
              Preparing your workspace
            </p>
            <h3 className="text-[22px] font-bold text-ink tracking-tight mt-1.5 max-w-md truncate">
              {resumeTitle.trim() || 'Backend Engineer'}
            </h3>
            <p className="text-[13px] font-medium text-ink-muted mt-1">
              {selectedTemplateName} template · {creationPhaseLabel}
            </p>

            <div className="w-full max-w-[260px] h-1.5 bg-canvas rounded-full overflow-hidden mt-6">
              <div
                className="h-full bg-accent rounded-full transition-all duration-300 ease-out"
                style={{ width: `${creationProgressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Sticky Header */}
        <div className="px-4 sm:px-6 pt-[calc(0.875rem+env(safe-area-inset-top))] sm:pt-5 pb-3.5 sm:pb-4 border-b border-border-ui flex-shrink-0 space-y-2.5 sm:space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.06em] text-accent truncate">
              Step {step + 1} of 2 · {WIZARD_STEPS[step].label}
            </p>

            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleCreate({ skipPersonal: true })}
                className="text-[12px] sm:text-[13px] font-semibold text-accent hover:underline px-2 sm:px-2.5 min-h-[40px] rounded-control whitespace-nowrap disabled:opacity-50"
              >
                <span className="sm:hidden">Skip to editor</span>
                <span className="hidden sm:inline">Skip &amp; open editor</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                aria-label="Close"
                className="w-10 h-10 -mr-1.5 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <h2 className="text-[19px] sm:text-[22px] font-bold text-ink tracking-tight leading-snug">
            {step === 0 ? 'Name your resume & pick a template' : 'Add your personal details'}
          </h2>

          {/* Progress Bar + 2 Step Tabs */}
          <div className="space-y-2 pt-0.5">
            <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden">
              <div
                className="h-full bg-accent rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {WIZARD_STEPS.map((item, idx) => {
                const isCurrent = idx === step;
                const isDone = idx < step;
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setStep(idx)}
                    className={`text-left text-[12px] font-semibold truncate py-0.5 transition-colors ${
                      isCurrent
                        ? 'text-accent'
                        : isDone
                        ? 'text-ink hover:text-accent'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {idx + 1}. {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div
          ref={scrollBodyRef}
          onFocusCapture={handleMobileFocusCapture}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 sm:py-5 custom-scrollbar space-y-5"
        >
          {submitError && (() => {
            const presented = presentError(submitError, { billingEnabled });
            return (
              <InlineAlert
                variant={presented.severity}
                title={presented.title}
                message={presented.message}
                fieldErrors={presented.fieldErrors}
                action={
                  presented.action?.kind === 'upgrade'
                    ? {
                        label: presented.action.label,
                        onClick: () => {
                          onClose();
                          navigate(presented.action?.to || '/pricing');
                        },
                      }
                    : undefined
                }
                onDismiss={() => setSubmitError(null)}
              />
            );
          })()}

          {/* STEP 1: Basics & Template */}
          {step === 0 && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <Input
                  label="Resume title"
                  value={resumeTitle}
                  onChange={(e) => handleTitleUpdate(e.target.value)}
                  placeholder="e.g., Backend Engineer"
                  helperText="Name resumes by target role so tailored versions stay easy to tell apart."
                  autoFocus
                />

                <div className="flex flex-wrap gap-1.5">
                  {ROLE_SUGGESTIONS.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleTitleUpdate(role)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-control text-[12px] font-semibold border transition-colors ${
                        resumeTitle.toLowerCase() === role.toLowerCase()
                          ? 'bg-accent-soft text-accent border-accent-border'
                          : 'bg-canvas text-ink-muted border-border-ui hover:text-ink hover:border-border-ui-strong'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              {/* Visual Template Picker */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-ink">Choose a template</span>
                  <span className="text-[12px] text-ink-muted">You can switch anytime</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                  {templates.map((tpl, idx) => {
                    const locked = isTemplateLocked(tpl.requiredTier);
                    const isSelected = selectedTemplate === tpl.slug;
                    const tint = getTemplateBackdropColor(tpl.slug, idx);

                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        disabled={locked}
                        onClick={() => !locked && setSelectedTemplate(tpl.slug)}
                        className={`text-left bg-surface rounded-[12px] p-1.5 sm:p-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          locked
                            ? 'border border-border-ui opacity-65 cursor-not-allowed'
                            : isSelected
                            ? 'border-2 border-accent-border bg-accent-soft/20 shadow-xs'
                            : 'border border-border-ui hover:border-border-ui-strong'
                        }`}
                      >
                        <LiveResumeThumbnail
                          resume={sampleResume}
                          templateOverride={tpl.slug}
                          backdropColor={tint}
                          className="w-full h-[112px] sm:h-[130px]"
                        />
                        <div className="flex items-center justify-between gap-1 pt-2 px-1">
                          <span className="text-[13px] font-bold text-ink truncate">
                            {tpl.name}
                          </span>
                          {locked ? (
                            <Lock className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" />
                          ) : isSelected ? (
                            <Check className="w-3.5 h-3.5 text-accent stroke-[2.5] flex-shrink-0" />
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Import Shortcut */}
              <div className="pt-1 border-t border-border-ui flex items-center justify-between flex-wrap gap-2">
                <span className="text-[13px] text-ink-muted">
                  Already have an existing resume file?
                </span>
                <button
                  type="button"
                  onClick={onSwitchToImport}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline min-h-[36px]"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import PDF, DOCX, or JSON →</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Personal Details (Skippable) */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-[14px] text-ink-muted">
                These details appear at the top of your resume. Other sections will start with editable starter content so you can tailor them right away.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Maya Nair"
                  autoFocus
                />
                <Input
                  label="Professional title"
                  value={professionalTitle}
                  onChange={(e) => {
                    setHeadlineTouched(true);
                    setProfessionalTitle(e.target.value);
                  }}
                  placeholder="Backend Engineer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maya@example.com"
                />
                <Input
                  label="Phone number"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 123-4567"
                />
              </div>

              <Input
                label="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Kochi, India"
              />

              {/* Collapsible Online Profiles */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowOnlineLinks((v) => !v)}
                  aria-expanded={showOnlineLinks}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent hover:underline min-h-[38px]"
                >
                  <span>Online profiles (LinkedIn, GitHub, Portfolio)</span>
                  {showOnlineLinks ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>

                {showOnlineLinks && (
                  <div className="mt-3 p-4 rounded-card bg-canvas border border-border-ui space-y-3.5">
                    <Input
                      label="LinkedIn URL"
                      type="url"
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      placeholder="https://linkedin.com/in/yourprofile"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <Input
                        label="GitHub URL"
                        type="url"
                        value={github}
                        onChange={(e) => setGithub(e.target.value)}
                        placeholder="https://github.com/yourhandle"
                      />
                      <Input
                        label="Portfolio / Website"
                        type="url"
                        value={portfolio}
                        onChange={(e) => setPortfolio(e.target.value)}
                        placeholder="https://yourportfolio.dev"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer with mobile safe-area padding */}
        <div className="px-3.5 sm:px-6 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:py-4 bg-surface border-t border-border-ui flex items-center justify-between gap-2 sm:gap-3 flex-shrink-0">
          {step === 0 ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-[42px] sm:min-h-[44px] sm:px-4 whitespace-nowrap"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-[42px] sm:min-h-[44px] sm:px-4 whitespace-nowrap"
              onClick={() => setStep(0)}
              disabled={isSubmitting}
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {step === 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-[42px] sm:min-h-[44px] whitespace-nowrap"
                disabled={isSubmitting}
                onClick={() => handleCreate({ skipPersonal: true })}
              >
                Skip
              </Button>
            )}

            {step === 0 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="min-h-[42px] sm:min-h-[44px] sm:px-5 whitespace-nowrap"
                disabled={isSubmitting || !resumeTitle.trim()}
                onClick={() => setStep(1)}
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="min-h-[42px] sm:min-h-[44px] sm:px-5 whitespace-nowrap"
                loading={isSubmitting}
                onClick={() => handleCreate()}
              >
                <Sparkles className="w-4 h-4 mr-1.5" />
                <span className="min-[380px]:hidden">Create</span>
                <span className="hidden min-[380px]:inline">Create resume</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CreateResumeWizardModal;
