/**
 * ImportResumeModal Component
 * 2-step deterministic Resume Import Wizard:
 *   Step 1: Upload File (PDF, DOCX, TXT, JSON up to 5 MB) or Paste Resume Text
 *   Step 2: Review & Remap parsed Personal Info + Sections with confidence badges before saving
 */

import React, { useState, useRef, useMemo } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Input } from './Input';
import {
    Upload,
    FileText,
    FileJson,
    FileType,
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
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
} from 'lucide-react';
import { resumeService } from '../../services/resume.service';
import { useTemplates } from '../../hooks/useTemplates';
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
    { value: 'exclude', label: 'Exclude from Import' },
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
    'exact-heading': 'Exact heading match',
    'fuzzy-heading': 'Smart heading match',
    'content-inferred': 'Inferred from content',
    positional: 'Detected from position',
    'custom-fallback': 'Preserved as custom',
    'json-direct': 'Direct JSON import',
};

const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.json'];

function extractApiError(err: unknown): { message: string; code?: string } {
    const anyErr = err as {
        response?: { data?: { error?: { message?: string; code?: string }; message?: string } };
        message?: string;
    };
    const apiErr = anyErr?.response?.data?.error;
    if (apiErr?.message) {
        return { message: apiErr.message, code: apiErr.code };
    }
    if (anyErr?.response?.data?.message) {
        return { message: anyErr.response.data.message };
    }
    return { message: err instanceof Error ? err.message : 'Something went wrong while processing your resume.' };
}

