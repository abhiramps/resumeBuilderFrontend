import React, { useState, useCallback, useRef, useEffect } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { Award, Plus, ExternalLink } from "lucide-react";
import { Button, Input, Modal, Select } from "../UI";
import { SectionEntryCard } from "./SectionEntryCard";
import { SectionEmptyState } from "./SectionEmptyState";
import { SortableEntryList } from "./SortableEntryList";
import { SectionNewEntryComposer } from "./SectionNewEntryComposer";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { Certification } from "../../types/resume.types";
import { frontendResumeToBackendContent as mapResumeToContent } from "../../utils/resumeConverter";

export interface CertificationsEditorProps {
    className?: string;
}

export interface CertificationEntryProps {
    certification: Certification;
    index: number;
    total: number;
    isEditing: boolean;
    onUpdate: (id: string, updates: Partial<Certification>) => void;
    onDelete: (id: string) => void;
    onDuplicate: (id: string) => void;
    onToggleEdit: (id: string) => void;
    onMoveUp: (id: string) => void;
    onMoveDown: (id: string) => void;
}

const MONTH_OPTIONS = [
    { value: "01", label: "January" },
    { value: "02", label: "February" },
    { value: "03", label: "March" },
    { value: "04", label: "April" },
    { value: "05", label: "May" },
    { value: "06", label: "June" },
    { value: "07", label: "July" },
    { value: "08", label: "August" },
    { value: "09", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
];

const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear + 10; year >= 1990; year--) {
        years.push({ value: year.toString(), label: year.toString() });
    }
    return years;
};

const formatMonthYear = (dateStr?: string): string => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    if (!year || !month) return dateStr;
    return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
    });
};

const YEAR_OPTIONS = generateYearOptions();

const CERTIFICATION_SUGGESTIONS = [
    "AWS Certified Solutions Architect",
    "Google Cloud Professional",
    "Microsoft Azure Administrator",
    "Certified Kubernetes Administrator (CKA)",
    "Certified Information Systems Security Professional (CISSP)",
    "CompTIA Security+",
    "Oracle Certified Professional",
    "Certified ScrumMaster (CSM)",
];

