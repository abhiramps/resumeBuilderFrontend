import React, { useState, useCallback, useRef, useEffect } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { GraduationCap, Plus } from "lucide-react";
import { Button, Input, Modal, Select } from "../UI";
import { SectionEntryCard } from "./SectionEntryCard";
import { SectionEmptyState } from "./SectionEmptyState";
import { SortableEntryList } from "./SortableEntryList";
import { SectionNewEntryComposer } from "./SectionNewEntryComposer";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { Education } from "../../types/resume.types";
import { frontendResumeToBackendContent as mapResumeToContent } from "../../utils/resumeConverter";

/**
 * Education Editor Component Props
 */
export interface EducationEditorProps {
    className?: string;
}

/**
 * Individual Education Entry Props
 */
export interface EducationEntryProps {
    education: Education;
    index: number;
    total: number;
    isEditing: boolean;
    onUpdate: (id: string, updates: Partial<Education>) => void;
    onDelete: (id: string) => void;
    onDuplicate: (id: string) => void;
    onToggleEdit: (id: string) => void;
    onMoveUp: (id: string) => void;
    onMoveDown: (id: string) => void;
}

/**
 * Coursework Manager Props
 */
export interface CourseworkManagerProps {
    coursework: string[];
    onUpdate: (coursework: string[]) => void;
    maxCourses?: number;
}

/**
 * Generate month options for date selects
 */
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

/**
 * Generate year options (current year + 10 down to 1970)
 */
