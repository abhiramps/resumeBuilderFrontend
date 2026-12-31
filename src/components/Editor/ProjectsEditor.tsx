import React, { useState, useCallback, useRef, useEffect } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { FolderKanban, Plus } from "lucide-react";
import { Button, Input, Select, Textarea, Modal } from "../UI";
import { SectionEntryCard } from "./SectionEntryCard";
import { SectionEmptyState } from "./SectionEmptyState";
import { SortableEntryList } from "./SortableEntryList";
import { SectionNewEntryComposer } from "./SectionNewEntryComposer";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { Project } from "../../types/resume.types";
import { frontendResumeToBackendContent as mapResumeToContent } from "../../utils/resumeConverter";
import {
    validateProject,
    hasValidationErrors,
    checkATSCompliance,
    ProjectValidationErrors,
    TECH_STACK_SUGGESTIONS,
    filterTechStackSuggestions
} from "../../utils/projectValidation";

/**
 * Projects Editor Component Props
 */
export interface ProjectsEditorProps {
    className?: string;
}

/**
 * Individual Project Entry Props
 */
export interface ProjectEntryProps {
    project: Project;
    index: number;
    total: number;
    isEditing: boolean;
    onUpdate: (id: string, updates: Partial<Project>) => void;
    onDelete: (id: string) => void;
    onDuplicate: (id: string) => void;
    onToggleEdit: (id: string) => void;
    onMoveUp: (id: string) => void;
    onMoveDown: (id: string) => void;
}

/**
 * Tech Stack Manager Props
 */
export interface TechStackManagerProps {
    techStack: string[];
    onUpdate: (techStack: string[]) => void;
    maxTags?: number;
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
 * Generate year options (current year + 1 down to 2000)
 */
const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear + 1; year >= 2000; year--) {
        years.push({ value: year.toString(), label: year.toString() });
    }
    return years;
};

const YEAR_OPTIONS = generateYearOptions();

/**
 * Tech Stack Manager Component
 */