const CertificationEntry: React.FC<CertificationEntryProps> = ({
    certification,
    index,
    total,
    isEditing,
    onUpdate,
    onDelete,
    onDuplicate,
    onToggleEdit,
    onMoveUp,
    onMoveDown,
}) => {
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Local state for immediate UI updates
    const [localCertification, setLocalCertification] = useState(certification);
    const localCertificationRef = useRef(certification);
    const pendingUpdatesRef = useRef<Partial<Certification>>({});
    const [doesNotExpire, setDoesNotExpire] = useState(!certification.expiryDate);
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Track date selections separately for better UX
    const [issueMonth, setIssueMonth] = useState<string | undefined>(undefined);
    const [issueYear, setIssueYear] = useState<string | undefined>(undefined);
    const [expiryMonth, setExpiryMonth] = useState<string | undefined>(undefined);
    const [expiryYear, setExpiryYear] = useState<string | undefined>(undefined);

    // Update local state when prop changes (e.g., switching entries, canvas edit, or undo/redo)
    useEffect(() => {
        if (Object.keys(pendingUpdatesRef.current).length > 0 && localCertificationRef.current.id === certification.id) {
            return;
        }
        setLocalCertification(certification);
        localCertificationRef.current = certification;
        pendingUpdatesRef.current = {};
        setDoesNotExpire(!certification.expiryDate);
        const [iYear, iMonth] = certification.issueDate ? certification.issueDate.split("-") : [undefined, undefined];
        const [eYear, eMonth] = certification.expiryDate ? certification.expiryDate.split("-") : [undefined, undefined];
        setIssueMonth(iMonth);
        setIssueYear(iYear);
        setExpiryMonth(eMonth);
        setExpiryYear(eYear);
    }, [certification]);

    const flushPendingUpdatesRef = useRef<() => void>(() => {});

    const flushPendingUpdates = useCallback(() => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }
        const updates = pendingUpdatesRef.current;
        if (Object.keys(updates).length > 0) {
            pendingUpdatesRef.current = {};
            onUpdate(certification.id, updates);
        }
    }, [certification.id, onUpdate]);

    flushPendingUpdatesRef.current = flushPendingUpdates;

    // Flush pending edits on unmount so navigating sections never loses changes
    useEffect(() => {
        return () => {
            flushPendingUpdatesRef.current();
        };
    }, []);

    const handleFieldUpdate = (field: keyof Certification, value: any) => {
        // Update local state immediately for instant UI feedback
        const updatedCertification = { ...localCertificationRef.current, [field]: value };
        localCertificationRef.current = updatedCertification;
        setLocalCertification(updatedCertification);
        pendingUpdatesRef.current = { ...pendingUpdatesRef.current, [field]: value };

        // Debounce the parent update without dropping earlier field edits
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
            const updates = pendingUpdatesRef.current;
            pendingUpdatesRef.current = {};
            debounceTimerRef.current = null;
            if (Object.keys(updates).length > 0) {
                onUpdate(certification.id, updates);
            }
        }, 300);
    };

    const handleDateUpdate = (field: "issueDate" | "expiryDate", month: string | undefined, year: string | undefined) => {
        // Update the appropriate state variables
        if (field === "issueDate") {
            if (month !== undefined) setIssueMonth(month);
            if (year !== undefined) setIssueYear(year);

            // Use the new values or keep existing ones
            const finalMonth = month !== undefined ? month : issueMonth;
            const finalYear = year !== undefined ? year : issueYear;

            // Update if we have both parts
            if (finalMonth && finalYear) {
                const dateValue = `${finalYear}-${finalMonth}`;
                handleFieldUpdate(field, dateValue);
            }
        } else {
            if (month !== undefined) setExpiryMonth(month);
            if (year !== undefined) setExpiryYear(year);

            // Use the new values or keep existing ones
            const finalMonth = month !== undefined ? month : expiryMonth;
            const finalYear = year !== undefined ? year : expiryYear;

            // Update if we have both parts
            if (finalMonth && finalYear) {
                const dateValue = `${finalYear}-${finalMonth}`;
                handleFieldUpdate(field, dateValue);
            }
        }
    };

    // Use the separate state variables for display
    const issueDate = { month: issueMonth, year: issueYear };
    const expiryDate = { month: expiryMonth, year: expiryYear };

    const handleDoesNotExpireToggle = (checked: boolean) => {
        setDoesNotExpire(checked);
        if (checked) {
            setExpiryMonth(undefined);
            setExpiryYear(undefined);
            handleFieldUpdate("expiryDate", "");
        }
    };

    const validateURL = (url: string): boolean => {
        if (!url) return true;
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    };

    const isExpiringSoon = () => {
        if (!certification.expiryDate) return false;
        const [y, m] = certification.expiryDate.split("-").map(Number);
        if (!y || !m) return false;
        const expiry = new Date(y, m - 1, 1);
        const now = new Date();
        const threeMonthsFromNow = new Date();
        threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);
        return expiry <= threeMonthsFromNow && expiry >= now;
    };

    return (
        <SectionEntryCard
            sortableId={certification.id}
            icon={<Award className="w-4 h-4" />}
            title={certification.name || "New certification"}
            subtitle={certification.issuer || undefined}
            isEditing={isEditing}
            index={index}
            total={total}
            onToggleEdit={() => {
                if (isEditing) {
                    flushPendingUpdates();
                }
                onToggleEdit(certification.id);
            }}
            onMoveUp={() => onMoveUp(certification.id)}
            onMoveDown={() => onMoveDown(certification.id)}
            onDuplicate={() => onDuplicate(certification.id)}
            onDeleteRequest={() => setShowDeleteConfirm(true)}
            badges={
                isExpiringSoon() ? (
                    <div className="flex">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-warning-soft text-warning border border-warning/20">
                            Expiring soon
                        </span>
                    </div>
                ) : undefined
            }
            modal={
                <Modal
                    isOpen={showDeleteConfirm}
                    onClose={() => setShowDeleteConfirm(false)}
                    title="Delete certification"
                    size="sm"
                >
                    <div className="space-y-4">
                        <p className="text-[14px] text-ink-muted leading-relaxed">
                            Are you sure you want to delete this certification? This action cannot be undone.
                        </p>
                        <div className="flex justify-end gap-2.5 pt-2">
                            <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
                            <Button variant="danger" onClick={() => { onDelete(certification.id); setShowDeleteConfirm(false); }}>Delete</Button>
                        </div>
                    </div>
                </Modal>
            }
            editContent={
                <>
                    <div>
                        <Input label="Certification Name" value={localCertification.name} onChange={(e) => handleFieldUpdate("name", e.target.value)} required placeholder="e.g., AWS Certified Solutions Architect" list="cert-suggestions" className="text-sm" />
                        <datalist id="cert-suggestions">
                            {CERTIFICATION_SUGGESTIONS.map((cert, idx) => (
                                <option key={idx} value={cert} />
                            ))}
                        </datalist>
                    </div>

                    <Input label="Issuing Organization" value={localCertification.issuer} onChange={(e) => handleFieldUpdate("issuer", e.target.value)} required placeholder="e.g., Amazon Web Services" className="text-sm" />

                    <div className="space-y-2">
                        <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider border-b border-border-ui pb-1">Issue Date</h5>
                        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                            <Select label="Month" options={MONTH_OPTIONS} value={issueDate.month} onChange={(value) => handleDateUpdate("issueDate", value, issueDate.year)} placeholder="Month" className="text-sm" />
                            <Select label="Year" options={YEAR_OPTIONS} value={issueDate.year} onChange={(value) => handleDateUpdate("issueDate", issueDate.month, value)} placeholder="Year" className="text-sm" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-border-ui pb-1">
                            <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider">Expiration Date</h5>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" checked={doesNotExpire} onChange={(e) => handleDoesNotExpireToggle(e.target.checked)} className="w-4 h-4 rounded border-border-ui-strong text-accent focus:ring-accent" />
                                <span className="text-[12px] font-medium text-ink-muted">Does not expire</span>
                            </label>
                        </div>
                        {!doesNotExpire && (
                            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                                <Select label="Month" options={MONTH_OPTIONS} value={expiryDate.month} onChange={(value) => handleDateUpdate("expiryDate", value, expiryDate.year)} placeholder="Month" className="text-sm" />
                                <Select label="Year" options={YEAR_OPTIONS} value={expiryDate.year} onChange={(value) => handleDateUpdate("expiryDate", expiryDate.month, value)} placeholder="Year" className="text-sm" />
                            </div>
                        )}
                    </div>

                    <Input label="Credential ID (Optional)" value={localCertification.credentialId || ""} onChange={(e) => handleFieldUpdate("credentialId", e.target.value)} placeholder="e.g., ABC123XYZ" className="text-sm" />

                    <div>
                        <Input label="Credential URL (Optional)" value={localCertification.url || ""} onChange={(e) => handleFieldUpdate("url", e.target.value)} placeholder="https://..." type="url" className="text-sm" error={localCertification.url && !validateURL(localCertification.url) ? "Please enter a valid URL" : undefined} />
                    </div>
                </>
            }
            summaryContent={
                (certification.credentialId || certification.url || certification.issueDate) ? (
                    <>
                        {certification.credentialId && (
                            <p className="text-[12px] text-ink-muted">
                                <span className="font-semibold text-ink">Credential ID:</span> {certification.credentialId}
                            </p>
                        )}
                        {certification.url && (
                            <a href={certification.url} target="_blank" rel="noopener noreferrer" className="text-[12px] font-semibold text-accent hover:underline inline-flex items-center gap-1">
                                View credential
                                <ExternalLink className="w-3 h-3" />
                            </a>
                        )}
                        {certification.issueDate && (
                            <p className="text-[12px] text-ink-subtle">
                                Issued: {formatMonthYear(certification.issueDate)}
                                {certification.expiryDate && (
                                    <> · Expires: {formatMonthYear(certification.expiryDate)}</>
                                )}
                                {!certification.expiryDate && <> · No expiration</>}
                            </p>
                        )}
                    </>
                ) : undefined
            }
        />
    );
};

