/**
 * Resume Editor Page
 * Clean 2-pane workspace: tabbed left editor (Content / Design / ATS) + auto-fit live preview
 */

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { useResumeContext } from '../contexts/ResumeContext';
import { PDFExportProvider, usePDFExportContext } from '../contexts/PDFExportContext';
import { EditorSidebar } from '../components/Editor/EditorSidebar';
import { ATSScorePanel } from '../components/Editor/ATSScorePanel';
import { PreviewContainer } from '../components/Preview/PreviewContainer';
import { LayoutControls } from '../components/Layout/LayoutControls';
import { DataManagement } from '../components/Layout/DataManagement';
import { Button } from '../components/UI/Button';
import { Modal } from '../components/UI/Modal';
import { SaveStatusIndicator } from '../components/UI/SaveStatusIndicator';
import { TemplateSelector } from '../components/UI/TemplateSelector';
import { BottomSheet } from '../components/UI/BottomSheet';

import { TemplateType } from '../types/resume.types';
import { createDefaultResume } from '../constants/defaultResume';
import { frontendResumeToBackendContent } from '../utils/resumeConverter';
import { usePDFExport, formatExportFileName } from '../hooks/usePDFExport';
import { useReactToPrint } from 'react-to-print';
import {
    ArrowLeft,
    Download,
    Share2,
    History,
    Eye,
    Save,
    ChevronDown,
    Edit2,
    Layout,
    Printer,
    Undo2,
    Redo2,
    MoreHorizontal,
    Database,
    FileText,
    Palette,
    ShieldCheck,
    PanelLeftClose,
} from 'lucide-react';
import { QuickStartTutorial } from '../components/Tutorial';
import { SEO } from '../components/common/SEO';

type WorkspaceTab = 'content' | 'design' | 'ats';