const TechStackManager: React.FC<TechStackManagerProps> = ({
    techStack,
    onUpdate,
    maxTags = 15,
}) => {
    const [inputValue, setInputValue] = useState("");
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);

    const handleInputChange = (value: string) => {
        setInputValue(value);
        if (value.trim()) {
            const filtered = filterTechStackSuggestions(value, techStack);
            setSuggestions(filtered);
            setShowSuggestions(filtered.length > 0);
        } else {
            setSuggestions([]);
            setShowSuggestions(false);
        }
    };

    const addTech = (tech: string) => {
        const trimmedTech = tech.trim();
        if (trimmedTech && !techStack.some(existing => existing.toLowerCase() === trimmedTech.toLowerCase())) {
            onUpdate([...techStack, trimmedTech]);
        }
        setInputValue("");
        setSuggestions([]);
        setShowSuggestions(false);
    };

    const removeTech = (index: number) => {
        const updated = techStack.filter((_, i) => i !== index);
        onUpdate(updated);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            if (inputValue.trim()) {
                addTech(inputValue);
            }
        } else if (e.key === "Backspace" && !inputValue && techStack.length > 0) {
            removeTech(techStack.length - 1);
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-border-ui pb-1.5">
                <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider">Tech Stack</h5>
                <span className="text-xs text-ink-muted">
                    {techStack.length}/{maxTags} technologies
                </span>
            </div>

            {/* Tech Stack Tags */}
            <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2 border border-border-ui-strong rounded-control min-h-[40px] bg-surface focus-within:ring-2 focus-within:ring-accent/25 focus-within:border-accent transition-colors">
                {techStack.map((tech, index) => (
                    <span
                        key={index}
                        className="inline-flex items-center gap-0.5 pl-2.5 pr-1 py-0.5 rounded-control text-xs font-medium bg-accent-soft text-accent border border-accent-border/40"
                    >
                        {tech}
                        <button
                            type="button"
                            onClick={() => removeTech(index)}
                            aria-label={`Remove ${tech}`}
                            className="min-w-[26px] min-h-[26px] inline-flex items-center justify-center text-accent/70 hover:text-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent rounded"
                        >
                            ×
                        </button>
                    </span>
                ))}

                {techStack.length < maxTags && (
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => handleInputChange(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onFocus={() => {
                            if (inputValue.trim()) {
                                const filtered = filterTechStackSuggestions(inputValue, techStack);
                                setSuggestions(filtered);
                                setShowSuggestions(filtered.length > 0);
                            }
                        }}
                        onBlur={() => {
                            // Delay hiding suggestions to allow clicking
                            setTimeout(() => setShowSuggestions(false), 200);
                        }}
                        placeholder={techStack.length === 0 ? "Add technologies (e.g., React, Node.js)" : "Add more..."}
                        className="flex-1 min-w-[100px] outline-none bg-transparent text-[16px] sm:text-xs text-ink placeholder:text-ink-muted"
                    />
                )}
            </div>

            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
                <div className="relative">
                    <div className="absolute top-0 left-0 right-0 bg-surface border border-border-ui rounded-card shadow-lg z-20 max-h-48 overflow-y-auto py-1">
                        {suggestions.map((suggestion, index) => (
                            <button
                                key={index}
                                type="button"
                                onClick={() => addTech(suggestion)}
                                className="w-full text-left px-3 py-2 text-sm text-ink hover:bg-canvas focus:bg-canvas focus:outline-none transition-colors"
                            >
                                {suggestion}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Tech Stack Categories for Reference */}
            <div className="text-xs text-ink-muted">
                <details className="cursor-pointer">
                    <summary className="hover:text-ink font-medium transition-colors">Browse by category</summary>
                    <div className="mt-2 space-y-2.5 p-3 rounded-card bg-canvas border border-border-ui">
                        {Object.entries(TECH_STACK_SUGGESTIONS).map(([category, techs]) => (
                            <div key={category}>
                                <span className="font-semibold text-ink-subtle capitalize">{category}:</span>
                                <div className="flex flex-wrap gap-1.5 mt-1">
                                    {techs.slice(0, 8).map((tech) => (
                                        <button
                                            key={tech}
                                            type="button"
                                            onClick={() => addTech(tech)}
                                            disabled={techStack.includes(tech) || techStack.length >= maxTags}
                                            className="px-2 py-1 text-xs font-medium bg-surface text-ink-subtle border border-border-ui rounded-control hover:bg-accent-soft hover:text-accent hover:border-accent-border/40 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            {tech}
                                        </button>
                                    ))}
                                    {techs.length > 8 && (
                                        <span className="text-ink-muted text-xs self-center">+{techs.length - 8} more</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </details>
            </div>

            {techStack.length === 0 && (
                <p className="text-xs text-ink-muted text-center py-1.5">
                    No technologies added yet. Start typing to add technologies.
                </p>
            )}

            {techStack.length >= maxTags && (
                <p className="text-xs text-warning font-medium">
                    Maximum {maxTags} technologies reached. Remove some to add more.
                </p>
            )}
        </div>
    );
};

/**
 * Bullet Point Manager Props
 */
export interface BulletPointManagerProps {
    bulletPoints: string[];
    onUpdate: (bulletPoints: string[]) => void;
    maxPoints?: number;
}

/**
 * Bullet Point Manager Component
 */
const BulletPointManager: React.FC<BulletPointManagerProps> = ({
    bulletPoints,
    onUpdate,
    maxPoints = 10,
}) => {
    const addBulletPoint = () => {
        if (bulletPoints.length < maxPoints) {
            onUpdate([...bulletPoints, ""]);
        }
    };

    const updateBulletPoint = (index: number, value: string) => {
        const updated = [...bulletPoints];
        updated[index] = value;
        onUpdate(updated);
    };

    const removeBulletPoint = (index: number) => {
        const updated = bulletPoints.filter((_, i) => i !== index);
        onUpdate(updated);
    };

    const moveBulletPoint = (index: number, direction: "up" | "down") => {
        if (
            (direction === "up" && index === 0) ||
            (direction === "down" && index === bulletPoints.length - 1)
        ) {
            return;
        }

        const updated = [...bulletPoints];
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
        onUpdate(updated);
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-border-ui pb-1.5">
                <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider">Key Achievements</h5>
                <button
                    type="button"
                    onClick={addBulletPoint}
                    disabled={bulletPoints.length >= maxPoints}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent/15 rounded-control transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Point
                </button>
            </div>

            {bulletPoints.map((point, index) => (
                <div key={index} className="flex items-start gap-1.5">
                    <div className="flex flex-col gap-1 mt-1">
                        <button
                            type="button"
                            onClick={() => moveBulletPoint(index, "up")}
                            disabled={index === 0}
                            className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas rounded-control disabled:opacity-30 transition-colors"
                            title="Move up"
                            aria-label="Move bullet point up"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            onClick={() => moveBulletPoint(index, "down")}
                            disabled={index === bulletPoints.length - 1}
                            className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas rounded-control disabled:opacity-30 transition-colors"
                            title="Move down"
                            aria-label="Move bullet point down"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                    </div>

                    <div className="flex-1 min-w-0">
                        <Textarea
                            value={point}
                            onChange={(e) => updateBulletPoint(index, e.target.value)}
                            placeholder="Describe a key achievement or responsibility..."
                            rows={2}
                            maxLength={200}
                            showCharCount
                            className="text-xs"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => removeBulletPoint(index)}
                        className="w-9 h-9 flex items-center justify-center text-danger hover:bg-danger-soft rounded-control mt-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent flex-shrink-0"
                        title="Remove bullet point"
                        aria-label="Remove bullet point"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
            ))}

            {bulletPoints.length === 0 && (
                <div className="text-center py-4 px-3 text-ink-muted text-xs bg-canvas border border-dashed border-border-ui-strong rounded-card">
                    No achievements added yet. Click "Add Point" to add bullet points.
                </div>
            )}

            {bulletPoints.length >= maxPoints && (
                <p className="text-xs text-ink-muted">
                    Maximum {maxPoints} bullet points reached.
                </p>
            )}
        </div>
    );
};

/**
 * Individual Project Entry Component
 */
const ProjectEntry: React.FC<ProjectEntryProps> = ({
    project,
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
    const [validationErrors, setValidationErrors] = useState<ProjectValidationErrors>({});

    // Local state for immediate UI updates
    const [localProject, setLocalProject] = useState(project);
    const localProjectRef = useRef(project);
    const pendingUpdatesRef = useRef<Partial<Project>>({});
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Track date selections separately for better UX
    const [startMonth, setStartMonth] = useState<string | undefined>(undefined);
    const [startYear, setStartYear] = useState<string | undefined>(undefined);
    const [endMonth, setEndMonth] = useState<string | undefined>(undefined);
    const [endYear, setEndYear] = useState<string | undefined>(undefined);

    // Update local state when prop changes externally (e.g., switching entries, canvas edit, or undo/redo)
    useEffect(() => {
        if (Object.keys(pendingUpdatesRef.current).length > 0 && localProjectRef.current.id === project.id) {
            return;
        }
        setLocalProject(project);
        localProjectRef.current = project;
        pendingUpdatesRef.current = {};
        // Parse and set date selections
        const [sYear, sMonth] = project.startDate ? project.startDate.split("-") : [undefined, undefined];
        const [eYear, eMonth] = project.endDate ? project.endDate.split("-") : [undefined, undefined];
        setStartMonth(sMonth);
        setStartYear(sYear);
        setEndMonth(eMonth);
        setEndYear(eYear);
    }, [project]);

    const flushPendingUpdatesRef = useRef<() => void>(() => {});

    const flushPendingUpdates = useCallback(() => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }
        const updates = pendingUpdatesRef.current;
        if (Object.keys(updates).length > 0) {
            pendingUpdatesRef.current = {};
            onUpdate(project.id, updates);
        }
    }, [project.id, onUpdate]);

    flushPendingUpdatesRef.current = flushPendingUpdates;

    // Flush pending edits on unmount so navigating sections never loses changes
    useEffect(() => {
        return () => {
            flushPendingUpdatesRef.current();
        };
    }, []);

    const handleFieldUpdate = (field: keyof Project, value: any) => {
        // Update local state immediately for instant UI feedback
        const updatedProject = { ...localProjectRef.current, [field]: value };
        localProjectRef.current = updatedProject;
        setLocalProject(updatedProject);
        pendingUpdatesRef.current = { ...pendingUpdatesRef.current, [field]: value };

        // Validate the updated project
        const errors = validateProject(updatedProject);
        setValidationErrors(errors);

        // Debounce the parent update without dropping earlier field edits
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
            const updates = pendingUpdatesRef.current;
            pendingUpdatesRef.current = {};
            debounceTimerRef.current = null;
            if (Object.keys(updates).length > 0) {
                onUpdate(project.id, updates);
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
            } else if (!finalMonth && !finalYear) {
                handleFieldUpdate(field, "");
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
            } else if (!finalMonth && !finalYear) {
                handleFieldUpdate(field, "");
            }
        }
    };

    const handleCurrentToggle = (current: boolean) => {
        const nextEndDate = current ? "" : localProjectRef.current.endDate;
        if (current) {
            setEndMonth(undefined);
            setEndYear(undefined);
        }
        const updated = { ...localProjectRef.current, current, endDate: nextEndDate };
        localProjectRef.current = updated;
        setLocalProject(updated);
        pendingUpdatesRef.current = { ...pendingUpdatesRef.current, current, endDate: nextEndDate };

        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
            const updates = pendingUpdatesRef.current;
            pendingUpdatesRef.current = {};
            debounceTimerRef.current = null;
            if (Object.keys(updates).length > 0) {
                onUpdate(project.id, updates);
            }
        }, 300);
    };

    // Use the separate state variables for display
    const startDate = { month: startMonth, year: startYear };
    const endDate = { month: endMonth, year: endYear };

    const handleDeleteConfirm = () => {
        onDelete(project.id);
        setShowDeleteConfirm(false);
    };

    const techPreview =
        (project.techStack || []).length > 0
            ? `${(project.techStack || []).slice(0, 3).join(", ")}${
                  (project.techStack || []).length > 3
                      ? ` +${(project.techStack || []).length - 3} more`
                      : ""
              }`
            : undefined;

    return (
        <SectionEntryCard
            sortableId={project.id}
            icon={<FolderKanban className="w-4 h-4" />}
            title={project.name || "New project"}
            subtitle={techPreview}
            isEditing={isEditing}
            index={index}
            total={total}
            onToggleEdit={() => {
                if (isEditing) {
                    flushPendingUpdates();
                }
                onToggleEdit(project.id);
            }}
            onMoveUp={() => onMoveUp(project.id)}
            onMoveDown={() => onMoveDown(project.id)}
            onDuplicate={() => onDuplicate(project.id)}
            onDeleteRequest={() => setShowDeleteConfirm(true)}
            badges={
                isEditing ? (
                    <div className="flex flex-wrap gap-1.5">
                        {hasValidationErrors(validationErrors) ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-danger-soft text-danger">
                                ⚠ Validation issues
                            </span>
                        ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-success-soft text-success">
                                ✓ Valid
                            </span>
                        )}
                        {(() => {
                            const atsCheck = checkATSCompliance(project);
                            return atsCheck.isCompliant ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-soft text-accent">
                                    ✓ ATS-friendly
                                </span>
                            ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-warning-soft text-warning">
                                    ⚠ ATS issues
                                </span>
                            );
                        })()}
                    </div>
                ) : undefined
            }
            modal={
                <Modal
                    isOpen={showDeleteConfirm}
                    onClose={() => setShowDeleteConfirm(false)}
                    title="Delete project"
                    size="sm"
                >
                    <p className="text-[14px] text-ink-muted mb-5">
                        Are you sure you want to delete this project? This action cannot be undone.
                    </p>
                    <div className="flex justify-end gap-3">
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
                    {/* Basic Information */}
                    <div className="space-y-3">
                        <Input
                            label="Project Name"
                            value={localProject.name}
                            onChange={(e) => handleFieldUpdate("name", e.target.value)}
                            error={validationErrors.name}
                            required
                            placeholder="e.g., E-commerce Platform"
                            className="text-sm"
                        />

                        <Textarea
                            label="Project Description"
                            value={localProject.description}
                            onChange={(e) => handleFieldUpdate("description", e.target.value)}
                            error={validationErrors.description}
                            placeholder="Brief description of your project and its key features..."
                            rows={3}
                            maxLength={300}
                            showCharCount
                            className="text-sm"
                        />
                    </div>

                    {/* Tech Stack */}
                    <TechStackManager
                        techStack={localProject.techStack || []}
                        onUpdate={(techStack) => handleFieldUpdate("techStack", techStack)}
                    />
                    {validationErrors.techStack && (
                        <p className="text-xs text-danger">{validationErrors.techStack}</p>
                    )}

                    {/* Achievements */}
                    <BulletPointManager
                        bulletPoints={localProject.achievements || []}
                        onUpdate={(achievements) => handleFieldUpdate("achievements", achievements)}
                    />

                    {/* Project Links */}
                    <div className="grid grid-cols-1 gap-3">
                        <Input
                            label="Project URL (Optional)"
                            type="url"
                            value={localProject.url || ""}
                            onChange={(e) => handleFieldUpdate("url", e.target.value)}
                            error={validationErrors.url}
                            placeholder="https://your-project.com"
                            helperText="Link to live demo"
                            className="text-sm"
                        />
                        <Input
                            label="GitHub Repository (Optional)"
                            type="url"
                            value={localProject.githubUrl || ""}
                            onChange={(e) => handleFieldUpdate("githubUrl", e.target.value)}
                            error={validationErrors.githubUrl}
                            placeholder="https://github.com/..."
                            helperText="Link to repository"
                            className="text-sm"
                        />
                    </div>

                    {/* Date Range */}
                    <div className="space-y-2.5">
                        <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider border-b border-border-ui pb-1.5">Project Timeline (Optional)</h5>
                        {validationErrors.dateRange && (
                            <p className="text-xs text-danger">{validationErrors.dateRange}</p>
                        )}

                        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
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

                            {!localProject.current && (
                                <>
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
                                </>
                            )}
                        </div>

                        <label className="inline-flex items-center gap-2 text-[13px] text-ink-muted cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={localProject.current}
                                onChange={(e) => handleCurrentToggle(e.target.checked)}
                                className="w-4 h-4 rounded border-border-ui-strong text-accent focus:ring-accent"
                            />
                            <span>This is an ongoing project</span>
                        </label>
                    </div>
                </>
            }
            summaryContent={
                (project.description ||
                    (project.achievements || []).length > 0 ||
                    (project.techStack || []).length > 0 ||
                    project.url ||
                    project.githubUrl ||
                    project.startDate) ? (
                    <>
                        {project.description && (
                            <p className="text-[13px] text-ink-muted leading-relaxed">{project.description}</p>
                        )}

                        {(project.achievements || []).length > 0 && (
                            <div>
                                <h5 className="text-xs font-semibold text-ink-subtle mb-1.5">Key achievements</h5>
                                <ul className="space-y-1">
                                    {(project.achievements || []).slice(0, 3).map((achievement, idx) => (
                                        <li key={idx} className="text-xs text-ink-muted flex items-start">
                                            <span className="text-accent mr-1.5 flex-shrink-0">•</span>
                                            <span className="leading-relaxed">{achievement}</span>
                                        </li>
                                    ))}
                                    {(project.achievements || []).length > 3 && (
                                        <li className="text-xs text-ink-muted italic ml-3">
                                            +{(project.achievements || []).length - 3} more achievements
                                        </li>
                                    )}
                                </ul>
                            </div>
                        )}

                        {(project.techStack || []).length > 0 && (
                            <div>
                                <h5 className="text-xs font-semibold text-ink-subtle mb-1.5">Technologies</h5>
                                <div className="flex flex-wrap gap-1.5">
                                    {(project.techStack || []).map((tech, idx) => (
                                        <span
                                            key={idx}
                                            className="inline-flex items-center px-2 py-0.5 rounded-control text-xs font-medium bg-accent-soft text-accent"
                                        >
                                            {tech}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {(project.url || project.githubUrl) && (
                            <div className="flex gap-3 text-xs">
                                {project.url && (
                                    <a
                                        href={project.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-accent hover:text-accent-hover hover:underline font-medium flex items-center"
                                    >
                                        Live demo
                                    </a>
                                )}
                                {project.githubUrl && (
                                    <a
                                        href={project.githubUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-ink-subtle hover:text-ink hover:underline font-medium flex items-center"
                                    >
                                        GitHub
                                    </a>
                                )}
                            </div>
                        )}

                        {project.startDate && (() => {
                            const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                            const fmt = (raw?: string) => {
                                if (!raw) return '';
                                const m = raw.trim().match(/^(\d{4})(?:-(\d{1,2}))?/);
                                if (!m) return raw;
                                const monthIdx = m[2] ? parseInt(m[2], 10) - 1 : -1;
                                return monthIdx >= 0 && monthIdx < 12 ? `${MONTHS[monthIdx]} ${m[1]}` : m[1];
                            };
                            return (
                                <div className="text-xs text-ink-muted">
                                    {fmt(project.startDate)}
                                    {" - "}
                                    {project.current
                                        ? "Present"
                                        : project.endDate
                                            ? fmt(project.endDate)
                                            : "Present"}
                                </div>
                            );
                        })()}
                    </>
                ) : undefined
            }
        />
    );
};

/**
 * Projects Section Editor Component
 *
 * Provides comprehensive editing capabilities for project entries including:
 * - Add/remove/duplicate project entries
 * - Reorder projects with move up/down buttons
 * - Comprehensive form fields with validation
 * - Tech stack management with suggestions
 * - URL validation for project and GitHub links
 * - Collapsible entries for space efficiency
 * - Real-time auto-save integration
 */
interface NewProjectComposerProps {
    onCancel: () => void;
    onSubmit: (project: Project) => void;
}

const NewProjectComposer: React.FC<NewProjectComposerProps> = ({
    onCancel,
    onSubmit,
}) => {
    const [draft, setDraft] = useState<Project>({
        id: "",
        name: "",
        description: "",
        techStack: [],
        achievements: [],
        startDate: "",
        endDate: "",
        current: false,
        url: "",
        githubUrl: "",
    });
    const [startMonth, setStartMonth] = useState<string | undefined>(undefined);
    const [startYear, setStartYear] = useState<string | undefined>(undefined);
    const [endMonth, setEndMonth] = useState<string | undefined>(undefined);
    const [endYear, setEndYear] = useState<string | undefined>(undefined);
    const [validationErrors, setValidationErrors] = useState<ProjectValidationErrors>({});

    const updateDraft = (field: keyof Project, value: any) => {
        const next = { ...draft, [field]: value };
        setDraft(next);
        setValidationErrors(validateProject(next));
    };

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
            updateDraft(field, m && y ? `${y}-${m}` : "");
        } else {
            if (month !== undefined) setEndMonth(month);
            if (year !== undefined) setEndYear(year);
            const m = month !== undefined ? month : endMonth;
            const y = year !== undefined ? year : endYear;
            updateDraft(field, m && y ? `${y}-${m}` : "");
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
            icon={<FolderKanban className="w-4 h-4" />}
            title="New project"
            submitLabel="Add project"
            submitDisabled={!draft.name.trim() && !draft.description.trim()}
            onCancel={onCancel}
            onSubmit={handleSubmit}
        >
            <div className="space-y-3">
                <Input
                    label="Project Name"
                    value={draft.name}
                    onChange={(e) => updateDraft("name", e.target.value)}
                    error={validationErrors.name}
                    required
                    placeholder="e.g., E-commerce Platform"
                    className="text-sm"
                />

                <Textarea
                    label="Project Description"
                    value={draft.description}
                    onChange={(e) => updateDraft("description", e.target.value)}
                    error={validationErrors.description}
                    placeholder="Brief description of your project and its key features..."
                    rows={3}
                    maxLength={300}
                    showCharCount
                    className="text-sm"
                />
            </div>

            <TechStackManager
                techStack={draft.techStack || []}
                onUpdate={(techStack) => updateDraft("techStack", techStack)}
            />
            {validationErrors.techStack && (
                <p className="text-xs text-danger">{validationErrors.techStack}</p>
            )}

            <BulletPointManager
                bulletPoints={draft.achievements || []}
                onUpdate={(achievements) => updateDraft("achievements", achievements)}
            />

            <div className="grid grid-cols-1 gap-3">
                <Input
                    label="Project URL (Optional)"
                    type="url"
                    value={draft.url || ""}
                    onChange={(e) => updateDraft("url", e.target.value)}
                    error={validationErrors.url}
                    placeholder="https://your-project.com"
                    helperText="Link to live demo"
                    className="text-sm"
                />
                <Input
                    label="GitHub Repository (Optional)"
                    type="url"
                    value={draft.githubUrl || ""}
                    onChange={(e) => updateDraft("githubUrl", e.target.value)}
                    error={validationErrors.githubUrl}
                    placeholder="https://github.com/..."
                    helperText="Link to repository"
                    className="text-sm"
                />
            </div>

            <div className="space-y-2.5">
                <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider border-b border-border-ui pb-1.5">
                    Project Timeline (Optional)
                </h5>
                {validationErrors.dateRange && (
                    <p className="text-xs text-danger">{validationErrors.dateRange}</p>
                )}

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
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

                    {!draft.current && (
                        <>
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
                        </>
                    )}
                </div>

                <label className="inline-flex items-center gap-2 text-[13px] text-ink-muted cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={draft.current}
                        onChange={(e) => {
                            const checked = e.target.checked;
                            if (checked) {
                                setEndMonth(undefined);
                                setEndYear(undefined);
                            }
                            setDraft((prev) => ({
                                ...prev,
                                current: checked,
                                endDate: checked ? "" : prev.endDate,
                            }));
                        }}
                        className="w-4 h-4 rounded border-border-ui-strong text-accent focus:ring-accent"
                    />
                    <span>This is an ongoing project</span>
                </label>
            </div>
        </SectionNewEntryComposer>
    );
};

export const ProjectsEditor: React.FC<ProjectsEditorProps> = ({
    className = "",
}) => {
    const { resume, dispatch } = useResumeContext();
    const { updateResume } = useResumeBackend();
    const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
    const [isAdding, setIsAdding] = useState(false);

    // Find the projects section
    const projectsSection = (resume.sections || []).find(
        (section) => section.type === "projects"
    );

    const projects = projectsSection?.content
        ? (projectsSection.content as { projects: Project[] }).projects
        : [];

    /**
     * Generate unique ID for new entries
     */
    const generateId = (): string => {
        return Math.random().toString(36).substr(2, 9);
    };

    // Ref to store the debounce timer & pending flush
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pendingFlushRef = useRef<(() => void) | null>(null);

    /**
     * Debounced update function
     */
    const debouncedUpdate = useCallback(
        (updatedProjects: Project[]) => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            const commit = () => {
                pendingFlushRef.current = null;
                debounceTimerRef.current = null;
                if (projectsSection) {
                    dispatch({
                        type: "UPDATE_SECTION",
                        payload: {
                            id: projectsSection.id,
                            updates: {
                                content: { projects: updatedProjects },
                            },
                        },
                    });
                }
            };
            pendingFlushRef.current = commit;
            debounceTimerRef.current = setTimeout(commit, 300);
        },
        [dispatch, projectsSection]
    );

    // Flush pending edits on unmount so switching sections never loses changes
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
                debounceTimerRef.current = null;
                pendingFlushRef.current?.();
            }
        };
    }, []);

    /**
     * Helper to save projects to backend
     */
    const saveToBackend = (updatedProjects: Project[]) => {
        const contentToSave = mapResumeToContent(resume);
        contentToSave.projects = updatedProjects;

        Promise.resolve(
            updateResume({
                content: contentToSave as any
            })
        ).catch(() => {});
    };

    /**
     * Add new project entry
     */
    const handleStartAddProject = () => {
        setEditingProjectId(null);
        setIsAdding(true);
    };

    const handleConfirmAddProject = (newProject: Project) => {
        const updatedProjects = [...projects, newProject];
        if (projectsSection) {
            dispatch({
                type: "UPDATE_SECTION",
                payload: {
                    id: projectsSection.id,
                    updates: { content: { projects: updatedProjects } },
                },
            });
        }
        saveToBackend(updatedProjects);
        setIsAdding(false);
    };

    /**
     * Update project entry
     */
    const updateProject = (id: string, updates: Partial<Project>) => {
        const updatedProjects = projects.map((proj) =>
            proj.id === id ? { ...proj, ...updates } : proj
        );
        debouncedUpdate(updatedProjects);
        saveToBackend(updatedProjects);
    };

    /**
     * Delete project entry
     */
    const deleteProject = (id: string) => {
        const updatedProjects = projects.filter((proj) => proj.id !== id);
        debouncedUpdate(updatedProjects);
        saveToBackend(updatedProjects);
        if (editingProjectId === id) {
            setEditingProjectId(null);
        }
    };

    /**
     * Duplicate project entry
     */
    const duplicateProject = (id: string) => {
        const projectToDuplicate = projects.find((proj) => proj.id === id);
        if (projectToDuplicate) {
            const duplicatedProject: Project = {
                ...projectToDuplicate,
                id: generateId(),
                name: `${projectToDuplicate.name} (Copy)`,
            };
            const updatedProjects = [...projects, duplicatedProject];
            debouncedUpdate(updatedProjects);
            saveToBackend(updatedProjects);
            setEditingProjectId(duplicatedProject.id);
        }
    };

    /**
     * Toggle edit mode for project
     */
    const toggleEditProject = (id: string) => {
        if (editingProjectId === id) {
            saveToBackend(projects);
        }
        setEditingProjectId(editingProjectId === id ? null : id);
    };

    /**
     * Move project up
     */
    const moveProjectUp = (id: string) => {
        const currentIndex = projects.findIndex((proj) => proj.id === id);
        if (currentIndex > 0) {
            const updatedProjects = [...projects];
            [updatedProjects[currentIndex - 1], updatedProjects[currentIndex]] =
                [updatedProjects[currentIndex], updatedProjects[currentIndex - 1]];
            debouncedUpdate(updatedProjects);
            saveToBackend(updatedProjects);
        }
    };

    /**
     * Move project down
     */
    const moveProjectDown = (id: string) => {
        const currentIndex = projects.findIndex((proj) => proj.id === id);
        if (currentIndex < projects.length - 1) {
            const updatedProjects = [...projects];
            [updatedProjects[currentIndex], updatedProjects[currentIndex + 1]] =
                [updatedProjects[currentIndex + 1], updatedProjects[currentIndex]];
            debouncedUpdate(updatedProjects);
            saveToBackend(updatedProjects);
        }
    };

    const reorderProjects = (oldIndex: number, newIndex: number) => {
        const updatedProjects = arrayMove(projects, oldIndex, newIndex);
        debouncedUpdate(updatedProjects);
        saveToBackend(updatedProjects);
    };



    // Don't render if no projects section exists
    if (!projectsSection) {
        return null;
    }

    return (
        <div className={className}>
            <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                    <p className="text-[13px] font-medium text-ink-muted">
                        {projects.length} {projects.length === 1 ? "project" : "projects"}
                    </p>
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleStartAddProject}
                        disabled={isAdding}
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" />
                        Add project
                    </Button>
                </div>

                {isAdding && (
                    <NewProjectComposer
                        onCancel={() => setIsAdding(false)}
                        onSubmit={handleConfirmAddProject}
                    />
                )}

                {/* Project Entries */}
                {projects.length === 0 && !isAdding ? (
                    <SectionEmptyState
                        icon={<FolderKanban className="w-5 h-5" />}
                        title="No projects added yet"
                        description="Add your projects to showcase your technical skills and impact."
                        actionLabel="Add your first project"
                        onAction={handleStartAddProject}
                    />
                ) : projects.length > 0 ? (
                    <SortableEntryList
                        itemIds={projects.map((p) => p.id)}
                        onReorder={reorderProjects}
                    >
                        {projects.map((project, idx) => (
                            <ProjectEntry
                                key={project.id}
                                project={project}
                                index={idx}
                                total={projects.length}
                                isEditing={editingProjectId === project.id}
                                onUpdate={updateProject}
                                onDelete={deleteProject}
                                onDuplicate={duplicateProject}
                                onToggleEdit={toggleEditProject}
                                onMoveUp={moveProjectUp}
                                onMoveDown={moveProjectDown}
                            />
                        ))}
                    </SortableEntryList>
                ) : null}
            </div>
        </div>
    );
};

export default ProjectsEditor;