function makeTempId(prefix: string): string {
    return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export const ImportResumeModal: React.FC<ImportResumeModalProps> = ({
    isOpen,
    onClose,
    onImportSuccess,
}) => {
    const { templates } = useTemplates();
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Step & Input state
    const [step, setStep] = useState<WizardStep>('upload');
    const [inputTab, setInputTab] = useState<InputTab>('file');
    const [isDragging, setIsDragging] = useState(false);
    const [pastedText, setPastedText] = useState('');

    // Loading & Error state
    const [isParsing, setIsParsing] = useState(false);
    const [isEnhancingAi, setIsEnhancingAi] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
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
    const [sectionMappings, setSectionMappings] = useState<Record<string, MappingTarget>>({});
    const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
    const [rawViewSections, setRawViewSections] = useState<Record<string, boolean>>({});
    const [includeUnmappedAsCustom, setIncludeUnmappedAsCustom] = useState(false);

    const resetState = () => {
        setStep('upload');
        setInputTab('file');
        setIsDragging(false);
        setPastedText('');
        setIsParsing(false);
        setIsEnhancingAi(false);
        setIsSaving(false);
        setError(null);
        setIsScannedPdfError(false);
        setLastUploadedFile(null);
        setLastPastedText(null);
        setParsed(null);
        setResumeTitle('');
        setTemplateId('professional');
        setPersonalInfo({ fullName: '', title: '', email: '', phone: '', location: '' });
        setSectionMappings({});
        setExpandedSections({});
        setRawViewSections({});
        setIncludeUnmappedAsCustom(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleClose = () => {
        if (isParsing || isEnhancingAi || isSaving) return;
        resetState();
        onClose();
    };

    const initializeReviewState = (result: ParseResumeResponse) => {
        setParsed(result);
        setResumeTitle(result.suggestedTitle || 'Imported Resume');
        setTemplateId(result.suggestedTemplateId || 'professional');
        setPersonalInfo({
            fullName: result.content.personalInfo?.fullName || '',
            title: result.content.personalInfo?.title || '',
            email: result.content.personalInfo?.email || '',
            phone: result.content.personalInfo?.phone || '',
            location: result.content.personalInfo?.location || '',
            linkedin: result.content.personalInfo?.linkedin || '',
            github: result.content.personalInfo?.github || '',
            portfolio: result.content.personalInfo?.portfolio || '',
            website: result.content.personalInfo?.website || '',
        });

        const initialMappings: Record<string, MappingTarget> = {};
        const initialExpanded: Record<string, boolean> = {};
        for (const report of result.meta.sectionReports) {
            initialMappings[report.sectionId] = report.mappedType;
            // Auto-expand lower-confidence sections so the user notices them immediately
            if (report.confidence !== 'high') {
                initialExpanded[report.sectionId] = true;
            }
        }
        setSectionMappings(initialMappings);
        setExpandedSections(initialExpanded);
        setRawViewSections({});
        setIncludeUnmappedAsCustom(false);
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

        // Track which canonical types were kept as-is vs reassigned/excluded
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
                // Keep structured items parsed by backend
                if (report.mappedType === 'custom') {
                    const cs = (src.customSections || []).find(
                        (c) => c.id === report.sectionId || c.title === report.detectedHeading
                    );
                    if (cs) {
                        customSections.push({ ...cs, order: DEFAULT_SECTION_ORDER_PRIORITY.custom + orderIdx });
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
                // User manually reassigned this section to a different canonical type -> preserve all rawText cleanly!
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

        // Always enforce our app's canonical default section order (user can reorder later in Editor)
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

        try {
            setIsSaving(true);
            const finalContent = buildFinalContent();
            const created = await resumeService.importResume({
                title: resumeTitle.trim() || 'Imported Resume',
                templateId: templateId || 'professional',
                content: finalContent,
            });
            resetState();
            onImportSuccess(created);
        } catch (err) {
            const { message } = extractApiError(err);
            setError(message);
        } finally {
            setIsSaving(false);
        }
    };

    const activeSectionCount = useMemo(() => {
        if (!parsed) return 0;
        return parsed.meta.sectionReports.filter(
            (r) => (sectionMappings[r.sectionId] ?? r.mappedType) !== 'exclude'
        ).length;
    }, [parsed, sectionMappings]);

    const renderSectionPreview = (report: SectionParseReport) => {
        if (!parsed) return null;
        if (rawViewSections[report.sectionId]) {
            return (
                <pre className="text-xs text-gray-700 bg-gray-50 p-3 rounded border border-gray-200 whitespace-pre-wrap font-mono max-h-48 overflow-y-auto">
                    {report.rawText}
                </pre>
            );
        }

        const c = parsed.content;
        switch (report.mappedType) {
            case 'summary':
                return <p className="text-xs text-gray-700 leading-relaxed">{c.summary || report.rawText}</p>;
            case 'experience':
                return (
                    <div className="space-y-2">
                        {(c.experience || []).map((exp) => (
                            <div key={exp.id} className="text-xs border-l-2 border-blue-200 pl-2.5">
                                <div className="font-semibold text-gray-900">
                                    {exp.jobTitle || 'Role'}
                                    {exp.company ? ` · ${exp.company}` : ''}
                                </div>
                                <div className="text-gray-500">
                                    {[exp.startDate, exp.current ? 'Present' : exp.endDate]
                                        .filter(Boolean)
                                        .join(' – ')}
                                    {exp.location ? ` · ${exp.location}` : ''}
                                </div>
                                {exp.achievements && exp.achievements.length > 0 && (
                                    <div className="text-gray-600 mt-0.5">
                                        {exp.achievements.length} bullet{exp.achievements.length !== 1 ? 's' : ''} extracted
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                );
            case 'education':
                return (
                    <div className="space-y-2">
                        {(c.education || []).map((edu) => (
                            <div key={edu.id} className="text-xs border-l-2 border-indigo-200 pl-2.5">
                                <div className="font-semibold text-gray-900">{edu.degree}</div>
                                <div className="text-gray-600">
                                    {edu.institution}
                                    {edu.gpa ? ` · GPA ${edu.gpa}` : ''}
                                </div>
                                <div className="text-gray-500">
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
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-blue-50 text-blue-800 border border-blue-100"
                            >
                                {sk.name}
                            </span>
                        ))}
                        {(c.skills?.length || 0) > 30 && (
                            <span className="text-xs text-gray-500 self-center">
                                +{(c.skills?.length || 0) - 30} more
                            </span>
                        )}
                    </div>
                );
            case 'projects':
                return (
                    <div className="space-y-2">
                        {(c.projects || []).map((p) => (
                            <div key={p.id} className="text-xs border-l-2 border-emerald-200 pl-2.5">
                                <div className="font-semibold text-gray-900">{p.name}</div>
                                {p.techStack && p.techStack.length > 0 && (
                                    <div className="text-gray-500">Tech: {p.techStack.join(', ')}</div>
                                )}
                                {p.description && <div className="text-gray-600 line-clamp-2">{p.description}</div>}
                            </div>
                        ))}
                    </div>
                );
            case 'certifications':
                return (
                    <ul className="space-y-1 text-xs text-gray-700 list-disc list-inside">
                        {(c.certifications || []).map((cert) => (
                            <li key={cert.id}>
                                <span className="font-medium">{cert.name}</span>
                                {cert.issuer ? ` — ${cert.issuer}` : ''}
                                {cert.issueDate ? ` (${cert.issueDate})` : ''}
                            </li>
                        ))}
                    </ul>
                );
            case 'additional-info':
                return (
                    <div className="space-y-1.5 text-xs text-gray-700">
                        {(c.additionalInfo || []).map((item) => (
                            <div key={item.id}>
                                <span className="font-semibold">{item.title}:</span>{' '}
                                {item.content.join(', ')}
                            </div>
                        ))}
                    </div>
                );
            default:
                return (
                    <p className="text-xs text-gray-700 whitespace-pre-wrap line-clamp-4">
                        {report.rawText}
                    </p>
                );
        }
    };

    const confidenceBadge = (level: 'high' | 'medium' | 'low') => {
        if (level === 'high') {
            return 'bg-green-50 text-green-700 border-green-200';
        }
        if (level === 'medium') {
            return 'bg-amber-50 text-amber-700 border-amber-200';
        }
        return 'bg-red-50 text-red-700 border-red-200';
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={step === 'upload' ? 'Import Existing Resume' : 'Review & Confirm Parsed Resume'}
            size="lg"
        >
            <div className="space-y-5">
                {/* Step Indicator */}
                <div className="flex items-center gap-3 text-xs font-medium">
                    <div
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                            step === 'upload'
                                ? 'bg-blue-600 text-white'
                                : 'bg-green-100 text-green-800'
                        }`}
                    >
                        {step === 'review' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span>1</span>}
                        <span>Upload or Paste</span>
                    </div>
                    <div className="h-px flex-1 bg-gray-200" />
                    <div
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                            step === 'review'
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-100 text-gray-500'
                        }`}
                    >
                        <span>2</span>
                        <span>Review & Map Sections</span>
                    </div>
                </div>

                {/* Error Alert */}
                {error && (
                    <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 text-sm text-red-800">
                            <p>{error}</p>
                            {isScannedPdfError && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setInputTab('paste');
                                        setError(null);
                                        setIsScannedPdfError(false);
                                    }}
                                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-900 underline hover:text-red-700"
                                >
                                    <ClipboardPaste className="w-3.5 h-3.5" />
                                    Switch to Paste Text tab
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* STEP 1: UPLOAD OR PASTE */}
                {step === 'upload' && (
                    <div className="space-y-5">
                        {/* Input mode tabs */}
                        <div className="flex gap-2 border-b border-gray-200">
                            <button
                                type="button"
                                onClick={() => {
                                    setInputTab('file');
                                    setError(null);
                                }}
                                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                                    inputTab === 'file'
                                        ? 'border-blue-600 text-blue-600'
                                        : 'border-transparent text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <Upload className="w-4 h-4 inline mr-2" />
                                Upload File
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setInputTab('paste');
                                    setError(null);
                                }}
                                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                                    inputTab === 'paste'
                                        ? 'border-blue-600 text-blue-600'
                                        : 'border-transparent text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <ClipboardPaste className="w-4 h-4 inline mr-2" />
                                Paste Resume Text
                            </button>
                        </div>

                        {isParsing ? (
                            <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-blue-50/50 rounded-xl border border-blue-100">
                                <div className="animate-spin rounded-full h-11 w-11 border-b-2 border-blue-600 mb-4" />
                                <p className="text-sm font-semibold text-gray-900">
                                    Analyzing document layout & mapping sections…
                                </p>
                                <p className="text-xs text-gray-600 mt-1 max-w-md">
                                    Extracting columns, headings, dates, contact links, and structured entries.
                                </p>
                            </div>
                        ) : inputTab === 'file' ? (
                            <>
                                <div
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
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer ${
                                        isDragging
                                            ? 'border-blue-500 bg-blue-50'
                                            : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50/70'
                                    }`}
                                >
                                    <Upload className="w-12 h-12 text-blue-500 mx-auto mb-3" />
                                    <p className="text-sm font-semibold text-gray-900">
                                        Drop your resume here, or click to browse
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Supports PDF, DOCX, TXT, and JSON files up to 5 MB
                                    </p>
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
                                    <div className="flex items-start gap-2.5 p-3 bg-gray-50 rounded-lg border border-gray-100">
                                        <FileText className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                                        <div className="text-xs">
                                            <div className="font-semibold text-gray-900">PDF & DOCX</div>
                                            <div className="text-gray-600">
                                                Layout-aware parsing for 1- & 2-column resumes + embedded links
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-2.5 p-3 bg-gray-50 rounded-lg border border-gray-100">
                                        <FileJson className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                        <div className="text-xs">
                                            <div className="font-semibold text-gray-900">JSON & JSON Resume</div>
                                            <div className="text-gray-600">
                                                Lossless import from ResumeBuilder exports or jsonresume.org
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-2.5 p-3 bg-gray-50 rounded-lg border border-gray-100">
                                        <FileType className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                                        <div className="text-xs">
                                            <div className="font-semibold text-gray-900">Review Before Save</div>
                                            <div className="text-gray-600">
                                                Verify & reassign any section before creating your resume
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="space-y-3">
                                <label className="block text-sm font-medium text-gray-700">
                                    Paste your resume text below
                                </label>
                                <textarea
                                    value={pastedText}
                                    onChange={(e) => setPastedText(e.target.value)}
                                    rows={11}
                                    placeholder="Paste the full text of your resume (Name, Contact, Summary, Experience, Education, Skills, Projects...)"
                                    className="w-full rounded-lg border border-gray-300 p-3 text-sm font-mono text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                                <div className="flex justify-end gap-2">
                                    <Button variant="secondary" onClick={handleClose}>
                                        Cancel
                                    </Button>
                                    <Button
                                        variant="primary"
                                        onClick={handlePasteSubmit}
                                        disabled={!pastedText.trim()}
                                    >
                                        <Sparkles className="w-4 h-4 mr-2" />
                                        Analyze Resume Text
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* STEP 2: REVIEW & REMAP */}
                {step === 'review' && parsed && (
                    <div className="space-y-5">
                        {/* Confidence & Layout Summary Banner */}
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200">
                            <div className="flex items-center gap-3">
                                <div
                                    className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm border-2 ${
                                        parsed.meta.overallConfidence >= 80
                                            ? 'bg-green-50 text-green-700 border-green-300'
                                            : parsed.meta.overallConfidence >= 60
                                              ? 'bg-amber-50 text-amber-700 border-amber-300'
                                              : 'bg-red-50 text-red-700 border-red-300'
                                    }`}
                                >
                                    {parsed.meta.overallConfidence}%
                                </div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold text-gray-900">
                                            {parsed.meta.fileName}
                                        </span>
                                        {parsed.meta.aiEnhanced && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-800 border border-purple-200">
                                                <Sparkles className="w-3 h-3" />
                                                AI Enhanced
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 mt-0.5">
                                        <span className="inline-flex items-center gap-1">
                                            {parsed.meta.layoutType === 'two-column' ? (
                                                <Columns2 className="w-3.5 h-3.5" />
                                            ) : (
                                                <AlignJustify className="w-3.5 h-3.5" />
                                            )}
                                            {parsed.meta.layoutType === 'two-column'
                                                ? 'Two-column layout'
                                                : parsed.meta.layoutType === 'mixed'
                                                  ? 'Mixed layout'
                                                  : 'Single-column layout'}
                                        </span>
                                        <span>·</span>
                                        <span>
                                            {parsed.meta.pageCount} page{parsed.meta.pageCount !== 1 ? 's' : ''}
                                        </span>
                                        <span>·</span>
                                        <span>{activeSectionCount} sections mapped</span>
                                    </div>
                                </div>
                            </div>

                            {/* Optional On-Demand AI Enhance Button & Quota Badge */}
                            {parsed.meta.aiAvailable && (
                                <div className="flex flex-col items-end gap-1">
                                    {!parsed.meta.aiEnhanced && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={handleEnhanceWithAi}
                                            loading={isEnhancingAi}
                                            disabled={
                                                isEnhancingAi ||
                                                isSaving ||
                                                (parsed.meta.aiQuota !== undefined &&
                                                    parsed.meta.aiQuota.limit !== -1 &&
                                                    parsed.meta.aiQuota.remaining <= 0)
                                            }
                                            className="text-xs border-purple-200 text-purple-700 bg-purple-50 hover:bg-purple-100"
                                        >
                                            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                                            Enhance with AI
                                        </Button>
                                    )}
                                    {parsed.meta.aiQuota && (
                                        <span className="text-[11px] text-gray-500">
                                            {parsed.meta.aiQuota.limit === -1
                                                ? 'Unlimited AI parses'
                                                : parsed.meta.aiQuota.remaining > 0
                                                  ? `${parsed.meta.aiQuota.remaining} of ${parsed.meta.aiQuota.limit} free AI parses left`
                                                  : `Free AI parse limit reached (${parsed.meta.aiQuota.used}/${parsed.meta.aiQuota.limit})`}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Warnings */}
                        {parsed.meta.warnings.length > 0 && (
                            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-1">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                                    Quick Checks ({parsed.meta.warnings.length})
                                </div>
                                <ul className="text-xs text-amber-800 list-disc list-inside space-y-0.5">
                                    {parsed.meta.warnings.map((w, idx) => (
                                        <li key={idx}>{w}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Resume Title & Template */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                    Resume Title
                                </label>
                                <Input
                                    value={resumeTitle}
                                    onChange={(e) => setResumeTitle(e.target.value)}
                                    placeholder="e.g. Senior Software Engineer Resume"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                    Starting Template
                                </label>
                                <select
                                    value={templateId}
                                    onChange={(e) => setTemplateId(e.target.value)}
                                    className="w-full h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                >
                                    {templates.map((t) => (
                                        <option key={t.slug} value={t.slug}>
                                            {t.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Personal Info Quick-Edit */}
                        <div className="border border-gray-200 rounded-xl p-4 space-y-3">
                            <h3 className="text-sm font-semibold text-gray-900">
                                Personal Information
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs text-gray-600 mb-1">Full Name</label>
                                    <Input
                                        value={personalInfo.fullName}
                                        onChange={(e) =>
                                            setPersonalInfo({ ...personalInfo, fullName: e.target.value })
                                        }
                                        placeholder="Jane Doe"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-600 mb-1">Role / Headline</label>
                                    <Input
                                        value={personalInfo.title}
                                        onChange={(e) =>
                                            setPersonalInfo({ ...personalInfo, title: e.target.value })
                                        }
                                        placeholder="Senior Software Engineer"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-600 mb-1">Email</label>
                                    <Input
                                        value={personalInfo.email}
                                        onChange={(e) =>
                                            setPersonalInfo({ ...personalInfo, email: e.target.value })
                                        }
                                        placeholder="jane@example.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-600 mb-1">Phone</label>
                                    <Input
                                        value={personalInfo.phone}
                                        onChange={(e) =>
                                            setPersonalInfo({ ...personalInfo, phone: e.target.value })
                                        }
                                        placeholder="+1 (555) 123-4567"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-600 mb-1">Location</label>
                                    <Input
                                        value={personalInfo.location}
                                        onChange={(e) =>
                                            setPersonalInfo({ ...personalInfo, location: e.target.value })
                                        }
                                        placeholder="San Francisco, CA"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-600 mb-1">LinkedIn URL</label>
                                    <Input
                                        value={personalInfo.linkedin || ''}
                                        onChange={(e) =>
                                            setPersonalInfo({ ...personalInfo, linkedin: e.target.value })
                                        }
                                        placeholder="https://linkedin.com/in/..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-600 mb-1">GitHub URL</label>
                                    <Input
                                        value={personalInfo.github || ''}
                                        onChange={(e) =>
                                            setPersonalInfo({ ...personalInfo, github: e.target.value })
                                        }
                                        placeholder="https://github.com/..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-600 mb-1">Portfolio / Website</label>
                                    <Input
                                        value={personalInfo.portfolio || ''}
                                        onChange={(e) =>
                                            setPersonalInfo({ ...personalInfo, portfolio: e.target.value })
                                        }
                                        placeholder="https://janedoe.dev"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section Mapping List */}
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-semibold text-gray-900">
                                    Detected Sections ({parsed.meta.sectionReports.length})
                                </h3>
                                <span className="text-xs text-gray-500">
                                    You can reassign any section before importing
                                </span>
                            </div>

                            {parsed.meta.sectionReports.length === 0 ? (
                                <div className="p-4 text-center text-sm text-gray-600 bg-gray-50 rounded-lg border border-gray-200">
                                    No structured sections were detected. You can still import your contact details and add sections in the Editor.
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {parsed.meta.sectionReports.map((report) => {
                                        const mapped = sectionMappings[report.sectionId] ?? report.mappedType;
                                        const isExpanded = Boolean(expandedSections[report.sectionId]);
                                        const isExcluded = mapped === 'exclude';

                                        return (
                                            <div
                                                key={report.sectionId}
                                                className={`border rounded-lg transition-colors ${
                                                    isExcluded
                                                        ? 'border-gray-200 bg-gray-50 opacity-60'
                                                        : 'border-gray-200 bg-white'
                                                }`}
                                            >
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setExpandedSections((prev) => ({
                                                                    ...prev,
                                                                    [report.sectionId]: !prev[report.sectionId],
                                                                }))
                                                            }
                                                            className="text-gray-500 hover:text-gray-800 p-0.5"
                                                            aria-label="Toggle section preview"
                                                        >
                                                            {isExpanded ? (
                                                                <ChevronUp className="w-4 h-4" />
                                                            ) : (
                                                                <ChevronDown className="w-4 h-4" />
                                                            )}
                                                        </button>
                                                        <div className="min-w-0">
                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                <span className="text-sm font-semibold text-gray-900 truncate">
                                                                    {mapped !== 'exclude' && mapped !== 'custom'
                                                                        ? DEFAULT_TITLES[mapped]
                                                                        : report.detectedHeading}
                                                                </span>
                                                                {mapped !== 'exclude' &&
                                                                    mapped !== 'custom' &&
                                                                    report.detectedHeading.toLowerCase() !==
                                                                        DEFAULT_TITLES[mapped].toLowerCase() && (
                                                                        <span className="text-[11px] text-gray-500">
                                                                            (from &ldquo;{report.detectedHeading}&rdquo;)
                                                                        </span>
                                                                    )}
                                                                <span
                                                                    className={`px-1.5 py-0.5 rounded text-[11px] font-medium border ${confidenceBadge(
                                                                        report.confidence
                                                                    )}`}
                                                                >
                                                                    {report.confidence}
                                                                </span>
                                                                <span className="text-[11px] text-gray-500">
                                                                    {report.itemCount} item{report.itemCount !== 1 ? 's' : ''} ·{' '}
                                                                    {MATCH_REASON_LABELS[report.matchReason]}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 flex-shrink-0 pl-6 sm:pl-0">
                                                        <span className="text-xs text-gray-400">Map to:</span>
                                                        <select
                                                            value={mapped}
                                                            onChange={(e) =>
                                                                setSectionMappings((prev) => ({
                                                                    ...prev,
                                                                    [report.sectionId]: e.target.value as MappingTarget,
                                                                }))
                                                            }
                                                            className="h-8 rounded-md border border-gray-300 bg-white px-2 text-xs font-medium text-gray-800 focus:border-blue-500 focus:outline-none"
                                                        >
                                                            {SECTION_TYPE_OPTIONS.map((opt) => (
                                                                <option key={opt.value} value={opt.value}>
                                                                    {opt.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>

                                                {isExpanded && (
                                                    <div className="px-4 pb-3 pt-2 border-t border-gray-100 space-y-2">
                                                        <div className="flex justify-end">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setRawViewSections((prev) => ({
                                                                        ...prev,
                                                                        [report.sectionId]: !prev[report.sectionId],
                                                                    }))
                                                                }
                                                                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800"
                                                            >
                                                                <Eye className="w-3.5 h-3.5" />
                                                                {rawViewSections[report.sectionId]
                                                                    ? 'Show parsed preview'
                                                                    : 'View raw extracted text'}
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

                        {/* Unmapped Lines Drawer */}
                        {parsed.meta.unmappedLines.length > 0 && (
                            <div className="p-3.5 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-gray-800">
                                        Unmapped Lines ({parsed.meta.unmappedLines.length})
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setIncludeUnmappedAsCustom((v) => !v)}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                                            includeUnmappedAsCustom
                                                ? 'bg-blue-50 text-blue-700 border-blue-300'
                                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                                        }`}
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        {includeUnmappedAsCustom
                                            ? 'Included as Custom Section'
                                            : 'Add as Custom Section'}
                                    </button>
                                </div>
                                <pre className="text-xs text-gray-600 whitespace-pre-wrap max-h-24 overflow-y-auto font-mono">
                                    {parsed.meta.unmappedLines.join('\n')}
                                </pre>
                            </div>
                        )}

                        {/* Footer Actions */}
                        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-gray-200">
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    setStep('upload');
                                    setError(null);
                                }}
                                disabled={isSaving}
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" />
                                Upload Another
                            </Button>
                            <div className="flex items-center justify-end gap-2">
                                <Button variant="secondary" onClick={handleClose} disabled={isSaving}>
                                    Cancel
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={handleConfirmImport}
                                    loading={isSaving}
                                    disabled={isSaving}
                                >
                                    Import & Open Editor
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
};