const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear + 10; year >= 1970; year--) {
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

/**
 * Common degree suggestions
 */
const DEGREE_SUGGESTIONS = [
    "Bachelor of Science in Computer Science",
    "Bachelor of Engineering in Software Engineering",
    "Master of Science in Computer Science",
    "Master of Business Administration (MBA)",
    "Bachelor of Arts in Computer Science",
    "Associate Degree in Computer Science",
    "Ph.D. in Computer Science",
];

/**
 * Coursework Manager Component
 */
const CourseworkManager: React.FC<CourseworkManagerProps> = ({
    coursework,
    onUpdate,
    maxCourses = 10,
}) => {
    const [inputValue, setInputValue] = useState("");

    const addCourse = () => {
        if (inputValue.trim() && coursework.length < maxCourses) {
            onUpdate([...coursework, inputValue.trim()]);
            setInputValue("");
        }
    };

    const removeCourse = (index: number) => {
        const updated = coursework.filter((_, i) => i !== index);
        onUpdate(updated);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            addCourse();
        }
    };

    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-border-ui pb-1.5">
                <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider">Relevant Coursework (Optional)</h5>
                <span className="text-xs text-ink-muted">
                    {coursework.length}/{maxCourses}
                </span>
            </div>

            <div className="flex items-center gap-2">
                <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter course name and press Enter..."
                    disabled={coursework.length >= maxCourses}
                    containerClassName="flex-1 min-w-0"
                    className="text-sm"
                />
                <Button
                    type="button"
                    variant="soft"
                    size="md"
                    onClick={addCourse}
                    disabled={!inputValue.trim() || coursework.length >= maxCourses}
                >
                    Add
                </Button>
            </div>

            {coursework.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {coursework.map((course, index) => (
                        <span
                            key={index}
                            className="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-control text-xs font-medium bg-accent-soft text-accent"
                        >
                            {course}
                            <button
                                type="button"
                                onClick={() => removeCourse(index)}
                                className="min-w-[26px] min-h-[26px] inline-flex items-center justify-center text-accent/70 hover:text-danger transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                                aria-label={`Remove ${course}`}
                            >
                                ×
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {coursework.length >= maxCourses && (
                <p className="text-xs text-warning">
                    Maximum {maxCourses} courses reached.
                </p>
            )}
        </div>
    );
};

/**
 * Individual Education Entry Component
 */
const EducationEntry: React.FC<EducationEntryProps> = ({
    education,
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
    const [localEducation, setLocalEducation] = useState(education);
    const localEducationRef = useRef(education);
    const pendingUpdatesRef = useRef<Partial<Education>>({});
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Track date selections separately for better UX
    const [startMonth, setStartMonth] = useState<string | undefined>(undefined);
    const [startYear, setStartYear] = useState<string | undefined>(undefined);
    const [endMonth, setEndMonth] = useState<string | undefined>(undefined);
    const [endYear, setEndYear] = useState<string | undefined>(undefined);

    // Update local state when prop changes externally (e.g., switching entries, canvas edit, or undo/redo)
    useEffect(() => {
        if (Object.keys(pendingUpdatesRef.current).length > 0 && localEducationRef.current.id === education.id) {
            return;
        }
        setLocalEducation(education);
        localEducationRef.current = education;
        pendingUpdatesRef.current = {};
        // Parse and set date selections
        const [sYear, sMonth] = education.startDate ? education.startDate.split("-") : [undefined, undefined];
        const [eYear, eMonth] = education.endDate ? education.endDate.split("-") : [undefined, undefined];
        setStartMonth(sMonth);
        setStartYear(sYear);
        setEndMonth(eMonth);
        setEndYear(eYear);
    }, [education]);

    const flushPendingUpdatesRef = useRef<() => void>(() => {});

    const flushPendingUpdates = useCallback(() => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }
        const updates = pendingUpdatesRef.current;
        if (Object.keys(updates).length > 0) {
            pendingUpdatesRef.current = {};
            onUpdate(education.id, updates);
        }
    }, [education.id, onUpdate]);

    flushPendingUpdatesRef.current = flushPendingUpdates;

    // Flush pending edits on unmount so navigating sections never loses changes
    useEffect(() => {
        return () => {
            flushPendingUpdatesRef.current();
        };
    }, []);

    const handleFieldUpdate = (field: keyof Education, value: any) => {
        // Update local state immediately for instant UI feedback
        const updatedEducation = { ...localEducationRef.current, [field]: value };
        localEducationRef.current = updatedEducation;
        setLocalEducation(updatedEducation);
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
                onUpdate(education.id, updates);
            }
        }, 300);
    };

    const handleDateUpdate = (field: "startDate" | "endDate", month: string | undefined, year: string | undefined) => {
        // Update the appropriate state variables
        if (field === "startDate") {
            if (month !== undefined) setStartMonth(month);
            if (year !== undefined) setStartYear(year);

            // Use the new values or keep existing ones
            const finalMonth = month !== undefined ? month : startMonth;
            const finalYear = year !== undefined ? year : startYear;

            // Update if we have both parts
            if (finalMonth && finalYear) {
                const dateValue = `${finalYear}-${finalMonth}`;
                handleFieldUpdate(field, dateValue);
            }
        } else {
            if (month !== undefined) setEndMonth(month);
            if (year !== undefined) setEndYear(year);

            // Use the new values or keep existing ones
            const finalMonth = month !== undefined ? month : endMonth;
            const finalYear = year !== undefined ? year : endYear;

            // Update if we have both parts
            if (finalMonth && finalYear) {
                const dateValue = `${finalYear}-${finalMonth}`;
                handleFieldUpdate(field, dateValue);
            }
        }
    };

    // Use the separate state variables for display
    const startDate = { month: startMonth, year: startYear };
    const endDate = { month: endMonth, year: endYear };

    const handleDeleteConfirm = () => {
        onDelete(education.id);
        setShowDeleteConfirm(false);
    };

    const subtitle = education.institution
        ? `${education.institution}${education.location ? ` · ${education.location}` : ""}`
        : undefined;

    return (
        <SectionEntryCard
            sortableId={education.id}
            icon={<GraduationCap className="w-4 h-4" />}
            title={education.degree || "New education"}
            subtitle={subtitle}
            isEditing={isEditing}
            index={index}
            total={total}
            onToggleEdit={() => {
                if (isEditing) {
                    flushPendingUpdates();
                }
                onToggleEdit(education.id);
            }}
            onMoveUp={() => onMoveUp(education.id)}
            onMoveDown={() => onMoveDown(education.id)}
            onDuplicate={() => onDuplicate(education.id)}
            onDeleteRequest={() => setShowDeleteConfirm(true)}
            modal={
                <Modal
                    isOpen={showDeleteConfirm}
                    onClose={() => setShowDeleteConfirm(false)}
                    title="Delete education"
                    size="sm"
                >
                    <p className="text-[14px] text-ink-muted mb-5">
                        Are you sure you want to delete this education entry? This action cannot be undone.
                    </p>
                    <div className="flex justify-end gap-2.5">
                        <Button
                            variant="secondary"
                            onClick={() => setShowDeleteConfirm(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                        >
                            Delete
                        </Button>
                    </div>
                </Modal>
            }
            editContent={
                <>
                    {/* Degree with suggestions */}
                    <div>
                        <Input
                            label="Degree/Certification"
                            value={localEducation.degree}
                            onChange={(e) => handleFieldUpdate("degree", e.target.value)}
                            required
                            placeholder="e.g., Bachelor of Science in Computer Science"
                            list="degree-suggestions"
                            className="text-sm"
                        />
                        <datalist id="degree-suggestions">
                            {DEGREE_SUGGESTIONS.map((degree, idx) => (
                                <option key={idx} value={degree} />
                            ))}
                        </datalist>
                    </div>

                    {/* Institution and Location */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="University/Institution"
                            value={localEducation.institution}
                            onChange={(e) => handleFieldUpdate("institution", e.target.value)}
                            required
                            placeholder="e.g., Stanford University"
                            className="text-sm"
                        />
                        <Input
                            label="Location"
                            value={localEducation.location}
                            onChange={(e) => handleFieldUpdate("location", e.target.value)}
                            placeholder="e.g., Stanford, CA"
                            className="text-sm"
                        />
                    </div>

                    {/* Date Range */}
                    <div className="space-y-2.5">
                        <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider border-b border-border-ui pb-1.5">Study Period</h5>

                        <div className="grid grid-cols-1 gap-3">
                            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                                <Select
                                    label="Start Month"
                                    options={MONTH_OPTIONS}
                                    value={startDate.month}
                                    onChange={(value) => handleDateUpdate("startDate", value, startDate.year)}
                                    placeholder="Month"
                                    className="text-sm"
                                />
                                <Select
                                    label="Start Year"
                                    options={YEAR_OPTIONS}
                                    value={startDate.year}
                                    onChange={(value) => handleDateUpdate("startDate", startDate.month, value)}
                                    placeholder="Year"
                                    className="text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                                <Select
                                    label="End Month"
                                    options={MONTH_OPTIONS}
                                    value={endDate.month}
                                    onChange={(value) => handleDateUpdate("endDate", value, endDate.year)}
                                    placeholder="Month"
                                    className="text-sm"
                                />
                                <Select
                                    label="End Year"
                                    options={YEAR_OPTIONS}
                                    value={endDate.year}
                                    onChange={(value) => handleDateUpdate("endDate", endDate.month, value)}
                                    placeholder="Year"
                                    className="text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* GPA */}
                    <Input
                        label="GPA (Optional)"
                        value={localEducation.gpa || ""}
                        onChange={(e) => handleFieldUpdate("gpa", e.target.value)}
                        placeholder="e.g., 3.8/4.0"
                        maxLength={10}
                        className="text-sm"
                    />

                    {/* Coursework */}
                    <CourseworkManager
                        coursework={localEducation.coursework || []}
                        onUpdate={(coursework) => handleFieldUpdate("coursework", coursework)}
                    />
                </>
            }
            summaryContent={
                (education.gpa ||
                    (education.coursework && education.coursework.length > 0) ||
                    (education.startDate && education.endDate)) ? (
                    <>
                        {education.gpa && (
                            <p className="text-xs text-ink-muted">
                                <span className="font-semibold text-ink">GPA:</span> {education.gpa}
                            </p>
                        )}

                        {education.coursework && education.coursework.length > 0 && (
                            <div>
                                <h5 className="text-xs font-semibold text-ink-subtle mb-1.5">Relevant coursework</h5>
                                <div className="flex flex-wrap gap-1.5">
                                    {education.coursework.map((course, idx) => (
                                        <span
                                            key={idx}
                                            className="inline-flex items-center px-2 py-0.5 rounded-control text-xs font-medium bg-canvas border border-border-ui text-ink-subtle"
                                        >
                                            {course}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {education.startDate && education.endDate && (
                            <p className="text-xs text-ink-muted">
                                {formatMonthYear(education.startDate)}
                                {" - "}
                                {formatMonthYear(education.endDate)}
                            </p>
                        )}
                    </>
                ) : undefined
            }
        />
    );
};

/**
 * Education Editor Component
 *
 * Provides comprehensive editing capabilities for education entries including:
 * - Add/remove/duplicate education entries
 * - Reorder entries with move up/down buttons
 * - Comprehensive form fields
 * - Coursework tag management
 * - GPA field
 * - Collapsible entries for space efficiency
 * - Real-time auto-save integration
 */
interface NewEducationComposerProps {
    onCancel: () => void;
    onSubmit: (education: Education) => void;
}

const NewEducationComposer: React.FC<NewEducationComposerProps> = ({
    onCancel,
    onSubmit,
}) => {
    const [draft, setDraft] = useState<Education>({
        id: "",
        degree: "",
        institution: "",
        location: "",
        startDate: "",
        endDate: "",
        gpa: "",
        coursework: [],
    });
    const [startMonth, setStartMonth] = useState<string | undefined>(undefined);
    const [startYear, setStartYear] = useState<string | undefined>(undefined);
    const [endMonth, setEndMonth] = useState<string | undefined>(undefined);
    const [endYear, setEndYear] = useState<string | undefined>(undefined);

    const updateDate = (
        field: "startDate" | "endDate",
        month: string | undefined,
        year: string | undefined
    ) => {
        if (field === "startDate") {
            if (month !== undefined) setStartMonth(month);
            if (year !== undefined) setStartYear(year);
            const m = month !== undefined ? month : startMonth;
            const y = year !== undefined ? year : startYear;
            if (m && y) setDraft((prev) => ({ ...prev, startDate: `${y}-${m}` }));
        } else {
            if (month !== undefined) setEndMonth(month);
            if (year !== undefined) setEndYear(year);
            const m = month !== undefined ? month : endMonth;
            const y = year !== undefined ? year : endYear;
            if (m && y) setDraft((prev) => ({ ...prev, endDate: `${y}-${m}` }));
        }
    };

    const handleSubmit = () => {
        onSubmit({
            ...draft,
            id: Math.random().toString(36).slice(2, 11),
        });
    };

    return (
        <SectionNewEntryComposer
            icon={<GraduationCap className="w-4 h-4" />}
            title="New education"
            submitLabel="Add education"
            submitDisabled={!draft.degree.trim() && !draft.institution.trim()}
            onCancel={onCancel}
            onSubmit={handleSubmit}
        >
            <div>
                <Input
                    label="Degree/Certification"
                    value={draft.degree}
                    onChange={(e) => setDraft((prev) => ({ ...prev, degree: e.target.value }))}
                    required
                    placeholder="e.g., Bachelor of Science in Computer Science"
                    list="degree-suggestions-new"
                    className="text-sm"
                />
                <datalist id="degree-suggestions-new">
                    {DEGREE_SUGGESTIONS.map((degree, idx) => (
                        <option key={idx} value={degree} />
                    ))}
                </datalist>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                    label="University/Institution"
                    value={draft.institution}
                    onChange={(e) => setDraft((prev) => ({ ...prev, institution: e.target.value }))}
                    required
                    placeholder="e.g., Stanford University"
                    className="text-sm"
                />
                <Input
                    label="Location"
                    value={draft.location}
                    onChange={(e) => setDraft((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g., Stanford, CA"
                    className="text-sm"
                />
            </div>

            <div className="space-y-2.5">
                <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider border-b border-border-ui pb-1.5">
                    Study Period
                </h5>
                <div className="grid grid-cols-1 gap-3">
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                        <Select
                            label="Start Month"
                            options={MONTH_OPTIONS}
                            value={startMonth}
                            onChange={(value) => updateDate("startDate", value, startYear)}
                            placeholder="Month"
                            className="text-sm"
                        />
                        <Select
                            label="Start Year"
                            options={YEAR_OPTIONS}
                            value={startYear}
                            onChange={(value) => updateDate("startDate", startMonth, value)}
                            placeholder="Year"
                            className="text-sm"
                        />
                    </div>
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                        <Select
                            label="End Month"
                            options={MONTH_OPTIONS}
                            value={endMonth}
                            onChange={(value) => updateDate("endDate", value, endYear)}
                            placeholder="Month"
                            className="text-sm"
                        />
                        <Select
                            label="End Year"
                            options={YEAR_OPTIONS}
                            value={endYear}
                            onChange={(value) => updateDate("endDate", endMonth, value)}
                            placeholder="Year"
                            className="text-sm"
                        />
                    </div>
                </div>
            </div>

            <Input
                label="GPA (Optional)"
                value={draft.gpa || ""}
                onChange={(e) => setDraft((prev) => ({ ...prev, gpa: e.target.value }))}
                placeholder="e.g., 3.8/4.0"
                maxLength={10}
                className="text-sm"
            />

            <CourseworkManager
                coursework={draft.coursework || []}
                onUpdate={(coursework) => setDraft((prev) => ({ ...prev, coursework }))}
            />
        </SectionNewEntryComposer>
    );
};

export const EducationEditor: React.FC<EducationEditorProps> = ({
    className = "",
}) => {
    const { resume, dispatch } = useResumeContext();
    const { updateResume } = useResumeBackend();
    const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
    const [isAdding, setIsAdding] = useState(false);

    // Find the education section
    const educationSection = (resume.sections || []).find(
        (section) => section.type === "education"
    );

    const educationEntries = educationSection?.content
        ? (educationSection.content as { education: Education[] }).education
        : [];

    /**
     * Generate unique ID for new entries
     */
    const generateId = (): string => {
        return Math.random().toString(36).substr(2, 9);
    };

    // Refs to store the debounce timers & pending flushes
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const backendSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pendingLocalFlushRef = useRef<(() => void) | null>(null);
    const pendingBackendFlushRef = useRef<(() => void) | null>(null);

    /**
     * Debounced update function
     */
    const debouncedUpdate = useCallback(
        (updatedEducation: Education[]) => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            const commit = () => {
                pendingLocalFlushRef.current = null;
                debounceTimerRef.current = null;
                if (educationSection) {
                    dispatch({
                        type: "UPDATE_SECTION",
                        payload: {
                            id: educationSection.id,
                            updates: {
                                content: { education: updatedEducation },
                            },
                        },
                    });
                }
            };
            pendingLocalFlushRef.current = commit;
            debounceTimerRef.current = setTimeout(commit, 300);
        },
        [dispatch, educationSection]
    );

    // Flush pending timers on unmount so switching sections never loses edits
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
     * Helper to save education to backend
     */
    const saveToBackend = (updatedEducation: Education[]) => {
        const contentToSave = mapResumeToContent(resume);
        contentToSave.education = updatedEducation;

        Promise.resolve(
            updateResume({
                content: contentToSave as any
            })
        ).catch(() => {});
    };

    /**
     * Add new education entry
     */
    const handleStartAddEducation = () => {
        setEditingEntryId(null);
        setIsAdding(true);
    };

    const handleConfirmAddEducation = (newEducation: Education) => {
        const updatedEducation = [...educationEntries, newEducation];
        if (educationSection) {
            dispatch({
                type: "UPDATE_SECTION",
                payload: {
                    id: educationSection.id,
                    updates: { content: { education: updatedEducation } },
                },
            });
        }
        saveToBackend(updatedEducation);
        setIsAdding(false);
    };

    /**
     * Update education entry
     */
    const updateEducation = (id: string, updates: Partial<Education>) => {
        const updatedEducation = educationEntries.map((edu) =>
            edu.id === id ? { ...edu, ...updates } : edu
        );
        debouncedUpdate(updatedEducation);
        if (backendSaveTimerRef.current) {
            clearTimeout(backendSaveTimerRef.current);
        }
        const commitBackend = () => {
            pendingBackendFlushRef.current = null;
            backendSaveTimerRef.current = null;
            saveToBackend(updatedEducation);
        };
        pendingBackendFlushRef.current = commitBackend;
        backendSaveTimerRef.current = setTimeout(commitBackend, 1000);
    };

    /**
     * Delete education entry
     */
    const deleteEducation = (id: string) => {
        const updatedEducation = educationEntries.filter((edu) => edu.id !== id);
        debouncedUpdate(updatedEducation);
        saveToBackend(updatedEducation);
        if (editingEntryId === id) {
            setEditingEntryId(null);
        }
    };

    /**
     * Duplicate education entry
     */
    const duplicateEducation = (id: string) => {
        const educationToDuplicate = educationEntries.find((edu) => edu.id === id);
        if (educationToDuplicate) {
            const duplicatedEducation: Education = {
                ...educationToDuplicate,
                id: generateId(),
                degree: `${educationToDuplicate.degree} (Copy)`,
            };
            const updatedEducation = [...educationEntries, duplicatedEducation];
            debouncedUpdate(updatedEducation);
            saveToBackend(updatedEducation);
            setEditingEntryId(duplicatedEducation.id);
        }
    };

    /**
     * Toggle edit mode for entry
     */
    const toggleEditEntry = (id: string) => {
        if (editingEntryId === id) {
             saveToBackend(educationEntries);
        }
        setEditingEntryId(editingEntryId === id ? null : id);
    };

    /**
     * Move education entry up
     */
    const moveEducationUp = (id: string) => {
        const currentIndex = educationEntries.findIndex((edu) => edu.id === id);
        if (currentIndex > 0) {
            const updatedEducation = [...educationEntries];
            [updatedEducation[currentIndex - 1], updatedEducation[currentIndex]] =
                [updatedEducation[currentIndex], updatedEducation[currentIndex - 1]];
            debouncedUpdate(updatedEducation);
            saveToBackend(updatedEducation);
        }
    };

    /**
     * Move education entry down
     */
    const moveEducationDown = (id: string) => {
        const currentIndex = educationEntries.findIndex((edu) => edu.id === id);
        if (currentIndex < educationEntries.length - 1) {
            const updatedEducation = [...educationEntries];
            [updatedEducation[currentIndex], updatedEducation[currentIndex + 1]] =
                [updatedEducation[currentIndex + 1], updatedEducation[currentIndex]];
            debouncedUpdate(updatedEducation);
            saveToBackend(updatedEducation);
        }
    };

    const reorderEducation = (oldIndex: number, newIndex: number) => {
        const updatedEducation = arrayMove(educationEntries, oldIndex, newIndex);
        debouncedUpdate(updatedEducation);
        saveToBackend(updatedEducation);
    };

    // Don't render if no education section exists
    if (!educationSection) {
        return null;
    }

    return (
        <div className={className}>
            <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-ink-muted">
                        {educationEntries.length} {educationEntries.length === 1 ? "entry" : "entries"}
                    </p>
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleStartAddEducation}
                        disabled={isAdding}
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" />
                        Add education
                    </Button>
                </div>

                {isAdding && (
                    <NewEducationComposer
                        onCancel={() => setIsAdding(false)}
                        onSubmit={handleConfirmAddEducation}
                    />
                )}

                {/* Education Entries */}
                {educationEntries.length === 0 && !isAdding ? (
                    <SectionEmptyState
                        icon={<GraduationCap className="w-5 h-5" />}
                        title="No education entries added"
                        description="Add your educational background to showcase your qualifications."
                        actionLabel="Add your first education"
                        onAction={handleStartAddEducation}
                    />
                ) : educationEntries.length > 0 ? (
                    <SortableEntryList
                        itemIds={educationEntries.map((edu) => edu.id)}
                        onReorder={reorderEducation}
                    >
                        {educationEntries.map((education, idx) => (
                            <EducationEntry
                                key={education.id}
                                education={education}
                                index={idx}
                                total={educationEntries.length}
                                isEditing={editingEntryId === education.id}
                                onUpdate={updateEducation}
                                onDelete={deleteEducation}
                                onDuplicate={duplicateEducation}
                                onToggleEdit={toggleEditEntry}
                                onMoveUp={moveEducationUp}
                                onMoveDown={moveEducationDown}
                            />
                        ))}
                    </SortableEntryList>
                ) : null}
            </div>
        </div>
    );
};