interface NewCertificationComposerProps {
    onCancel: () => void;
    onSubmit: (certification: Certification) => void;
}

const NewCertificationComposer: React.FC<NewCertificationComposerProps> = ({
    onCancel,
    onSubmit,
}) => {
    const [draft, setDraft] = useState<Certification>({
        id: "",
        name: "",
        issuer: "",
        issueDate: "",
        expiryDate: "",
        credentialId: "",
        url: "",
    });
    const [doesNotExpire, setDoesNotExpire] = useState(true);
    const [issueMonth, setIssueMonth] = useState<string | undefined>(undefined);
    const [issueYear, setIssueYear] = useState<string | undefined>(undefined);
    const [expiryMonth, setExpiryMonth] = useState<string | undefined>(undefined);
    const [expiryYear, setExpiryYear] = useState<string | undefined>(undefined);

    const updateDate = (
        field: "issueDate" | "expiryDate",
        month: string | undefined,
        year: string | undefined
    ) => {
        if (field === "issueDate") {
            if (month !== undefined) setIssueMonth(month);
            if (year !== undefined) setIssueYear(year);
            const m = month !== undefined ? month : issueMonth;
            const y = year !== undefined ? year : issueYear;
            if (m && y) setDraft((prev) => ({ ...prev, issueDate: `${y}-${m}` }));
        } else {
            if (month !== undefined) setExpiryMonth(month);
            if (year !== undefined) setExpiryYear(year);
            const m = month !== undefined ? month : expiryMonth;
            const y = year !== undefined ? year : expiryYear;
            if (m && y) setDraft((prev) => ({ ...prev, expiryDate: `${y}-${m}` }));
        }
    };

    const isValidUrl = (url: string): boolean => {
        if (!url) return true;
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    };

    const handleSubmit = () => {
        onSubmit({
            ...draft,
            id: Math.random().toString(36).slice(2, 11),
            expiryDate: doesNotExpire ? "" : draft.expiryDate,
        });
    };

    return (
        <SectionNewEntryComposer
            icon={<Award className="w-4 h-4" />}
            title="New certification"
            submitLabel="Add certification"
            submitDisabled={!draft.name.trim() && !draft.issuer.trim()}
            onCancel={onCancel}
            onSubmit={handleSubmit}
        >
            <div>
                <Input
                    label="Certification Name"
                    value={draft.name}
                    onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                    required
                    placeholder="e.g., AWS Certified Solutions Architect"
                    list="cert-suggestions-new"
                    className="text-sm"
                />
                <datalist id="cert-suggestions-new">
                    {CERTIFICATION_SUGGESTIONS.map((cert, idx) => (
                        <option key={idx} value={cert} />
                    ))}
                </datalist>
            </div>

            <Input
                label="Issuing Organization"
                value={draft.issuer}
                onChange={(e) => setDraft((prev) => ({ ...prev, issuer: e.target.value }))}
                required
                placeholder="e.g., Amazon Web Services"
                className="text-sm"
            />

            <div className="space-y-2">
                <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider border-b border-border-ui pb-1">
                    Issue Date
                </h5>
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                    <Select
                        label="Month"
                        options={MONTH_OPTIONS}
                        value={issueMonth}
                        onChange={(value) => updateDate("issueDate", value, issueYear)}
                        placeholder="Month"
                        className="text-sm"
                    />
                    <Select
                        label="Year"
                        options={YEAR_OPTIONS}
                        value={issueYear}
                        onChange={(value) => updateDate("issueDate", issueMonth, value)}
                        placeholder="Year"
                        className="text-sm"
                    />
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-border-ui pb-1">
                    <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
                        Expiration Date
                    </h5>
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={doesNotExpire}
                            onChange={(e) => {
                                const checked = e.target.checked;
                                setDoesNotExpire(checked);
                                if (checked) {
                                    setExpiryMonth(undefined);
                                    setExpiryYear(undefined);
                                    setDraft((prev) => ({ ...prev, expiryDate: "" }));
                                }
                            }}
                            className="w-4 h-4 rounded border-border-ui-strong text-accent focus:ring-accent"
                        />
                        <span className="text-[12px] font-medium text-ink-muted">Does not expire</span>
                    </label>
                </div>
                {!doesNotExpire && (
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                        <Select
                            label="Month"
                            options={MONTH_OPTIONS}
                            value={expiryMonth}
                            onChange={(value) => updateDate("expiryDate", value, expiryYear)}
                            placeholder="Month"
                            className="text-sm"
                        />
                        <Select
                            label="Year"
                            options={YEAR_OPTIONS}
                            value={expiryYear}
                            onChange={(value) => updateDate("expiryDate", expiryMonth, value)}
                            placeholder="Year"
                            className="text-sm"
                        />
                    </div>
                )}
            </div>

            <Input
                label="Credential ID (Optional)"
                value={draft.credentialId || ""}
                onChange={(e) => setDraft((prev) => ({ ...prev, credentialId: e.target.value }))}
                placeholder="e.g., ABC123XYZ"
                className="text-sm"
            />

            <Input
                label="Credential URL (Optional)"
                value={draft.url || ""}
                onChange={(e) => setDraft((prev) => ({ ...prev, url: e.target.value }))}
                placeholder="https://..."
                type="url"
                className="text-sm"
                error={draft.url && !isValidUrl(draft.url) ? "Please enter a valid URL" : undefined}
            />
        </SectionNewEntryComposer>
    );
};