const EditorPageContent: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { currentResume, loadResume, updateResume, isLoading, isSaving, error } = useResumeBackend();
    const { resume, dispatch, atsValidation, canUndo, canRedo, undo, redo } = useResumeContext();

    // Workspace & Navigation States
    const [activeTab, setActiveTab] = useState<WorkspaceTab>('content');
    const [isLeftSidebarCollapsed, setIsLeftSidebarCollapsed] = useState(false);
    const [activeSheet, setActiveSheet] = useState<'content' | 'design' | 'ats' | null>(null);
    const [focusSectionRequest, setFocusSectionRequest] = useState<{ target: string; nonce: number } | null>(null);

    // Title editing state
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [editedTitle, setEditedTitle] = useState('');

    // Menus & Modals
    const [showTemplateModal, setShowTemplateModal] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [showMoreMenu, setShowMoreMenu] = useState(false);
    const [showDataModal, setShowDataModal] = useState(false);
    const exportMenuRef = useRef<HTMLDivElement>(null);
    const moreMenuRef = useRef<HTMLDivElement>(null);

    // Ref for debouncing title save
    const titleSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Track if this is a newly created resume
    const [isNewResume, setIsNewResume] = useState(false);

    const isMac = typeof navigator !== 'undefined' && /MAC/i.test(navigator.platform);
    const undoShortcut = isMac ? '⌘Z' : 'Ctrl+Z';
    const redoShortcut = isMac ? '⌘⇧Z' : 'Ctrl+Shift+Z';
    const saveShortcut = isMac ? '⌘S' : 'Ctrl+S';

    // Close dropdown menus when clicking outside or pressing Escape
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
                setShowExportMenu(false);
            }
            if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
                setShowMoreMenu(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowExportMenu(false);
                setShowMoreMenu(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);

    // Cleanup title save timer
    useEffect(() => {
        return () => {
            if (titleSaveTimerRef.current) {
                clearTimeout(titleSaveTimerRef.current);
            }
        };
    }, []);

    // PDF Export
    const { previewRef } = usePDFExportContext();
    const { handleExport, isExporting: isServerExporting } = usePDFExport(resume, previewRef);

    const pageStyle = `
        @page {
            size: A4 portrait;
            margin: 0;
        }
        @media print {
            html, body {
                margin: 0;
                padding: 0;
                background: white;
            }
            .print-wrapper {
                display: block !important;
                gap: 0 !important;
            }
            .resume-page {
                box-sizing: border-box !important;
                margin: 0 !important;
                box-shadow: none !important;
                overflow: hidden !important;
            }
            body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
                color-adjust: exact;
            }
            * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                color-adjust: exact !important;
            }
        }
    `;

    const [isPrintExporting, setIsPrintExporting] = useState(false);

    const handlePrint = useReactToPrint({
        contentRef: previewRef,
        documentTitle: formatExportFileName(resume.personalInfo.fullName),
        onBeforePrint: async () => {
            setIsPrintExporting(true);
        },
        onAfterPrint: () => {
            setIsPrintExporting(false);
        },
        onPrintError: (errorLocation, error) => {
            console.error('Print Export Error:', errorLocation, error);
            setIsPrintExporting(false);
            alert('Failed to open print dialog. Please try Download PDF instead.');
        },
        pageStyle,
    });

    const handleExportOption = async (mode: 'download' | 'print') => {
        setShowExportMenu(false);
        if (mode === 'download') {
            await handleExport(undefined, pageStyle);
        } else {
            if (!previewRef.current) {
                alert('Resume preview is not ready yet. Please try again.');
                return;
            }
            const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
            if (isMobile) {
                const previousTitle = document.title;
                const exportTitle = formatExportFileName(resume.personalInfo.fullName);
                document.title = exportTitle;

                const restoreTitle = () => {
                    document.title = previousTitle;
                    window.removeEventListener('afterprint', restoreTitle);
                };
                window.addEventListener('afterprint', restoreTitle);
                window.print();
                setTimeout(restoreTitle, 10000);
            } else {
                handlePrint();
            }
        }
    };

    const isExporting = isServerExporting || isPrintExporting;
    const loadedIdRef = useRef<string | null>(null);
    const syncedIdRef = useRef<string | null>(null);
    const [freshLoadedId, setFreshLoadedId] = useState<string | null>(null);
    const lastTemplateRef = useRef(resume.template);

    // Watch for template changes to trigger autosave
    useEffect(() => {
        if (syncedIdRef.current === id && lastTemplateRef.current !== resume.template) {
            lastTemplateRef.current = resume.template;
            if (currentResume && currentResume.id === id) {
                Promise.resolve(updateResume({ templateId: resume.template })).catch(() => {});
            }
        }
    }, [resume.template, currentResume, id, updateResume]);

    // Load resume on mount or when route id changes
    useEffect(() => {
        let active = true;
        if (id && loadedIdRef.current !== id) {
            loadedIdRef.current = id;
            syncedIdRef.current = null;
            setFreshLoadedId(null);
            loadResume(id)
                .then(() => {
                    if (active) setFreshLoadedId(id);
                })
                .catch(() => {
                    if (active) setFreshLoadedId(id);
                });
        }
        return () => {
            active = false;
        };
    }, [id, loadResume]);

    // Sync backend resume to local context only after this mount's fresh load completes
    useEffect(() => {
        if (
            currentResume &&
            currentResume.id === id &&
            freshLoadedId === id &&
            syncedIdRef.current !== id
        ) {
            syncedIdRef.current = id;

            const createdAt = new Date(currentResume.createdAt);
            const now = new Date();
            const diffInSeconds = (now.getTime() - createdAt.getTime()) / 1000;
            setIsNewResume(diffInSeconds < 30);

            if (currentResume.content) {
                const defaultResume = createDefaultResume();
                let updatedSections = [];
                if (currentResume.content.sectionOrder && currentResume.content.sectionOrder.length > 0) {
                    updatedSections = currentResume.content.sectionOrder.map(metadata => {
                        let content: any = {};
                        switch (metadata.type) {
                            case 'summary':
                                content = { summary: currentResume.content.summary || '' };
                                break;
                            case 'experience':
                                content = { experiences: currentResume.content.experience || [] };
                                break;
                            case 'education':
                                content = { education: currentResume.content.education || [] };
                                break;
                            case 'skills':
                                content = { skills: currentResume.content.skills || [] };
                                break;
                            case 'projects':
                                content = { projects: currentResume.content.projects || [] };
                                break;
                            case 'certifications':
                                content = { certifications: currentResume.content.certifications || [] };
                                break;
                            case 'additional-info':
                                content = { additionalInfo: currentResume.content.additionalInfo || [] };
                                break;
                            case 'custom': {
                                const customSectionData = currentResume.content.customSections?.find(
                                    cs => cs.id === metadata.id || cs.title === metadata.title
                                );
                                content = {
                                    custom: {
                                        id: metadata.id,
                                        title: customSectionData?.title || metadata.title,
                                        content: customSectionData?.content || ''
                                    }
                                };
                                break;
                            }
                        }

                        return {
                            id: metadata.id,
                            type: metadata.type as any,
                            title: metadata.title,
                            enabled: metadata.enabled,
                            order: metadata.order,
                            content: content
                        };
                    });
                    updatedSections.sort((a, b) => a.order - b.order);
                } else {
                    updatedSections = defaultResume.sections.map(section => {
                        if (section.type === 'summary') return { ...section, content: { summary: currentResume.content.summary || '' } };
                        if (section.type === 'experience') return { ...section, content: { experiences: currentResume.content.experience || [] } };
                        if (section.type === 'education') return { ...section, content: { education: currentResume.content.education || [] } };
                        if (section.type === 'skills') return { ...section, content: { skills: currentResume.content.skills || [] } };
                        if (section.type === 'projects') return { ...section, content: { projects: currentResume.content.projects || [] } };
                        if (section.type === 'certifications') return { ...section, content: { certifications: currentResume.content.certifications || [] } };
                        if (section.type === 'additional-info') return { ...section, content: { additionalInfo: currentResume.content.additionalInfo || [] } };
                        return section;
                    });
                    if (currentResume.content.customSections && currentResume.content.customSections.length > 0) {
                        currentResume.content.customSections.forEach((cs, idx) => {
                            updatedSections.push({
                                id: cs.id || `custom-${idx}`,
                                type: 'custom' as const,
                                title: cs.title || 'Custom Section',
                                enabled: true,
                                order: cs.order ?? updatedSections.length,
                                content: {
                                    custom: {
                                        id: cs.id || `custom-${idx}`,
                                        title: cs.title || 'Custom Section',
                                        content: cs.content || '',
                                    }
                                }
                            });
                        });
                    }
                }

                const resolvedTemplate = (currentResume.templateId || defaultResume.template) as TemplateType;
                lastTemplateRef.current = resolvedTemplate;

                dispatch({
                    type: 'SET_RESUME',
                    payload: {
                        ...defaultResume,
                        id: currentResume.id,
                        template: resolvedTemplate,
                        personalInfo: currentResume.content.personalInfo || defaultResume.personalInfo,
                        sections: updatedSections,
                        layout: currentResume.content.layout || defaultResume.layout,
                        createdAt: currentResume.createdAt,
                        updatedAt: currentResume.updatedAt,
                    }
                });
            }
        }
    }, [currentResume, id, freshLoadedId, dispatch]);

    useEffect(() => {
        if (currentResume && currentResume.id === id && !isEditingTitle) {
            setEditedTitle(currentResume.title);
        }
    }, [currentResume, id, isEditingTitle]);

    const handleSave = useCallback(async () => {
        if (!currentResume) return;

        try {
            await updateResume({
                title: editedTitle || currentResume.title,
                templateId: resume.template || 'modern',
                content: frontendResumeToBackendContent(resume),
            });
        } catch {
            // Error is already surfaced via ResumeBackendContext error state
        }
    }, [resume, currentResume, updateResume, editedTitle]);

    // Global Cmd/Ctrl+S shortcut to trigger save
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                handleSave();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleSave]);

    const handleJumpToSection = useCallback((sectionName: string) => {
        setActiveTab('content');
        setIsLeftSidebarCollapsed(false);
        if (activeSheet === 'ats') {
            setActiveSheet('content');
        }
        setFocusSectionRequest({ target: sectionName, nonce: Date.now() });
    }, [activeSheet]);

    const handleTitleClick = () => setIsEditingTitle(true);

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newTitle = e.target.value;
        setEditedTitle(newTitle);
        if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
        titleSaveTimerRef.current = setTimeout(() => {
            if (newTitle.trim() !== '' && currentResume && newTitle !== currentResume.title) {
                Promise.resolve(updateResume({ title: newTitle })).catch(() => {});
            }
        }, 1000);
    };

    const handleTitleBlur = () => {
        setIsEditingTitle(false);
        if (editedTitle.trim() === '') {
            setEditedTitle(currentResume?.title || 'Untitled Resume');
        } else if (currentResume && editedTitle !== currentResume.title) {
            if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
            Promise.resolve(updateResume({ title: editedTitle })).catch(() => {});
        }
    };

    const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            setIsEditingTitle(false);
            if (editedTitle.trim() === '') setEditedTitle(currentResume?.title || 'Untitled Resume');
            else if (currentResume && editedTitle !== currentResume.title) {
                if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
                Promise.resolve(updateResume({ title: editedTitle })).catch(() => {});
            }
        } else if (e.key === 'Escape') {
            setEditedTitle(currentResume?.title || 'Untitled Resume');
            setIsEditingTitle(false);
            if (titleSaveTimerRef.current) clearTimeout(titleSaveTimerRef.current);
        }
    };

    const handleBack = () => navigate('/dashboard');
    const handleShare = () => id && navigate(`/share/${id}`);
    const handleVersions = () => id && navigate(`/versions/${id}`);

    const atsScoreBadgeColor =
        atsValidation.score >= 85
            ? 'bg-emerald-100 text-emerald-700'
            : atsValidation.score >= 65
            ? 'bg-amber-100 text-amber-700'
            : 'bg-red-100 text-red-700';

    if (!currentResume || currentResume.id !== id) {
        if (error && !isLoading) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
                    <SEO title="Resume Editor" noindex />
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 max-w-md w-full text-center space-y-4">
                        <h2 className="text-lg font-semibold text-gray-900">Unable to load resume</h2>
                        <p className="text-sm text-red-600">{error}</p>
                        <div className="flex items-center justify-center gap-3">
                            <Button variant="secondary" size="sm" onClick={handleBack}>
                                Back to Dashboard
                            </Button>
                            {id && (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => {
                                        loadedIdRef.current = id;
                                        syncedIdRef.current = null;
                                        loadResume(id).catch(() => {});
                                    }}
                                >
                                    Retry
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <SEO title="Resume Editor" noindex />
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading resume...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen flex flex-col bg-slate-100 print:h-auto print:overflow-visible print:bg-white print:block">
            <SEO title={currentResume.title || 'Resume Editor'} noindex />
            <QuickStartTutorial resumeId={id} isNewResume={isNewResume} />

            {/* Clean Top Header */}
            <header className="bg-white border-b border-gray-200 px-2.5 sm:px-4 h-13 py-2 flex items-center justify-between gap-2 print:hidden sticky top-0 z-30">
                {/* Left: Back + Editable Title + Unified Save Status */}
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors flex-shrink-0"
                        title="Back to Dashboard"
                        aria-label="Back to Dashboard"
                    >
                        <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>

                    <div className="min-w-0 flex-1 flex items-center gap-2.5">
                        <div className="min-w-0 max-w-[200px] sm:max-w-[300px]">
                            {isEditingTitle ? (
                                <input
                                    type="text"
                                    value={editedTitle}
                                    onChange={handleTitleChange}
                                    onBlur={handleTitleBlur}
                                    onKeyDown={handleTitleKeyDown}
                                    autoFocus
                                    className="text-sm sm:text-base font-semibold text-gray-900 border-b-2 border-blue-600 focus:outline-none bg-transparent px-0.5 w-full"
                                />
                            ) : (
                                <button
                                    type="button"
                                    className="flex items-center gap-1.5 cursor-pointer group min-w-0 text-left"
                                    onClick={handleTitleClick}
                                    title="Click to rename resume"
                                >
                                    <h1 className="text-sm sm:text-base font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                                        {editedTitle || currentResume.title}
                                    </h1>
                                    <Edit2 className="w-3 h-3 text-gray-400 group-hover:text-blue-600 transition-colors flex-shrink-0" />
                                </button>
                            )}
                            <div className="sm:hidden">
                                <SaveStatusIndicator isSaving={isSaving} hasError={!!error} />
                            </div>
                        </div>

                        <div className="hidden sm:block border-l border-gray-200 pl-2.5 flex-shrink-0">
                            <SaveStatusIndicator isSaving={isSaving} hasError={!!error} />
                        </div>
                    </div>
                </div>

                {/* Right: Undo/Redo + Template + Save + Export + More */}
                <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
                    {/* Undo / Redo */}
                    <div className="hidden md:flex items-center border-r border-gray-200 pr-2 mr-0.5 gap-0.5">
                        <button
                            type="button"
                            onClick={undo}
                            disabled={!canUndo}
                            className="p-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                            title={`Undo (${undoShortcut})`}
                            aria-label="Undo"
                        >
                            <Undo2 className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={redo}
                            disabled={!canRedo}
                            className="p-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                            title={`Redo (${redoShortcut})`}
                            aria-label="Redo"
                        >
                            <Redo2 className="w-4 h-4" />
                        </button>
                    </div>

                    {/* 1-Click Template Picker */}
                    <Button
                        data-tutorial="template-selector"
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowTemplateModal(true)}
                        className="px-2 sm:px-3 py-1.5 active:scale-95 transition-all"
                        title="Change Template"
                    >
                        <Layout className="w-4 h-4 sm:mr-1.5" />
                        <span className="hidden sm:inline">Templates</span>
                    </Button>

                    {/* Save Button */}
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleSave}
                        disabled={isSaving}
                        className="px-2 sm:px-3 py-1.5 flex-shrink-0 active:scale-95 transition-transform"
                        title={`Save (${saveShortcut})`}
                    >
                        {isSaving ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        ) : (
                            <>
                                <Save className="w-4 h-4 sm:mr-1.5" />
                                <span className="hidden md:inline">Save</span>
                            </>
                        )}
                    </Button>

                    {/* Export PDF Menu */}
                    <div className="relative" ref={exportMenuRef}>
                        <Button
                            data-tutorial="export-button"
                            variant="primary"
                            size="sm"
                            onClick={() => setShowExportMenu(!showExportMenu)}
                            disabled={isExporting}
                            className="px-2.5 sm:px-3.5 py-1.5 flex-shrink-0 active:scale-95 transition-transform"
                        >
                            {isExporting ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            ) : (
                                <>
                                    <Download className="w-4 h-4 sm:mr-1.5" />
                                    <span className="hidden sm:inline">Export PDF</span>
                                    <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
                                </>
                            )}
                        </Button>

                        {showExportMenu && !isExporting && (
                            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg z-50 border border-gray-200 py-1.5">
                                <button
                                    type="button"
                                    className="flex items-start gap-3 w-full text-left px-3.5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                    onClick={() => handleExportOption('download')}
                                >
                                    <Download className="w-4 h-4 mt-0.5 text-blue-600 flex-shrink-0" />
                                    <div>
                                        <div className="font-medium text-gray-900">Download PDF</div>
                                        <div className="text-xs text-gray-500">Best formatting · Direct download</div>
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    className="flex items-start gap-3 w-full text-left px-3.5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors border-t border-gray-100"
                                    onClick={() => handleExportOption('print')}
                                >
                                    <Printer className="w-4 h-4 mt-0.5 text-gray-600 flex-shrink-0" />
                                    <div>
                                        <div className="font-medium text-gray-900">Print / Save as PDF</div>
                                        <div className="text-xs text-gray-500">Instant · Opens print dialog</div>
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Overflow More Menu (Desktop & Mobile) */}
                    <div className="relative" ref={moreMenuRef}>
                        <button
                            type="button"
                            onClick={() => setShowMoreMenu(!showMoreMenu)}
                            className="p-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-transparent hover:border-gray-200 transition-colors"
                            title="More actions"
                            aria-label="More actions"
                        >
                            <MoreHorizontal className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>

                        {showMoreMenu && (
                            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg z-50 border border-gray-200 py-1.5">
                                {/* Mobile Undo / Redo */}
                                <div className="md:hidden border-b border-gray-100 pb-1 mb-1">
                                    <button
                                        type="button"
                                        onClick={() => { undo(); setShowMoreMenu(false); }}
                                        disabled={!canUndo}
                                        className="flex items-center gap-2.5 w-full text-left px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                                    >
                                        <Undo2 className="w-4 h-4 text-gray-500" />
                                        <span>Undo</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { redo(); setShowMoreMenu(false); }}
                                        disabled={!canRedo}
                                        className="flex items-center gap-2.5 w-full text-left px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                                    >
                                        <Redo2 className="w-4 h-4 text-gray-500" />
                                        <span>Redo</span>
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => { setShowMoreMenu(false); handleVersions(); }}
                                    className="flex items-center gap-2.5 w-full text-left px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                >
                                    <History className="w-4 h-4 text-gray-500" />
                                    <span>Version History</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setShowMoreMenu(false); handleShare(); }}
                                    className="flex items-center gap-2.5 w-full text-left px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                >
                                    <Share2 className="w-4 h-4 text-gray-500" />
                                    <span>Share Resume</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setShowMoreMenu(false); setShowDataModal(true); }}
                                    className="flex items-center gap-2.5 w-full text-left px-3.5 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors border-t border-gray-100 mt-1 pt-2"
                                >
                                    <Database className="w-4 h-4 text-gray-500" />
                                    <span>Import / Export JSON & Reset</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* 1-Click Controlled Template Picker Modal */}
            <TemplateSelector
                currentTemplate={resume.template || 'modern'}
                onTemplateChange={(template) => dispatch({ type: 'SET_TEMPLATE', payload: template })}
                isOpen={showTemplateModal}
                onClose={() => setShowTemplateModal(false)}
                hideTrigger
            />

            {/* Data Management Modal (JSON Import/Export & Reset) */}
            <Modal
                isOpen={showDataModal}
                onClose={() => setShowDataModal(false)}
                title="Data Management"
                size="sm"
            >
                <DataManagement />
            </Modal>

            {error && (
                <div className="bg-red-50 border-b border-red-200 px-4 py-2.5 print:hidden">
                    <p className="text-xs sm:text-sm text-red-800">{error}</p>
                </div>
            )}

            {/* Main 2-Pane Workspace */}
            <div className="flex-1 flex overflow-hidden relative print:overflow-visible print:block">
                {/* Desktop Left Panel (Unified Tabbed Workspace: Content | Design | ATS) */}
                <aside
                    className={`hidden lg:flex flex-col bg-white border-r border-gray-200 print:hidden transition-all duration-300 ease-in-out flex-shrink-0 ${
                        isLeftSidebarCollapsed ? 'w-16' : 'w-[460px] xl:w-[500px]'
                    }`}
                >
                    {!isLeftSidebarCollapsed && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-gray-200 bg-white flex-shrink-0">
                            {/* Segmented Mode Tabs */}
                            <div className="flex items-center bg-gray-100 p-0.5 rounded-lg flex-1">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('content')}
                                    className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                        activeTab === 'content'
                                            ? 'bg-white text-gray-900 shadow-sm'
                                            : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Content</span>
                                </button>
                                <button
                                    type="button"
                                    data-tutorial="layout-controls"
                                    onClick={() => setActiveTab('design')}
                                    className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                        activeTab === 'design'
                                            ? 'bg-white text-gray-900 shadow-sm'
                                            : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    <Palette className="w-3.5 h-3.5" />
                                    <span>Design</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('ats')}
                                    className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                        activeTab === 'ats'
                                            ? 'bg-white text-gray-900 shadow-sm'
                                            : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    <span>ATS</span>
                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${atsScoreBadgeColor}`}>
                                        {atsValidation.score}
                                    </span>
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsLeftSidebarCollapsed(true)}
                                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-700 transition-colors flex-shrink-0"
                                title="Collapse editor panel"
                                aria-label="Collapse editor panel"
                            >
                                <PanelLeftClose className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    {/* Active Tab Content */}
                    <div className="flex-1 min-h-0 overflow-hidden">
                        {isLeftSidebarCollapsed ? (
                            <EditorSidebar
                                isCollapsed={true}
                                hideAtsPanel={true}
                                onToggleCollapse={() => {
                                    setActiveTab('content');
                                    setIsLeftSidebarCollapsed(false);
                                }}
                                focusSectionRequest={focusSectionRequest}
                            />
                        ) : activeTab === 'content' ? (
                            <EditorSidebar
                                isCollapsed={false}
                                hideAtsPanel={true}
                                onToggleCollapse={() => setIsLeftSidebarCollapsed(true)}
                                focusSectionRequest={focusSectionRequest}
                            />
                        ) : activeTab === 'design' ? (
                            <LayoutControls />
                        ) : (
                            <div className="h-full overflow-y-auto p-4 bg-gray-50/70 custom-scrollbar">
                                <ATSScorePanel
                                    validation={atsValidation}
                                    defaultExpanded={true}
                                    onJumpToSection={handleJumpToSection}
                                />
                            </div>
                        )}
                    </div>
                </aside>

                {/* Right Panel (Spacious Auto-Fit Live Preview) */}
                <main className="flex-1 min-w-0 overflow-hidden bg-slate-100/90 print:overflow-visible print:bg-white print:p-0 relative flex flex-col">
                    <div
                        className="absolute inset-0 z-0 opacity-[0.04] pointer-events-none print:hidden"
                        style={{
                            backgroundImage: 'radial-gradient(#334155 1px, transparent 1px)',
                            backgroundSize: '20px 20px',
                        }}
                    />

                    <div className="flex-1 min-h-0 pt-2 sm:pt-4 z-10 relative print:p-0 print:min-h-0">
                        <PreviewContainer
                            className="h-full w-full"
                            showZoomControls={true}
                            enableDirectEdit={true}
                            onFocusSection={handleJumpToSection}
                        />
                    </div>
                </main>

                {/* Mobile Bottom Sheets */}
                <BottomSheet isOpen={activeSheet === 'content'} onClose={() => setActiveSheet(null)} title="Edit Content">
                    <EditorSidebar hideAtsPanel={true} focusSectionRequest={focusSectionRequest} />
                </BottomSheet>

                <BottomSheet isOpen={activeSheet === 'design'} onClose={() => setActiveSheet(null)} title="Design & Layout">
                    <LayoutControls />
                </BottomSheet>

                <BottomSheet isOpen={activeSheet === 'ats'} onClose={() => setActiveSheet(null)} title="ATS Check">
                    <div className="p-4 bg-gray-50/70 min-h-full">
                        <ATSScorePanel
                            validation={atsValidation}
                            defaultExpanded={true}
                            onJumpToSection={handleJumpToSection}
                        />
                    </div>
                </BottomSheet>

                {/* Mobile Bottom Navigation */}
                <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 px-2 py-1.5 flex items-center justify-around z-40 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] print:hidden safe-area-bottom">
                    <button
                        type="button"
                        onClick={() => setActiveSheet('content')}
                        className={`flex flex-col items-center gap-0.5 flex-1 py-1 transition-all relative ${
                            activeSheet === 'content' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-900'
                        }`}
                    >
                        {activeSheet === 'content' && <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-blue-600 rounded-b-full" />}
                        <Edit2 className="w-4 h-4" />
                        <span className="text-[10px] font-semibold">Edit</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSheet(null)}
                        className={`flex flex-col items-center gap-0.5 flex-1 py-1 transition-all relative ${
                            activeSheet === null ? 'text-blue-600' : 'text-gray-500 hover:text-gray-900'
                        }`}
                    >
                        {activeSheet === null && <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-blue-600 rounded-b-full" />}
                        <Eye className="w-4 h-4" />
                        <span className="text-[10px] font-semibold">Preview</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSheet('design')}
                        className={`flex flex-col items-center gap-0.5 flex-1 py-1 transition-all relative ${
                            activeSheet === 'design' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-900'
                        }`}
                    >
                        {activeSheet === 'design' && <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-blue-600 rounded-b-full" />}
                        <Palette className="w-4 h-4" />
                        <span className="text-[10px] font-semibold">Design</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSheet('ats')}
                        className={`flex flex-col items-center gap-0.5 flex-1 py-1 transition-all relative ${
                            activeSheet === 'ats' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-900'
                        }`}
                    >
                        {activeSheet === 'ats' && <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-blue-600 rounded-b-full" />}
                        <div className="relative">
                            <ShieldCheck className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-semibold">ATS ({atsValidation.score})</span>
                    </button>
                </nav>
            </div>
        </div>
    );
};

export const EditorPage: React.FC = () => {
    return (
        <PDFExportProvider>
            <EditorPageContent />
        </PDFExportProvider>
    );
};
