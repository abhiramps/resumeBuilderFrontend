/**
 * ImportExportModal Component
 * Modal for importing and exporting resumes in various formats
 */

import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './Modal';
import { Button } from './Button';
import { InlineAlert } from './InlineAlert';
import { usePublicConfig } from '../../hooks/useTemplates';
import { presentError } from '../../utils/errorMessages';
import {
    Download,
    Upload,
    FileJson,
    FileText,
    CheckCircle,
} from 'lucide-react';
import { useImportExport } from '../../hooks/useImportExport';
import type { ResumeResponse } from '../../types/api.types';

interface ImportExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    resume?: ResumeResponse;
    resumes?: ResumeResponse[];
    mode: 'single' | 'bulk';
    onImportSuccess?: (resume: ResumeResponse) => void;
}

type TabType = 'export' | 'import';
type ExportFormat = 'json' | 'pdf' | 'docx';

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
    isOpen,
    onClose,
    resume,
    resumes = [],
    mode,
    onImportSuccess,
}) => {
    const navigate = useNavigate();
    const { data: publicConfig } = usePublicConfig();
    const billingEnabled = publicConfig?.billing?.enabled !== false;
    const [activeTab, setActiveTab] = useState<TabType>('export');
    const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('json');
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const timersRef = useRef<number[]>([]);

    useEffect(() => {
        return () => {
            timersRef.current.forEach((id) => window.clearTimeout(id));
            timersRef.current = [];
        };
    }, []);

    const scheduleTimer = (fn: () => void, ms: number) => {
        const id = window.setTimeout(fn, ms);
        timersRef.current.push(id);
    };

    const {
        isExporting,
        isImporting,
        error,
        errorObj,
        exportAsJSON,
        exportAsPDF,
        exportAsDOCX,
        bulkExportAsJSON,
        importFromJSON,
        importFromFile,
        clearError,
    } = useImportExport();

    const handleExport = async () => {
        try {
            clearError();
            setSuccessMessage(null);

            if (mode === 'bulk') {
                if (selectedFormat === 'json') {
                    await bulkExportAsJSON(resumes);
                    setSuccessMessage(`Successfully exported ${resumes.length} resumes`);
                } else {
                    throw new Error('Bulk export only supports JSON format');
                }
            } else if (resume) {
                switch (selectedFormat) {
                    case 'json':
                        await exportAsJSON(resume);
                        setSuccessMessage('Resume exported as JSON');
                        break;
                    case 'pdf':
                        await exportAsPDF(resume.id);
                        setSuccessMessage('Resume exported as PDF');
                        break;
                    case 'docx':
                        await exportAsDOCX(resume.id);
                        setSuccessMessage('Resume exported as DOCX');
                        break;
                }
            }

            scheduleTimer(() => setSuccessMessage(null), 3000);
        } catch (err) {
            console.error('Export failed:', err);
        }
    };

    const handleImport = async (file: File) => {
        try {
            clearError();
            setSuccessMessage(null);

            let importedResume: ResumeResponse | null = null;
            const isJsonFile =
                file.type === 'application/json' ||
                file.name.toLowerCase().endsWith('.json');

            if (isJsonFile) {
                importedResume = await importFromJSON(file);
            } else {
                importedResume = await importFromFile(file);
            }

            if (importedResume) {
                setSuccessMessage('Resume imported successfully');
                onImportSuccess?.(importedResume);
                scheduleTimer(() => {
                    onClose();
                }, 1500);
            }
        } catch (err) {
            console.error('Import failed:', err);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleImport(file);
        }
        e.target.value = '';
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        const file = e.dataTransfer.files?.[0];
        if (file) {
            handleImport(file);
        }
    };

    const formatOptions = [
        {
            value: 'json' as ExportFormat,
            label: 'JSON Backup',
            description: 'Editable backup format with full structure, sections, and layout preserved',
            icon: FileJson,
            available: true,
        },
    ];

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={mode === 'bulk' ? 'Bulk Export Resumes' : 'Import / Export Resume'}
            size="lg"
        >
            <div className="space-y-6">
                {/* Tabs */}
                {mode === 'single' && (
                    <div role="tablist" aria-label="Import or export resume" className="flex gap-2 border-b border-border-ui">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'export'}
                            onClick={() => setActiveTab('export')}
                            className={`px-4 py-2.5 font-semibold text-[14px] border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-t-control ${activeTab === 'export'
                                ? 'border-accent text-accent'
                                : 'border-transparent text-ink-muted hover:text-ink'
                                }`}
                        >
                            <Download className="w-4 h-4 inline mr-2" />
                            Export
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'import'}
                            onClick={() => setActiveTab('import')}
                            className={`px-4 py-2.5 font-semibold text-[14px] border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-t-control ${activeTab === 'import'
                                ? 'border-accent text-accent'
                                : 'border-transparent text-ink-muted hover:text-ink'
                                }`}
                        >
                            <Upload className="w-4 h-4 inline mr-2" />
                            Import
                        </button>
                    </div>
                )}

                {/* Success Message */}
                {successMessage && (
                    <div className="flex items-center gap-2.5 p-3.5 bg-success-soft border border-success/20 rounded-control">
                        <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                        <p className="text-[13px] font-medium text-success">{successMessage}</p>
                    </div>
                )}

                {/* Error Message */}
                {error && (() => {
                    const presented = presentError(errorObj || error, { billingEnabled });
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
                                            onClose();
                                            navigate(presented.action?.to || '/pricing');
                                        },
                                    }
                                    : undefined
                            }
                            onDismiss={clearError}
                        />
                    );
                })()}

                {/* Export Tab */}
                {(activeTab === 'export' || mode === 'bulk') && (
                    <div className="space-y-5">
                        <div>
                            <h3 className="text-[14px] font-semibold text-ink mb-3">
                                {mode === 'bulk' ? 'Select export format' : 'Choose export format'}
                            </h3>
                            <div className="grid grid-cols-1 gap-3">
                                {formatOptions
                                    .filter(option => option.available)
                                    .map((option) => {
                                        const Icon = option.icon;
                                        return (
                                            <button
                                                type="button"
                                                key={option.value}
                                                onClick={() => setSelectedFormat(option.value)}
                                                className={`flex items-start gap-4 p-4 border-2 rounded-card transition-all ${selectedFormat === option.value
                                                    ? 'border-accent bg-accent-soft/60'
                                                    : 'border-border-ui bg-surface hover:border-border-ui-strong'
                                                    }`}
                                            >
                                                <Icon className={`w-6 h-6 flex-shrink-0 ${selectedFormat === option.value ? 'text-accent' : 'text-ink-subtle'
                                                    }`} />
                                                <div className="flex-1 text-left">
                                                    <div className="font-semibold text-[14px] text-ink">{option.label}</div>
                                                    <div className="text-[13px] text-ink-muted mt-0.5">{option.description}</div>
                                                </div>
                                                {selectedFormat === option.value && (
                                                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0" />
                                                )}
                                            </button>
                                        );
                                    })}
                            </div>
                            {mode === 'single' && (
                                <p className="mt-3 text-[12px] text-ink-muted">
                                    Need a print-ready PDF? Open the resume in the editor and click <strong className="text-ink">Export PDF</strong>.
                                </p>
                            )}
                        </div>

                        {mode === 'bulk' && (
                            <div className="p-3.5 bg-accent-soft border border-accent-border rounded-control">
                                <p className="text-[13px] font-medium text-accent">
                                    <strong>{resumes.length}</strong> resume{resumes.length !== 1 ? 's' : ''} will be exported as a JSON archive.
                                </p>
                            </div>
                        )}

                        <div className="flex justify-end gap-2.5">
                            <Button variant="secondary" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleExport}
                                loading={isExporting}
                                disabled={isExporting}
                            >
                                <Download className="w-4 h-4 mr-2" />
                                Export {mode === 'bulk' ? 'All' : selectedFormat.toUpperCase()}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Import Tab */}
                {activeTab === 'import' && mode === 'single' && (
                    <div className="space-y-5">
                        <div>
                            <h3 className="text-[14px] font-semibold text-ink mb-3">
                                Import resume
                            </h3>

                            {/* Drag and Drop Area */}
                            <div
                                role="button"
                                tabIndex={0}
                                aria-label="Drop resume file here or press Enter to browse"
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        fileInputRef.current?.click();
                                    }
                                }}
                                className="border-2 border-dashed border-border-ui-strong rounded-card p-8 text-center bg-canvas hover:border-accent hover:bg-accent-soft/30 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Upload className="w-10 h-10 text-accent mx-auto mb-3" />
                                <p className="text-[14px] font-semibold text-ink mb-1">
                                    Drop your resume file here, or click to browse
                                </p>
                                <p className="text-[12px] text-ink-muted">
                                    Supports JSON, PDF, and DOCX files
                                </p>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".json,.pdf,.docx"
                                onChange={handleFileSelect}
                                className="hidden"
                            />
                        </div>

                        {/* Import Info */}
                        <div className="space-y-2.5">
                            <div className="flex items-start gap-3 p-3.5 bg-canvas border border-border-ui rounded-control">
                                <FileJson className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                                <div className="text-[13px]">
                                    <div className="font-semibold text-ink">JSON files</div>
                                    <div className="text-ink-muted">
                                        Import previously exported resumes with full data preservation
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-start gap-3 p-3.5 bg-canvas border border-border-ui rounded-control">
                                <FileText className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                                <div className="text-[13px]">
                                    <div className="font-semibold text-ink">PDF / DOCX files</div>
                                    <div className="text-ink-muted">
                                        Layout-aware parsing to extract sections, contact details, and entries
                                    </div>
                                </div>
                            </div>
                        </div>

                        {isImporting && (
                            <div className="flex items-center justify-center py-6">
                                <div className="text-center">
                                    <div className="animate-spin rounded-full h-10 w-10 border-2 border-accent border-t-transparent mx-auto mb-3"></div>
                                    <p className="text-[13px] font-medium text-ink-muted">Importing resume…</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Modal>
    );
};
