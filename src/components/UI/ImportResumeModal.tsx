/**
 * ImportResumeModal Component
 * Mobile-responsive 2-step Resume Import Wizard aligned with the ResumeBuildr design system:
 *   Step 1: Upload File (PDF, DOCX, TXT, JSON up to 5 MB) or Paste Resume Text (AI-enhanced by default)
 *   Step 2: Highlighted Match Score + AI Parse Status / Retry Banner + Review & Map Sections before importing
 */

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { Input } from './Input';
import { NativeSelect } from './NativeSelect';
import { BrandMark } from './BrandMark';
import {
  Upload,
  FileText,
  FileJson,
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowRight,
  ClipboardPaste,
  Sparkles,
  Eye,
  Plus,
  Columns2,
  AlignJustify,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppApiError, isUpgradeError, normalizeError } from '../../utils/apiError';
import { presentError } from '../../utils/errorMessages';
import { useUpgradePrompt } from '../../contexts/UpgradePromptContext';
import { resumeService } from '../../services/resume.service';
import { useTemplates, usePublicConfig } from '../../hooks/useTemplates';
import { useAuth } from '../../contexts/AuthContext';
import type {
  ImportSectionType,
  ParseResumeResponse,
  PersonalInfo,
  ResumeContent,
  ResumeResponse,
  SectionMetadata,
  SectionParseReport,
} from '../../types/api.types';

interface ImportResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (resume: ResumeResponse) => void;
}

type InputTab = 'file' | 'paste';
type WizardStep = 'upload' | 'review';
type MappingTarget = ImportSectionType | 'exclude';

const SECTION_TYPE_OPTIONS: Array<{ value: MappingTarget; label: string }> = [
  { value: 'summary', label: 'Professional Summary' },
  { value: 'experience', label: 'Work Experience' },
  { value: 'projects', label: 'Projects' },
  { value: 'skills', label: 'Technical Skills' },
  { value: 'education', label: 'Education' },
  { value: 'certifications', label: 'Certifications' },
  { value: 'additional-info', label: 'Additional Information' },
  { value: 'custom', label: 'Custom Section' },
  { value: 'exclude', label: 'Exclude from import' },
];

const DEFAULT_TITLES: Record<ImportSectionType, string> = {
  summary: 'Professional Summary',
  skills: 'Technical Skills',
  experience: 'Work Experience',
  projects: 'Projects',
  education: 'Education',
  certifications: 'Certifications',
  'additional-info': 'Additional Information',
  custom: 'Custom Section',
};

const DEFAULT_SECTION_ORDER_PRIORITY: Record<ImportSectionType, number> = {
  summary: 0,
  skills: 1,
  experience: 2,
  projects: 3,
  education: 4,
  certifications: 5,
  'additional-info': 6,
  custom: 7,
};

const MATCH_REASON_LABELS: Record<SectionParseReport['matchReason'], string> = {
  'exact-heading': 'Exact heading',
  'fuzzy-heading': 'Smart heading',
  'content-inferred': 'Inferred from content',
  positional: 'Detected by position',
  'custom-fallback': 'Kept as custom',
  'json-direct': 'Direct JSON',
};

const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.json'];

function extractApiError(err: unknown): { message: string; code?: string; apiError: AppApiError } {
  const apiError = normalizeError(err, 'Something went wrong while processing your resume.');
  return {
    message: apiError.message,
    code: apiError.code,
    apiError,
  };
}

function makeTempId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Circular SVG Match Score Ring
 */
const MatchScoreRing: React.FC<{ score: number }> = ({ score }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80 ? '#09755C' : clamped >= 60 ? '#B4692B' : '#A73543';
  const trackColor =
    clamped >= 80 ? '#CBEFE1' : clamped >= 60 ? '#F4DEC0' : '#F4D4D8';
  const textClass =
    clamped >= 80 ? 'text-success' : clamped >= 60 ? 'text-warning' : 'text-danger';

  return (
    <div className="relative w-[68px] h-[68px] flex-shrink-0 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth="5.5"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <span className={`absolute text-[16px] font-bold tracking-tight ${textClass}`}>
        {clamped}%
      </span>
    </div>
  );
};