export const CertificationsEditor: React.FC<CertificationsEditorProps> = ({ className = "" }) => {
    const { resume, dispatch } = useResumeContext();
    const { updateResume } = useResumeBackend();
    const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
    const [isAdding, setIsAdding] = useState(false);

    const certificationsSection = (resume.sections || []).find((section) => section.type === "certifications");
    const certifications = certificationsSection?.content ? (certificationsSection.content as { certifications: Certification[] }).certifications : [];

    const generateId = (): string => Math.random().toString(36).substr(2, 9);

    // Refs to store the debounce timers & pending flushes
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const backendSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pendingLocalFlushRef = useRef<(() => void) | null>(null);
    const pendingBackendFlushRef = useRef<(() => void) | null>(null);

    const debouncedUpdate = useCallback(
        (updatedCertifications: Certification[]) => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            const commit = () => {
                pendingLocalFlushRef.current = null;
                debounceTimerRef.current = null;
                if (certificationsSection) {
                    dispatch({
                        type: "UPDATE_SECTION",
                        payload: {
                            id: certificationsSection.id,
                            updates: { content: { certifications: updatedCertifications } },
                        },
                    });
                }
            };
            pendingLocalFlushRef.current = commit;
            debounceTimerRef.current = setTimeout(commit, 300);
        },
        [dispatch, certificationsSection]
    );

    // Flush pending timers on unmount so navigating away never drops edits
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
                debounceTimerRef.current = null;
                pendingLocalFlushRef.current?.();
            }
            if (backendSaveTimerRef.current) {
                clearTimeout(backendSaveTimerRef.current);
                backendSaveTimerRef.current = null;
                pendingBackendFlushRef.current?.();
            }
        };
    }, []);

    /**
     * Helper to save certifications to backend
     */
    const saveToBackend = (updatedCertifications: Certification[]) => {
        const contentToSave = mapResumeToContent(resume);
        contentToSave.certifications = updatedCertifications;

        Promise.resolve(
            updateResume({
                content: contentToSave as any
            })
        ).catch(() => {});
    };

    const handleStartAddCertification = () => {
        setEditingEntryId(null);
        setIsAdding(true);
    };

    const handleConfirmAddCertification = (newCertification: Certification) => {
        const updated = [...certifications, newCertification];
        if (certificationsSection) {
            dispatch({
                type: "UPDATE_SECTION",
                payload: {
                    id: certificationsSection.id,
                    updates: { content: { certifications: updated } },
                },
            });
        }
        saveToBackend(updated);
        setIsAdding(false);
    };

    const updateCertification = (id: string, updates: Partial<Certification>) => {
        const updated = certifications.map((cert) => (cert.id === id ? { ...cert, ...updates } : cert));
        debouncedUpdate(updated);
        if (backendSaveTimerRef.current) {
            clearTimeout(backendSaveTimerRef.current);
        }
        const commitBackend = () => {
            pendingBackendFlushRef.current = null;
            backendSaveTimerRef.current = null;
            saveToBackend(updated);
        };
        pendingBackendFlushRef.current = commitBackend;
        backendSaveTimerRef.current = setTimeout(commitBackend, 1000);
    };

    const deleteCertification = (id: string) => {
        const updated = certifications.filter((cert) => cert.id !== id);
        debouncedUpdate(updated);
        saveToBackend(updated);
        if (editingEntryId === id) setEditingEntryId(null);
    };

    const duplicateCertification = (id: string) => {
        const certToDuplicate = certifications.find((cert) => cert.id === id);
        if (certToDuplicate) {
            const duplicated: Certification = { ...certToDuplicate, id: generateId(), name: `${certToDuplicate.name} (Copy)` };
            const updated = [...certifications, duplicated];
            debouncedUpdate(updated);
            saveToBackend(updated);
            setEditingEntryId(duplicated.id);
        }
    };

    const toggleEditEntry = (id: string) => {
        if (editingEntryId === id) {
             saveToBackend(certifications);
        }
        setEditingEntryId(editingEntryId === id ? null : id);
    };

    const moveCertificationUp = (id: string) => {
        const currentIndex = certifications.findIndex((cert) => cert.id === id);
        if (currentIndex > 0) {
            const updated = [...certifications];
            [updated[currentIndex - 1], updated[currentIndex]] = [updated[currentIndex], updated[currentIndex - 1]];
            debouncedUpdate(updated);
            saveToBackend(updated);
        }
    };

    const moveCertificationDown = (id: string) => {
        const currentIndex = certifications.findIndex((cert) => cert.id === id);
        if (currentIndex < certifications.length - 1) {
            const updated = [...certifications];
            [updated[currentIndex], updated[currentIndex + 1]] = [updated[currentIndex + 1], updated[currentIndex]];
            debouncedUpdate(updated);
            saveToBackend(updated);
        }
    };

    const reorderCertifications = (oldIndex: number, newIndex: number) => {
        const updated = arrayMove(certifications, oldIndex, newIndex);
        debouncedUpdate(updated);
        saveToBackend(updated);
    };

    if (!certificationsSection) return null;

    return (
        <div className={className}>
            <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-ink-muted">
                        {certifications.length} {certifications.length === 1 ? "entry" : "entries"}
                    </p>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleStartAddCertification}
                        disabled={isAdding}
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" />
                        Add certification
                    </Button>
                </div>

                {isAdding && (
                    <NewCertificationComposer
                        onCancel={() => setIsAdding(false)}
                        onSubmit={handleConfirmAddCertification}
                    />
                )}

                {/* Certification Entries */}
                {certifications.length === 0 && !isAdding ? (
                    <SectionEmptyState
                        icon={<Award className="w-5 h-5" />}
                        title="No certifications added"
                        description="Add your professional certifications to stand out."
                        actionLabel="Add your first certification"
                        onAction={handleStartAddCertification}
                    />
                ) : certifications.length > 0 ? (
                    <SortableEntryList
                        itemIds={certifications.map((c) => c.id)}
                        onReorder={reorderCertifications}
                    >
                        {certifications.map((cert, idx) => (
                            <CertificationEntry
                                key={cert.id}
                                certification={cert}
                                index={idx}
                                total={certifications.length}
                                isEditing={editingEntryId === cert.id}
                                onUpdate={updateCertification}
                                onDelete={deleteCertification}
                                onDuplicate={duplicateCertification}
                                onToggleEdit={toggleEditEntry}
                                onMoveUp={moveCertificationUp}
                                onMoveDown={moveCertificationDown}
                            />
                        ))}
                    </SortableEntryList>
                ) : null}
            </div>
        </div>
    );
};