export const ImportResumeModal: React.FC<ImportResumeModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { templates } = useTemplates();
  const { data: publicConfig } = usePublicConfig();
  const { showUpgradePrompt } = useUpgradePrompt();
  const billingEnabled = publicConfig?.billing?.enabled !== false;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const premiumGatingEnabled = publicConfig?.settings?.enable_premium_templates === true;
  const userTier = (user as any)?.subscriptionTier || 'free';
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const isTemplateLocked = (requiredTier?: string) =>
    premiumGatingEnabled &&
    !isAdmin &&
    Boolean(requiredTier) &&
    requiredTier !== 'free' &&
    userTier === 'free';
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  // Step & Input state
  const [step, setStep] = useState<WizardStep>('upload');
  const [inputTab, setInputTab] = useState<InputTab>('file');
  const [isDragging, setIsDragging] = useState(false);
  const [pastedText, setPastedText] = useState('');

  // Loading & Error state
  const [isParsing, setIsParsing] = useState(false);
  const [isEnhancingAi, setIsEnhancingAi] = useState(false);
  const [savePhase, setSavePhase] = useState<'idle' | 'saving' | 'opening'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [errorObj, setErrorObj] = useState<AppApiError | null>(null);
  const [isScannedPdfError, setIsScannedPdfError] = useState(false);

  // Retain last source input so user can trigger on-demand "Enhance with AI" in Step 2
  const [lastUploadedFile, setLastUploadedFile] = useState<File | null>(null);
  const [lastPastedText, setLastPastedText] = useState<string | null>(null);

  // Parsed & Review editable state
  const [parsed, setParsed] = useState<ParseResumeResponse | null>(null);
  const [resumeTitle, setResumeTitle] = useState('');
  const [templateId, setTemplateId] = useState('professional');
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({
    fullName: '',
    title: '',
    email: '',
    phone: '',
    location: '',
  });
  const [showOnlineLinks, setShowOnlineLinks] = useState(false);
  const [sectionMappings, setSectionMappings] = useState<Record<string, MappingTarget>>({});
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [rawViewSections, setRawViewSections] = useState<Record<string, boolean>>({});
  const [includeUnmappedAsCustom, setIncludeUnmappedAsCustom] = useState(false);

  const isBusy = isParsing || isEnhancingAi || savePhase !== 'idle';

  const resetState = () => {
    setStep('upload');
    setInputTab('file');
    setIsDragging(false);
    setPastedText('');
    setIsParsing(false);
    setIsEnhancingAi(false);
    setSavePhase('idle');
    setError(null);
    setErrorObj(null);
    setIsScannedPdfError(false);
    setLastUploadedFile(null);
    setLastPastedText(null);
    setParsed(null);
    setResumeTitle('');
    setTemplateId('professional');
    setPersonalInfo({ fullName: '', title: '', email: '', phone: '', location: '' });
    setShowOnlineLinks(false);
    setSectionMappings({});
    setExpandedSections({});
    setRawViewSections({});
    setIncludeUnmappedAsCustom(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Reset only on closed -> open transition
  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (justOpened) {
      resetState();
    }
  }, [isOpen]);

  // Auto-scroll body back to top on step changes
  useEffect(() => {
    if (isOpen && scrollBodyRef.current) {
      scrollBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step, isOpen]);

  // Escape & body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = 'unset';
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, isBusy, onClose]);

  const handleClose = () => {
    if (isBusy) return;
    onClose();
  };

  const initializeReviewState = (result: ParseResumeResponse) => {
    setParsed(result);
    setResumeTitle(result.suggestedTitle || 'Imported Resume');
    const suggestedSlug = result.suggestedTemplateId || 'professional';
    const suggestedObj = templates.find((t) => t.slug === suggestedSlug);
    const firstUnlocked = templates.find((t) => !isTemplateLocked(t.requiredTier));
    const safeTemplateSlug =
      suggestedObj && !isTemplateLocked(suggestedObj.requiredTier)
        ? suggestedObj.slug
        : firstUnlocked?.slug || 'professional';
    setTemplateId(safeTemplateSlug);
    const initialPortfolio =
      result.content.personalInfo?.portfolio || result.content.personalInfo?.website || '';
    setPersonalInfo({
      fullName: result.content.personalInfo?.fullName || '',
      title: result.content.personalInfo?.title || '',
      email: result.content.personalInfo?.email || '',
      phone: result.content.personalInfo?.phone || '',
      location: result.content.personalInfo?.location || '',
      linkedin: result.content.personalInfo?.linkedin || '',
      github: result.content.personalInfo?.github || '',
      portfolio: initialPortfolio,
      website: initialPortfolio,
    });

    const initialMappings: Record<string, MappingTarget> = {};
    const initialExpanded: Record<string, boolean> = {};
    for (const report of result.meta.sectionReports) {
      initialMappings[report.sectionId] = report.mappedType;
      if (report.confidence !== 'high') {
        initialExpanded[report.sectionId] = true;
      }
    }
    setSectionMappings(initialMappings);
    setExpandedSections(initialExpanded);
    setRawViewSections({});
    setIncludeUnmappedAsCustom(false);
    setShowOnlineLinks(false);
    setStep('review');
  };

  const handleFileSelected = async (file: File) => {
    setError(null);
    setIsScannedPdfError(false);

    const ext = `.${(file.name.split('.').pop() || '').toLowerCase()}`;
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      setError('Unsupported file type. Please upload a PDF, DOCX, TXT, or JSON file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File is larger than 5 MB. Please upload a smaller file.');
      return;
    }

    try {
      setIsParsing(true);
      setLastUploadedFile(file);
      setLastPastedText(null);
      const result = await resumeService.parseResumeFile(file);
      initializeReviewState(result);
    } catch (err) {
      const { message, code } = extractApiError(err);
      setError(message);
      setIsScannedPdfError(code === 'SCANNED_PDF_DETECTED');
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePasteSubmit = async () => {
    setError(null);
    setIsScannedPdfError(false);
    if (pastedText.trim().length < 20) {
      setError('Please paste more of your resume text (at least 20 characters).');
      return;
    }
    try {
      setIsParsing(true);
      setLastUploadedFile(null);
      setLastPastedText(pastedText);
      const result = await resumeService.parseResumeText(pastedText);
      initializeReviewState(result);
    } catch (err) {
      const { message } = extractApiError(err);
      setError(message);
    } finally {
      setIsParsing(false);
    }
  };

  const handleEnhanceWithAi = async () => {
    if (!lastUploadedFile && !lastPastedText) return;
    setError(null);
    try {
      setIsEnhancingAi(true);
      const result = lastUploadedFile
        ? await resumeService.parseResumeFile(lastUploadedFile, { forceAi: true })
        : await resumeService.parseResumeText(lastPastedText!, 'pasted-resume.txt', {
            forceAi: true,
          });
      initializeReviewState(result);
    } catch (err) {
      const { message } = extractApiError(err);
      setError(message);
    } finally {
      setIsEnhancingAi(false);
    }
  };

  /**
   * Build the final sanitized ResumeContent reflecting user edits to PersonalInfo
   * and any section remappings/exclusions chosen in Step 2.
   */
  const buildFinalContent = (): ResumeContent => {
    if (!parsed) return {};

    const cleanPersonalInfo: PersonalInfo = {
      fullName: personalInfo.fullName.trim(),
      title: personalInfo.title.trim(),
      email: personalInfo.email.trim(),
      phone: personalInfo.phone.trim(),
      location: personalInfo.location.trim(),
      ...(personalInfo.linkedin?.trim() ? { linkedin: personalInfo.linkedin.trim() } : {}),
      ...(personalInfo.github?.trim() ? { github: personalInfo.github.trim() } : {}),
      ...(personalInfo.portfolio?.trim() ? { portfolio: personalInfo.portfolio.trim() } : {}),
      ...(personalInfo.website?.trim() ? { website: personalInfo.website.trim() } : {}),
    };

    const src = parsed.content;
    const reports = parsed.meta.sectionReports;

    let summary = '';
    const experience = [] as NonNullable<ResumeContent['experience']>;
    const education = [] as NonNullable<ResumeContent['education']>;
    const skills = [] as NonNullable<ResumeContent['skills']>;
    const projects = [] as NonNullable<ResumeContent['projects']>;
    const certifications = [] as NonNullable<ResumeContent['certifications']>;
    const additionalInfo = [] as NonNullable<ResumeContent['additionalInfo']>;
    const customSections = [] as NonNullable<ResumeContent['customSections']>;
    const sectionOrder: SectionMetadata[] = [];

    const addedCanonical = new Set<string>();
    const consumedOriginalCanonical = new Set<string>();
    let orderIdx = 0;

    const pushCanonicalOrder = (type: ImportSectionType) => {
      if (type === 'custom' || addedCanonical.has(type)) return;
      addedCanonical.add(type);
      sectionOrder.push({
        id: type,
        type,
        title: DEFAULT_TITLES[type],
        enabled: true,
        order: DEFAULT_SECTION_ORDER_PRIORITY[type],
      });
    };

    for (const report of reports) {
      const target = sectionMappings[report.sectionId] ?? report.mappedType;
      if (target === 'exclude') continue;

      const isUnchanged = target === report.mappedType;

      if (isUnchanged) {
        if (report.mappedType === 'custom') {
          const cs = (src.customSections || []).find(
            (c) => c.id === report.sectionId || c.title === report.detectedHeading
          );
          if (cs) {
            customSections.push({
              ...cs,
              order: DEFAULT_SECTION_ORDER_PRIORITY.custom + orderIdx,
            });
            sectionOrder.push({
              id: cs.id,
              type: 'custom',
              title: cs.title,
              enabled: true,
              order: DEFAULT_SECTION_ORDER_PRIORITY.custom + orderIdx++,
            });
          }
          continue;
        }

        if (consumedOriginalCanonical.has(report.mappedType)) continue;
        consumedOriginalCanonical.add(report.mappedType);

        switch (report.mappedType) {
          case 'summary':
            if (src.summary) {
              summary = summary ? `${summary}\n\n${src.summary}` : src.summary;
              pushCanonicalOrder('summary');
            }
            break;
          case 'experience':
            if (src.experience?.length) {
              experience.push(...src.experience);
              pushCanonicalOrder('experience');
            }
            break;
          case 'education':
            if (src.education?.length) {
              education.push(...src.education);
              pushCanonicalOrder('education');
            }
            break;
          case 'skills':
            if (src.skills?.length) {
              skills.push(...src.skills);
              pushCanonicalOrder('skills');
            }
            break;
          case 'projects':
            if (src.projects?.length) {
              projects.push(...src.projects);
              pushCanonicalOrder('projects');
            }
            break;
          case 'certifications':
            if (src.certifications?.length) {
              certifications.push(...src.certifications);
              pushCanonicalOrder('certifications');
            }
            break;
          case 'additional-info':
            if (src.additionalInfo?.length) {
              additionalInfo.push(...src.additionalInfo);
              pushCanonicalOrder('additional-info');
            }
            break;
        }
      } else {
        const rawLines = report.rawText
          .split('\n')
          .map((l) => l.replace(/^[•\-*▪▸]\s*/, '').trim())
          .filter(Boolean);

        switch (target) {
          case 'summary': {
            const joined = rawLines.join(' ');
            if (joined) {
              summary = summary ? `${summary}\n\n${joined}` : joined;
              pushCanonicalOrder('summary');
            }
            break;
          }
          case 'skills': {
            const tokens = rawLines
              .flatMap((line) => line.split(/[,|•·;]+/))
              .map((t) => t.trim())
              .filter((t) => t.length > 0 && t.length <= 50);
            for (const name of tokens) {
              skills.push({
                id: makeTempId('sk'),
                name,
                category: report.detectedHeading || 'General',
                level: 'intermediate',
              });
            }
            if (tokens.length > 0) pushCanonicalOrder('skills');
            break;
          }
          case 'experience': {
            experience.push({
              id: makeTempId('exp'),
              jobTitle: report.detectedHeading || 'Role',
              company: '',
              location: '',
              startDate: '',
              current: false,
              description: rawLines[0] || '',
              achievements: rawLines.slice(1),
            });
            pushCanonicalOrder('experience');
            break;
          }
          case 'projects': {
            projects.push({
              id: makeTempId('proj'),
              name: report.detectedHeading || 'Project',
              description: rawLines[0] || '',
              techStack: [],
              startDate: '',
              current: false,
              achievements: rawLines.slice(1),
            });
            pushCanonicalOrder('projects');
            break;
          }
          case 'education': {
            education.push({
              id: makeTempId('edu'),
              degree: rawLines[0] || report.detectedHeading,
              institution: rawLines[1] || '',
              location: '',
              startDate: '',
            });
            pushCanonicalOrder('education');
            break;
          }
          case 'certifications': {
            for (const line of rawLines) {
              certifications.push({
                id: makeTempId('cert'),
                name: line,
                issuer: '',
                issueDate: '',
              });
            }
            if (rawLines.length > 0) pushCanonicalOrder('certifications');
            break;
          }
          case 'additional-info': {
            additionalInfo.push({
              id: makeTempId('add'),
              title: report.detectedHeading || 'Additional Information',
              content: rawLines,
            });
            pushCanonicalOrder('additional-info');
            break;
          }
          case 'custom': {
            const newId = makeTempId('cust');
            customSections.push({
              id: newId,
              title: report.detectedHeading || 'Custom Section',
              content: report.rawText,
              order: DEFAULT_SECTION_ORDER_PRIORITY.custom + orderIdx,
            });
            sectionOrder.push({
              id: newId,
              type: 'custom',
              title: report.detectedHeading || 'Custom Section',
              enabled: true,
              order: DEFAULT_SECTION_ORDER_PRIORITY.custom + orderIdx++,
            });
            break;
          }
        }
      }
    }

    if (includeUnmappedAsCustom && parsed.meta.unmappedLines.length > 0) {
      const newId = makeTempId('cust');
      customSections.push({
        id: newId,
        title: 'Additional Notes',
        content: parsed.meta.unmappedLines.join('\n'),
        order: DEFAULT_SECTION_ORDER_PRIORITY.custom + orderIdx,
      });
      sectionOrder.push({
        id: newId,
        type: 'custom',
        title: 'Additional Notes',
        enabled: true,
        order: DEFAULT_SECTION_ORDER_PRIORITY.custom + orderIdx++,
      });
    }

    sectionOrder.sort((a, b) => a.order - b.order);
    sectionOrder.forEach((sec, idx) => {
      sec.order = idx;
      if (sec.type === 'custom') {
        const cs = customSections.find((c) => c.id === sec.id);
        if (cs) cs.order = idx;
      }
    });

    return {
      personalInfo: cleanPersonalInfo,
      ...(summary ? { summary } : {}),
      ...(experience.length > 0 ? { experience } : {}),
      ...(education.length > 0 ? { education } : {}),
      ...(skills.length > 0 ? { skills } : {}),
      ...(projects.length > 0 ? { projects } : {}),
      ...(certifications.length > 0 ? { certifications } : {}),
      ...(additionalInfo.length > 0 ? { additionalInfo } : {}),
      ...(customSections.length > 0 ? { customSections } : {}),
      sectionOrder,
    };
  };

  const handleConfirmImport = async () => {
    if (!parsed) return;
    setError(null);
    setErrorObj(null);

    try {
      setSavePhase('saving');
      const finalContent = buildFinalContent();
      const created = await resumeService.importResume({
        title: resumeTitle.trim() || 'Imported Resume',
        templateId: templateId || 'professional',
        content: finalContent,
      });
      setSavePhase('opening');
      await new Promise((resolve) => setTimeout(resolve, 180));
      onImportSuccess(created);
    } catch (err) {
      const { apiError } = extractApiError(err);
      const presented = presentError(apiError, { billingEnabled });
      setError(presented.message);
      setErrorObj(apiError);
      setSavePhase('idle');
      if (isUpgradeError(apiError)) {
        showUpgradePrompt(apiError);
      }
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

  const activeSectionCount = useMemo(() => {
    if (!parsed) return 0;
    return parsed.meta.sectionReports.filter(
      (r) => (sectionMappings[r.sectionId] ?? r.mappedType) !== 'exclude'
    ).length;
  }, [parsed, sectionMappings]);

  const onlineLinksCount = [
    personalInfo.linkedin,
    personalInfo.github,
    personalInfo.portfolio || personalInfo.website,
  ].filter((v) => v && v.trim().length > 0).length;

  const renderSectionPreview = (report: SectionParseReport) => {
    if (!parsed) return null;
    if (rawViewSections[report.sectionId]) {
      return (
        <pre className="text-[12px] text-ink bg-canvas p-3.5 rounded-control border border-border-ui whitespace-pre-wrap font-mono max-h-48 overflow-y-auto">
          {report.rawText}
        </pre>
      );
    }

    const c = parsed.content;
    switch (report.mappedType) {
      case 'summary':
        return (
          <p className="text-[13px] text-ink-muted leading-relaxed">
            {c.summary || report.rawText}
          </p>
        );
      case 'experience':
        return (
          <div className="space-y-2.5">
            {(c.experience || []).map((exp) => (
              <div key={exp.id} className="text-[13px] border-l-2 border-accent/40 pl-3">
                <div className="font-semibold text-ink">
                  {exp.jobTitle || 'Role'}
                  {exp.company ? ` · ${exp.company}` : ''}
                </div>
                <div className="text-[12px] text-ink-muted">
                  {[exp.startDate, exp.current ? 'Present' : exp.endDate]
                    .filter(Boolean)
                    .join(' – ')}
                  {exp.location ? ` · ${exp.location}` : ''}
                </div>
                {exp.achievements && exp.achievements.length > 0 && (
                  <div className="text-[12px] text-ink-subtle mt-0.5">
                    {exp.achievements.length} bullet{exp.achievements.length !== 1 ? 's' : ''}{' '}
                    extracted
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      case 'education':
        return (
          <div className="space-y-2.5">
            {(c.education || []).map((edu) => (
              <div key={edu.id} className="text-[13px] border-l-2 border-accent/40 pl-3">
                <div className="font-semibold text-ink">{edu.degree}</div>
                <div className="text-[12px] text-ink-muted">
                  {edu.institution}
                  {edu.gpa ? ` · GPA ${edu.gpa}` : ''}
                </div>
                <div className="text-[12px] text-ink-muted">
                  {[edu.startDate, edu.endDate].filter(Boolean).join(' – ')}
                </div>
              </div>
            ))}
          </div>
        );
      case 'skills':
        return (
          <div className="flex flex-wrap gap-1.5">
            {(c.skills || []).slice(0, 30).map((sk) => (
              <span
                key={sk.id}
                className="inline-flex items-center px-2.5 py-1 rounded-control text-[12px] font-semibold bg-accent-soft text-accent"
              >
                {sk.name}
              </span>
            ))}
            {(c.skills?.length || 0) > 30 && (
              <span className="text-[12px] text-ink-muted self-center pl-1">
                +{(c.skills?.length || 0) - 30} more
              </span>
            )}
          </div>
        );
      case 'projects':
        return (
          <div className="space-y-2.5">
            {(c.projects || []).map((p) => (
              <div key={p.id} className="text-[13px] border-l-2 border-success/50 pl-3">
                <div className="font-semibold text-ink">{p.name}</div>
                {p.techStack && p.techStack.length > 0 && (
                  <div className="text-[12px] text-ink-muted">Tech: {p.techStack.join(', ')}</div>
                )}
                {p.description && (
                  <div className="text-[12px] text-ink-muted line-clamp-2 mt-0.5">
                    {p.description}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      case 'certifications':
        return (
          <ul className="space-y-1 text-[13px] text-ink-muted list-disc list-inside">
            {(c.certifications || []).map((cert) => (
              <li key={cert.id}>
                <span className="font-semibold text-ink">{cert.name}</span>
                {cert.issuer ? ` — ${cert.issuer}` : ''}
                {cert.issueDate ? ` (${cert.issueDate})` : ''}
              </li>
            ))}
          </ul>
        );
      case 'additional-info':
        return (
          <div className="space-y-1.5 text-[13px] text-ink-muted">
            {(c.additionalInfo || []).map((item) => (
              <div key={item.id}>
                <span className="font-semibold text-ink">{item.title}:</span>{' '}
                {item.content.join(', ')}
              </div>
            ))}
          </div>
        );
      default:
        return (
          <p className="text-[13px] text-ink-muted whitespace-pre-wrap line-clamp-4">
            {report.rawText}
          </p>
        );
    }
  };

  const confidenceBadgeClass = (level: 'high' | 'medium' | 'low') => {
    if (level === 'high') return 'bg-success-soft text-success';
    if (level === 'medium') return 'bg-warning-soft text-warning';
    return 'bg-danger-soft text-danger';
  };

  if (!isOpen) return null;

  const progressPercent = step === 'upload' ? 50 : 100;
  const activeOverlay = isParsing || isEnhancingAi || savePhase !== 'idle';
  const isJsonUpload = Boolean(lastUploadedFile?.name.toLowerCase().endsWith('.json'));
  const score = parsed?.meta.overallConfidence ?? 0;
  const aiQuotaExhausted =
    parsed?.meta.aiFallbackReason === 'quota_exceeded' ||
    (parsed?.meta.aiQuota !== undefined &&
      parsed.meta.aiQuota.limit !== -1 &&
      parsed.meta.aiQuota.remaining <= 0);
  const canRetryAi =
    Boolean(parsed?.meta.aiAvailable) && !parsed?.meta.aiEnhanced && !aiQuotaExhausted;

  const scoreTone =
    score >= 80
      ? {
          label: 'High accuracy',
          badgeClass: 'bg-success-soft text-success',
          cardBorder: 'border-success/25',
        }
      : score >= 60
      ? {
          label: canRetryAi
            ? 'Moderate — Retry with AI or review below'
            : 'Moderate — Review sections below',
          badgeClass: 'bg-warning-soft text-warning',
          cardBorder: 'border-warning/30',
        }
      : {
          label: canRetryAi
            ? 'Low match — Retry with AI recommended'
            : 'Low match — Review sections below',
          badgeClass: 'bg-danger-soft text-danger',
          cardBorder: 'border-danger/30',
        };

  // Avoid repeating AI fallback messages already displayed in the dedicated AI status banner
  const visibleWarnings =
    !parsed
      ? []
      : !parsed.meta.aiAvailable || parsed.meta.aiEnhanced
      ? parsed.meta.warnings
      : parsed.meta.warnings.filter(
          (w) =>
            !w.includes('free AI-enhanced parses') &&
            !w.includes('AI enhancement was temporarily unavailable')
        );

  return createPortal(
    <div
      className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Import existing resume"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={() => !isBusy && handleClose()}
      />

      {/* Full-viewport sheet on mobile (100dvh), centered dialog on sm+ */}
      <div
        className="relative z-10 w-full sm:max-w-[740px] h-[100dvh] sm:h-auto sm:max-h-[92vh] bg-surface sm:border sm:border-border-ui rounded-none sm:rounded-card shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Branded Processing / Importing Overlay */}
        {activeOverlay && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-30 bg-surface flex flex-col items-center justify-center px-6 py-12 text-center animate-editor-enter"
          >
            <div className="relative mb-6">
              <div className="w-16 h-16 rounded-[18px] bg-accent-soft flex items-center justify-center">
                {savePhase === 'opening' ? (
                  <div className="w-10 h-10 rounded-[10px] bg-success text-white flex items-center justify-center">
                    <Check className="w-5 h-5 stroke-[2.5]" />
                  </div>
                ) : isEnhancingAi || (isParsing && !isJsonUpload) ? (
                  <div className="w-10 h-10 rounded-[10px] bg-accent text-white flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                ) : (
                  <BrandMark size="md" showText={false} />
                )}
              </div>
              {savePhase !== 'opening' && (
                <div className="absolute -inset-1.5 rounded-[22px] border-2 border-accent/25 border-t-accent animate-spin" />
              )}
            </div>

            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
              {isEnhancingAi
                ? 'Retrying AI parsing'
                : savePhase !== 'idle'
                ? 'Preparing your workspace'
                : isJsonUpload
                ? 'Reading JSON resume'
                : 'AI-powered import'}
            </p>
            <h3 className="text-[21px] sm:text-[22px] font-bold text-ink tracking-tight mt-1.5 max-w-md truncate">
              {savePhase !== 'idle'
                ? resumeTitle.trim() || 'Imported Resume'
                : lastUploadedFile?.name || 'Pasted resume text'}
            </h3>
            <p className="text-[13px] font-medium text-ink-muted mt-1 max-w-sm">
              {isEnhancingAi
                ? 'Refining sections, roles, dates, and bullet points with AI…'
                : savePhase === 'saving'
                ? 'Saving your imported sections…'
                : savePhase === 'opening'
                ? 'Opening editor…'
                : isJsonUpload
                ? 'Mapping structured resume sections…'
                : 'Extracting sections, roles, dates, and bullet points with AI…'}
            </p>

            <div className="w-full max-w-[260px] h-1.5 bg-canvas rounded-full overflow-hidden mt-6">
              <div
                className="h-full bg-accent rounded-full transition-all duration-500 ease-out"
                style={{
                  width:
                    savePhase === 'opening'
                      ? '100%'
                      : savePhase === 'saving'
                      ? '75%'
                      : '65%',
                }}
              />
            </div>
          </div>
        )}

        {/* Sticky Header */}
        <div className="px-4 sm:px-6 pt-[calc(0.875rem+env(safe-area-inset-top))] sm:pt-5 pb-3.5 sm:pb-4 border-b border-border-ui flex-shrink-0 space-y-2.5 sm:space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.06em] text-accent truncate">
              {step === 'upload'
                ? 'Step 1 of 2 · Upload or paste'
                : 'Step 2 of 2 · Review & map sections'}
            </p>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleClose}
              aria-label="Close import modal"
              className="w-10 h-10 -mr-1.5 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2 className="text-[19px] sm:text-[22px] font-bold text-ink tracking-tight leading-snug">
            {step === 'upload' ? 'Import existing resume' : 'Review your parsed resume'}
          </h2>

          <div className="space-y-2 pt-0.5">
            <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden">
              <div
                className="h-full bg-accent rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px] font-semibold">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  if (step === 'review') {
                    setStep('upload');
                    setError(null);
                  }
                }}
                className={`text-left truncate transition-colors ${
                  step === 'upload' ? 'text-accent' : 'text-ink hover:text-accent'
                }`}
              >
                1. Upload or paste
              </button>
              <button
                type="button"
                disabled={isBusy || !parsed}
                onClick={() => {
                  if (step === 'upload' && parsed) {
                    setStep('review');
                    setError(null);
                  }
                }}
                className={`text-left truncate transition-colors ${
                  step === 'review'
                    ? 'text-accent'
                    : parsed
                    ? 'text-ink hover:text-accent cursor-pointer'
                    : 'text-ink-muted cursor-default'
                }`}
              >
                2. Review &amp; map sections
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div
          ref={scrollBodyRef}
          onFocusCapture={handleMobileFocusCapture}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 sm:py-5 custom-scrollbar space-y-5"
        >
          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 p-4 rounded-card bg-danger-soft border border-danger/25"
            >
              <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
              <div className="flex-1 text-[13px] text-danger">
                <p className="font-medium leading-relaxed">{error}</p>
                {isScannedPdfError && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputTab('paste');
                      setError(null);
                      setErrorObj(null);
                      setIsScannedPdfError(false);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Switch to Paste text →</span>
                  </button>
                )}
                {errorObj && isUpgradeError(errorObj) && billingEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      navigate(errorObj.details?.upgradeUrl || '/pricing');
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-accent text-white text-[12.5px] font-semibold hover:bg-accent-hover transition-colors"
                  >
                    <span>Upgrade Plan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 1: UPLOAD OR PASTE */}
          {step === 'upload' && (
            <div className="space-y-5">
              {/* Segmented 2-Pill Mode Switcher */}
              <div
                className="grid grid-cols-2 gap-2 p-1 rounded-[12px] bg-canvas border border-border-ui"
                role="tablist"
                aria-label="Import method"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === 'file'}
                  onClick={() => {
                    setInputTab('file');
                    setError(null);
                  }}
                  className={`min-h-[42px] rounded-control text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    inputTab === 'file'
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload file</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === 'paste'}
                  onClick={() => {
                    setInputTab('paste');
                    setError(null);
                  }}
                  className={`min-h-[42px] rounded-control text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    inputTab === 'paste'
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <ClipboardPaste className="w-4 h-4" />
                  <span>Paste text</span>
                </button>
              </div>

              {inputTab === 'file' ? (
                <>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Drop your resume here or press Enter to browse files"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDragging(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDragging(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleFileSelected(file);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`rounded-card border-2 border-dashed px-6 py-10 sm:py-12 text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      isDragging
                        ? 'border-accent bg-accent-soft/50'
                        : 'border-border-ui-strong bg-canvas hover:border-accent-border hover:bg-accent-soft/20'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center mx-auto mb-3.5">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-[15px] font-bold text-ink">
                      Drop your resume here, or click to browse
                    </p>
                    <p className="text-[13px] text-ink-muted mt-1">
                      Up to 5 MB · You&apos;ll review &amp; verify every section before saving
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-1.5 mt-4">
                      {['PDF', 'DOCX', 'TXT', 'JSON'].map((fmt) => (
                        <span
                          key={fmt}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface border border-border-ui text-ink-subtle"
                        >
                          {fmt}
                        </span>
                      ))}
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelected(file);
                    }}
                    className="hidden"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="flex items-start gap-2.5 p-3.5 bg-canvas rounded-card border border-border-ui">
                      <FileText className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <div className="text-[12px]">
                        <div className="font-semibold text-ink">PDF &amp; DOCX</div>
                        <div className="text-ink-muted mt-0.5 leading-relaxed">
                          Layout-aware parsing for 1- &amp; 2-column resumes + links
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 p-3.5 bg-canvas rounded-card border border-border-ui">
                      <FileJson className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                      <div className="text-[12px]">
                        <div className="font-semibold text-ink">JSON &amp; JSON Resume</div>
                        <div className="text-ink-muted mt-0.5 leading-relaxed">
                          Lossless import from backups or jsonresume.org
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 p-3.5 bg-canvas rounded-card border border-border-ui">
                      <Sparkles className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <div className="text-[12px]">
                        <div className="font-semibold text-ink">AI-Powered Extraction</div>
                        <div className="text-ink-muted mt-0.5 leading-relaxed">
                          Automatically cleans columns, roles, dates &amp; bullets
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <label
                    htmlFor="paste-resume-textarea"
                    className="block text-[13px] font-semibold text-ink"
                  >
                    Paste your resume text
                  </label>
                  <textarea
                    id="paste-resume-textarea"
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    rows={11}
                    placeholder="Paste the full text of your resume (Name, Contact, Summary, Experience, Education, Skills, Projects...)"
                    className="w-full rounded-control border border-border-ui-strong bg-surface p-3.5 text-[16px] sm:text-[13px] font-mono text-ink placeholder-[#8A95AA] focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 leading-relaxed"
                  />
                  <p className="text-[12px] text-ink-muted">
                    Works great for scanned PDFs, LinkedIn text exports, or Google Docs copy-paste.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: HIGHLIGHTED MATCH SCORE + ENHANCE WITH AI + REVIEW & MAP */}
          {step === 'review' && parsed && (
            <div className="space-y-5">
              {/* 1. Prominent Match Score Card */}
              <div
                className={`rounded-card bg-surface border-2 ${scoreTone.cardBorder} p-4 sm:p-5 shadow-xs space-y-4`}
              >
                <div className="flex items-center gap-4">
                  <MatchScoreRing score={score} />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[16px] sm:text-[17px] font-bold text-ink">
                        Match score
                      </h3>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${scoreTone.badgeClass}`}
                      >
                        {scoreTone.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] sm:text-[13px] text-ink-muted">
                      <span className="font-semibold text-ink truncate max-w-full sm:max-w-[260px]">
                        {parsed.meta.fileName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        {parsed.meta.layoutType === 'two-column' ? (
                          <Columns2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlignJustify className="w-3.5 h-3.5" />
                        )}
                        {parsed.meta.layoutType === 'two-column'
                          ? 'Two-column'
                          : parsed.meta.layoutType === 'mixed'
                          ? 'Mixed layout'
                          : 'Single-column'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {parsed.meta.pageCount} page{parsed.meta.pageCount !== 1 ? 's' : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeSectionCount} sections mapped</span>
                    </div>
                  </div>
                </div>

                {/* 2. AI Parse Status / Fallback Recovery Banner */}
                {parsed.meta.aiAvailable &&
                  (parsed.meta.aiEnhanced ? (
                    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] bg-success-soft border border-success/20">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-control bg-success text-white flex items-center justify-center flex-shrink-0">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <p className="text-[13px] font-bold text-success">
                              Parsed with AI
                            </p>
                            {parsed.meta.aiQuota && (
                              <span className="text-[11px] font-semibold text-success/80">
                                ·{' '}
                                {parsed.meta.aiQuota.limit === -1
                                  ? 'Unlimited AI imports'
                                  : `${parsed.meta.aiQuota.remaining} of ${parsed.meta.aiQuota.limit} AI imports left this month`}
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-success/90">
                            Sections, roles, dates, and bullet points were structured with AI.
                          </p>
                        </div>
                      </div>
                      <Check className="w-5 h-5 text-success stroke-[2.5] flex-shrink-0" />
                    </div>
                  ) : aiQuotaExhausted ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-[12px] bg-warning-soft border border-warning/30">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-control bg-warning/15 text-warning flex items-center justify-center flex-shrink-0 mt-0.5">
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-ink">
                            Standard parser used · Monthly AI import limit reached
                            {parsed.meta.aiQuota && parsed.meta.aiQuota.limit !== -1
                              ? ` (${parsed.meta.aiQuota.used}/${parsed.meta.aiQuota.limit})`
                              : ''}
                          </p>
                          <p className="text-[12px] text-ink-subtle mt-0.5 leading-snug">
                            You&apos;ve reached your monthly AI import quota. Review and adjust any
                            sections below, or upgrade your plan for higher monthly AI limits.
                          </p>
                        </div>
                      </div>
                      {billingEnabled && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            handleClose();
                            navigate('/pricing');
                          }}
                          rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                          className="w-full sm:w-auto flex-shrink-0 whitespace-nowrap"
                        >
                          Upgrade Plan
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-[12px] bg-accent-soft border border-accent-border/50 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-control bg-accent text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-ink">
                            {parsed.meta.aiFallbackReason === 'ai_error'
                              ? 'AI parsing was temporarily unavailable'
                              : 'Refine parsed sections with AI'}
                          </p>
                          <p className="text-[12px] sm:text-[13px] text-ink-subtle mt-0.5 leading-snug">
                            {parsed.meta.aiFallbackReason === 'ai_error'
                              ? 'Showing standard parser results. Retry with AI or review the sections below.'
                              : 'Re-reads tricky columns, dates, and unmapped bullets for a cleaner import.'}
                          </p>
                          {parsed.meta.aiQuota && (
                            <p className="text-[11px] font-semibold text-accent mt-1">
                              {parsed.meta.aiQuota.limit === -1
                                ? 'Unlimited AI imports available'
                                : `${parsed.meta.aiQuota.remaining} of ${parsed.meta.aiQuota.limit} AI imports left this month`}
                            </p>
                          )}
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="primary"
                        onClick={handleEnhanceWithAi}
                        loading={isEnhancingAi}
                        disabled={isBusy}
                        className="w-full sm:w-auto flex-shrink-0 px-4 whitespace-nowrap"
                      >
                        <Sparkles className="w-4 h-4 mr-1.5" />
                        <span>
                          {parsed.meta.aiFallbackReason === 'ai_error'
                            ? 'Retry with AI'
                            : 'Enhance with AI'}
                        </span>
                      </Button>
                    </div>
                  ))}
              </div>

              {/* Warnings */}
              {visibleWarnings.length > 0 && (
                <div className="p-4 rounded-card bg-warning-soft border border-warning/30 space-y-1.5">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-ink">
                    <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0" />
                    <span>Quick checks ({visibleWarnings.length})</span>
                  </div>
                  <ul className="text-[13px] text-warning list-disc list-inside space-y-0.5">
                    {visibleWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Resume Title & Starting Template */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Resume title"
                  value={resumeTitle}
                  onChange={(e) => setResumeTitle(e.target.value)}
                  placeholder="e.g., Senior Backend Engineer"
                />
                <NativeSelect
                  id="import-template-select"
                  label="Starting template"
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  className="min-h-[44px] border-border-ui-strong"
                >
                  {templates.map((t) => {
                    const locked = isTemplateLocked(t.requiredTier);
                    return (
                      <option key={t.slug} value={t.slug} disabled={locked}>
                        {locked ? `${t.name} (Pro)` : t.name}
                      </option>
                    );
                  })}
                </NativeSelect>
              </div>

              {/* Personal Details Card (with Collapsible Online Profiles) */}
              <div className="border border-border-ui rounded-card p-4 sm:p-5 bg-surface space-y-4">
                <h3 className="text-[15px] font-bold text-ink">Personal details</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Full name"
                    value={personalInfo.fullName}
                    onChange={(e) =>
                      setPersonalInfo({ ...personalInfo, fullName: e.target.value })
                    }
                    placeholder="Maya Nair"
                  />
                  <Input
                    label="Role / headline"
                    value={personalInfo.title}
                    onChange={(e) =>
                      setPersonalInfo({ ...personalInfo, title: e.target.value })
                    }
                    placeholder="Backend Engineer"
                  />
                  <Input
                    label="Email"
                    type="email"
                    value={personalInfo.email}
                    onChange={(e) =>
                      setPersonalInfo({ ...personalInfo, email: e.target.value })
                    }
                    placeholder="maya@example.com"
                  />
                  <Input
                    label="Phone"
                    type="tel"
                    value={personalInfo.phone}
                    onChange={(e) =>
                      setPersonalInfo({ ...personalInfo, phone: e.target.value })
                    }
                    placeholder="+1 (555) 123-4567"
                  />
                </div>

                <Input
                  label="Location"
                  value={personalInfo.location}
                  onChange={(e) =>
                    setPersonalInfo({ ...personalInfo, location: e.target.value })
                  }
                  placeholder="Kochi, India"
                />

                {/* Collapsible Online Profiles */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowOnlineLinks((v) => !v)}
                    aria-expanded={showOnlineLinks}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline min-h-[36px]"
                  >
                    <span>
                      Online profiles · {onlineLinksCount}{' '}
                      {onlineLinksCount === 1 ? 'link' : 'links'}
                    </span>
                    {showOnlineLinks ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {showOnlineLinks && (
                    <div className="mt-3 p-3.5 rounded-card bg-canvas border border-border-ui space-y-3">
                      <Input
                        label="LinkedIn URL"
                        type="url"
                        value={personalInfo.linkedin || ''}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, linkedin: e.target.value })
                        }
                        placeholder="https://linkedin.com/in/..."
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                          label="GitHub URL"
                          type="url"
                          value={personalInfo.github || ''}
                          onChange={(e) =>
                            setPersonalInfo({ ...personalInfo, github: e.target.value })
                          }
                          placeholder="https://github.com/..."
                        />
                        <Input
                          label="Portfolio / Website"
                          type="url"
                          value={personalInfo.portfolio || personalInfo.website || ''}
                          onChange={(e) =>
                            setPersonalInfo({
                              ...personalInfo,
                              portfolio: e.target.value,
                              website: e.target.value,
                            })
                          }
                          placeholder="https://yourportfolio.dev"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Detected Sections Mapping List */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[15px] font-bold text-ink">
                    Detected sections ({parsed.meta.sectionReports.length})
                  </h3>
                  <span className="text-[12px] text-ink-muted">
                    Reassign or exclude any section before saving
                  </span>
                </div>

                {parsed.meta.sectionReports.length === 0 ? (
                  <div className="p-5 text-center text-[13px] text-ink-muted bg-canvas rounded-card border border-border-ui">
                    No structured sections were detected. You can still import your contact details
                    and build sections in the editor.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {parsed.meta.sectionReports.map((report) => {
                      const mapped = sectionMappings[report.sectionId] ?? report.mappedType;
                      const isExpanded = Boolean(expandedSections[report.sectionId]);
                      const isExcluded = mapped === 'exclude';

                      return (
                        <div
                          key={report.sectionId}
                          className={`rounded-[12px] border transition-colors ${
                            isExcluded
                              ? 'border-border-ui bg-canvas opacity-65'
                              : 'border-border-ui bg-surface'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5">
                            <div className="flex items-start gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSections((prev) => ({
                                    ...prev,
                                    [report.sectionId]: !prev[report.sectionId],
                                  }))
                                }
                                aria-label="Toggle section preview"
                                className="w-10 h-10 -ml-1.5 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors flex-shrink-0"
                              >
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </button>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[14px] font-bold text-ink truncate">
                                    {mapped !== 'exclude' && mapped !== 'custom'
                                      ? DEFAULT_TITLES[mapped]
                                      : report.detectedHeading}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${confidenceBadgeClass(
                                      report.confidence
                                    )}`}
                                  >
                                    {report.confidence}
                                  </span>
                                </div>
                                <p className="text-[12px] text-ink-muted mt-0.5">
                                  {report.itemCount} item{report.itemCount !== 1 ? 's' : ''} ·{' '}
                                  {MATCH_REASON_LABELS[report.matchReason]}
                                  {mapped !== 'exclude' &&
                                    mapped !== 'custom' &&
                                    report.detectedHeading.toLowerCase() !==
                                      DEFAULT_TITLES[mapped].toLowerCase() && (
                                      <> · from &ldquo;{report.detectedHeading}&rdquo;</>
                                    )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 flex-shrink-0 sm:pl-0">
                              <label
                                htmlFor={`map-${report.sectionId}`}
                                className="text-[12px] font-medium text-ink-muted whitespace-nowrap"
                              >
                                Map to
                              </label>
                              <NativeSelect
                                id={`map-${report.sectionId}`}
                                selectSize="sm"
                                containerClassName="flex-1 sm:flex-none"
                                value={mapped}
                                onChange={(e) =>
                                  setSectionMappings((prev) => ({
                                    ...prev,
                                    [report.sectionId]: e.target.value as MappingTarget,
                                  }))
                                }
                                className="min-h-[40px] border-border-ui-strong font-semibold"
                              >
                                {SECTION_TYPE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </NativeSelect>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-4 pb-4 pt-3 border-t border-border-ui space-y-2.5">
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRawViewSections((prev) => ({
                                      ...prev,
                                      [report.sectionId]: !prev[report.sectionId],
                                    }))
                                  }
                                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-accent hover:underline"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>
                                    {rawViewSections[report.sectionId]
                                      ? 'Show parsed preview'
                                      : 'View raw extracted text'}
                                  </span>
                                </button>
                              </div>
                              {renderSectionPreview(report)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Unmapped Lines Card */}
              {parsed.meta.unmappedLines.length > 0 && (
                <div className="p-4 rounded-card bg-canvas border border-border-ui space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-ink">
                      Unmapped lines ({parsed.meta.unmappedLines.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setIncludeUnmappedAsCustom((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-control text-[12px] font-semibold border transition-colors ${
                        includeUnmappedAsCustom
                          ? 'bg-accent-soft text-accent border-accent-border'
                          : 'bg-surface text-ink border-border-ui-strong hover:bg-canvas'
                      }`}
                    >
                      {includeUnmappedAsCustom ? (
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {includeUnmappedAsCustom
                          ? 'Included as custom section'
                          : 'Add as custom section'}
                      </span>
                    </button>
                  </div>
                  <pre className="text-[12px] text-ink-muted whitespace-pre-wrap max-h-24 overflow-y-auto font-mono">
                    {parsed.meta.unmappedLines.join('\n')}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:py-4 bg-surface border-t border-border-ui flex items-center justify-between gap-2 sm:gap-3 flex-shrink-0">
          {step === 'upload' ? (
            <>
              <Button
                type="button"
                variant="secondary"
                className="px-4 whitespace-nowrap"
                onClick={handleClose}
                disabled={isBusy}
              >
                Cancel
              </Button>

              {inputTab === 'paste' ? (
                <Button
                  type="button"
                  variant="primary"
                  className="px-5 whitespace-nowrap"
                  onClick={handlePasteSubmit}
                  disabled={!pastedText.trim() || isBusy}
                >
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  <span>Analyze text</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="soft"
                  className="px-4 whitespace-nowrap"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isBusy}
                >
                  <Upload className="w-4 h-4 mr-1.5" />
                  <span>Choose file</span>
                </Button>
              )}
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="min-h-[42px] sm:min-h-[44px] sm:px-4 whitespace-nowrap"
                onClick={() => {
                  setStep('upload');
                  setError(null);
                }}
                disabled={isBusy}
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                <span className="sm:hidden">Back</span>
                <span className="hidden sm:inline">Upload another</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="hidden sm:inline-flex px-3.5"
                  onClick={handleClose}
                  disabled={isBusy}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="min-h-[42px] sm:min-h-[44px] sm:px-5 whitespace-nowrap"
                  onClick={handleConfirmImport}
                  loading={savePhase !== 'idle'}
                  disabled={isBusy}
                >
                  <span className="min-[380px]:hidden">Import resume</span>
                  <span className="hidden min-[380px]:inline">Import &amp; open editor</span>
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
