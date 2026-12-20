import React, { useState, useCallback, useRef, useEffect } from "react";
import { Button, Input, Modal } from "../UI";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { Skill, SkillCategory } from "../../types/resume.types";
import { frontendResumeToBackendContent as mapResumeToContent } from "../../utils/resumeConverter";
import {
    validateSkillCategory,
    hasValidationErrors,
    checkSkillsATSCompliance,
    SkillsValidationErrors,
    filterSkillSuggestions,
    generateId,
    parseSkillsInput,
    getPopularSkillsForCategory,
    CATEGORY_TEMPLATES
} from "../../utils/skillsValidation";

/**
 * Skills Editor Component Props
 */
export interface SkillsEditorProps {
    className?: string;
}

/**
 * Individual Skill Category Props
 */
export interface SkillCategoryComponentProps {
    category: SkillCategory;
    categoryIndex: number;
    isEditing: boolean;
    onUpdate: (index: number, updates: Partial<SkillCategory>) => void;
    onDelete: (index: number) => void;
    onDuplicate: (index: number) => void;
    onToggleEdit: (index: number) => void;
    onMoveUp: (index: number) => void;
    onMoveDown: (index: number) => void;
}

/**
 * Skill Tag Input Props
 */
export interface SkillTagInputProps {
    skills: Skill[];
    categoryName: string;
    onSkillsUpdate: (skills: Skill[]) => void;
    maxSkills?: number;
    allowLevels?: boolean;
}

/**
 * Skill level options
 */
const SKILL_LEVELS = [
    { value: "beginner", label: "Beginner", color: "bg-canvas text-ink-muted border border-border-ui" },
    { value: "intermediate", label: "Intermediate", color: "bg-surface text-ink border border-border-ui-strong" },
    { value: "advanced", label: "Advanced", color: "bg-success-soft text-success border border-success/20" },
    { value: "expert", label: "Expert", color: "bg-accent-soft text-accent border border-accent-border/50" },
];

/**
 * Map category display name to skill category key
 * Only maps to predefined keys if it's an exact or very close match
 * Otherwise, returns "other" to allow custom categories
 */
// Removed mapCategoryNameToKey and getCategoryDisplayName as they are no longer needed
// We use the category name directly as the category key

/**
 * Skill Tag Input Component
 */
const SkillTagInput: React.FC<SkillTagInputProps> = ({
    skills,
    categoryName,
    onSkillsUpdate,
    maxSkills = 20,
    allowLevels = true,
}) => {
    const [inputValue, setInputValue] = useState("");
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [showBulkInput, setShowBulkInput] = useState(false);
    const [bulkInput, setBulkInput] = useState("");

    const handleInputChange = (value: string) => {
        setInputValue(value);
        if (value.trim()) {
            const existingSkillNames = skills.map(skill => skill.name);
            const filtered = filterSkillSuggestions(value, categoryName, existingSkillNames);
            setSuggestions(filtered);
            setShowSuggestions(filtered.length > 0);
        } else {
            setSuggestions([]);
            setShowSuggestions(false);
        }
    };

    const addSkill = (skillName: string, level: Skill["level"] = "intermediate") => {
        const trimmedName = skillName.trim();
        if (trimmedName && !skills.some(skill => skill.name.toLowerCase() === trimmedName.toLowerCase())) {
            // Use category name directly
            const newSkill: Skill = {
                id: generateId(),
                name: trimmedName,
                category: categoryName,
                level: level,
            };
            onSkillsUpdate([...skills, newSkill]);
        }
        setInputValue("");
        setSuggestions([]);
        setShowSuggestions(false);
    };

    const removeSkill = (skillId: string) => {
        const updatedSkills = skills.filter(skill => skill.id !== skillId);
        onSkillsUpdate(updatedSkills);
    };

    const updateSkillLevel = (skillId: string, level: Skill["level"]) => {
        const updatedSkills = skills.map(skill =>
            skill.id === skillId ? { ...skill, level } : skill
        );
        onSkillsUpdate(updatedSkills);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            if (inputValue.trim()) {
                addSkill(inputValue);
            }
        } else if (e.key === "Backspace" && !inputValue && skills.length > 0) {
            removeSkill(skills[skills.length - 1].id);
        }
    };

    const handleBulkAdd = () => {
        const skillNames = parseSkillsInput(bulkInput);
        const existingNames = skills.map(skill => skill.name.toLowerCase());
        const newSkills = skillNames
            .filter(name => !existingNames.includes(name.toLowerCase()))
            .map(name => ({
                id: generateId(),
                name,
                category: categoryName,
                level: "intermediate" as const,
            }));

        if (newSkills.length > 0) {
            onSkillsUpdate([...skills, ...newSkills]);
        }

        setBulkInput("");
        setShowBulkInput(false);
    };

    const popularSkills = getPopularSkillsForCategory(categoryName);

    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-border-ui pb-1.5">
                <h5 className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider">Skills</h5>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-ink-muted">
                        {skills.length}/{maxSkills} skills
                    </span>
                    <button
                        type="button"
                        onClick={() => setShowBulkInput(!showBulkInput)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            showBulkInput
                                ? "bg-accent-soft text-accent"
                                : "text-ink-subtle hover:text-ink hover:bg-canvas"
                        }`}
                    >
                        Bulk Add
                    </button>
                </div>
            </div>

            {/* Bulk Input */}
            {showBulkInput && (
                <div className="p-3.5 bg-canvas border border-border-ui rounded-card space-y-3">
                    <Input
                        label="Add Multiple Skills"
                        value={bulkInput}
                        onChange={(e) => setBulkInput(e.target.value)}
                        placeholder="Enter skills separated by commas (e.g., React, Node.js, Python)"
                        helperText="Separate skills with commas"
                    />
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setShowBulkInput(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={handleBulkAdd}
                            disabled={!bulkInput.trim()}
                        >
                            Add Skills
                        </Button>
                    </div>
                </div>
            )}

            {/* Skill Tags */}
            <div className="flex flex-wrap items-center gap-1.5 p-2.5 border border-border-ui-strong rounded-control min-h-[44px] bg-surface focus-within:ring-2 focus-within:ring-accent/25 focus-within:border-accent transition-colors">
                {skills.map((skill) => {
                    const levelInfo = SKILL_LEVELS.find(l => l.value === skill.level) || SKILL_LEVELS[1];
                    return (
                        <div
                            key={skill.id}
                            className={`inline-flex items-center px-2 py-0.5 rounded-control text-xs font-medium ${levelInfo.color} group`}
                        >
                            <span>{skill.name}</span>
                            {allowLevels && (
                                <select
                                    value={skill.level}
                                    onChange={(e) => updateSkillLevel(skill.id, e.target.value as Skill["level"])}
                                    className="ml-1 text-xs bg-transparent border-none outline-none cursor-pointer text-current"
                                    title="Skill level"
                                >
                                    {SKILL_LEVELS.map(level => (
                                        <option key={level.value} value={level.value}>
                                            {level.label}
                                        </option>
                                    ))}
                                </select>
                            )}
                            <button
                                type="button"
                                onClick={() => removeSkill(skill.id)}
                                className="ml-1 text-current hover:text-danger opacity-70 group-hover:opacity-100 transition-colors"
                                title="Remove skill"
                                aria-label={`Remove ${skill.name}`}
                            >
                                ×
                            </button>
                        </div>
                    );
                })}

                {skills.length < maxSkills && (
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => handleInputChange(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onFocus={() => {
                            if (inputValue.trim()) {
                                const existingSkillNames = skills.map(skill => skill.name);
                                const filtered = filterSkillSuggestions(inputValue, categoryName, existingSkillNames);
                                setSuggestions(filtered);
                                setShowSuggestions(filtered.length > 0);
                            }
                        }}
                        onBlur={() => {
                            // Delay hiding suggestions to allow clicking
                            setTimeout(() => setShowSuggestions(false), 200);
                        }}
                        placeholder={skills.length === 0 ? "Add skills (e.g., React, Python)" : "Add more..."}
                        className="flex-1 min-w-[110px] outline-none bg-transparent text-[13px] text-ink placeholder-[#8A95AA]"
                    />
                )}
            </div>

            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
                <div className="relative">
                    <div className="absolute top-0 left-0 right-0 bg-surface border border-border-ui rounded-card shadow-lg z-10 max-h-48 overflow-y-auto py-1">
                        {suggestions.map((suggestion, index) => (
                            <button
                                key={index}
                                type="button"
                                onClick={() => addSkill(suggestion)}
                                className="w-full text-left px-3 py-2 text-[13px] text-ink hover:bg-canvas focus:bg-canvas focus:outline-none transition-colors"
                            >
                                {suggestion}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Popular Skills */}
            {popularSkills.length > 0 && skills.length === 0 && (
                <div className="text-xs">
                    <span className="text-ink-muted font-semibold">Popular {categoryName} skills:</span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {popularSkills.map((skill) => (
                            <button
                                key={skill}
                                type="button"
                                onClick={() => addSkill(skill)}
                                disabled={skills.some(s => s.name.toLowerCase() === skill.toLowerCase()) || skills.length >= maxSkills}
                                className="px-2.5 py-1 text-xs font-medium bg-canvas border border-border-ui text-ink-subtle rounded-control hover:bg-accent-soft hover:text-accent hover:border-accent-border/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {skill}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {skills.length === 0 && (
                <p className="text-xs text-ink-muted text-center py-1.5">
                    No skills added yet. Start typing to add skills or use popular suggestions above.
                </p>
            )}

            {skills.length >= maxSkills && (
                <p className="text-xs text-warning">
                    Maximum {maxSkills} skills reached. Remove some to add more.
                </p>
            )}
        </div>
    );
};

/**
 * Individual Skill Category Component
 */
const SkillCategoryComponent: React.FC<SkillCategoryComponentProps> = ({
    category,
    categoryIndex,
    isEditing,
    onUpdate,
    onDelete,
    onDuplicate,
    onToggleEdit,
    onMoveUp,
    onMoveDown,
}) => {
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [validationErrors, setValidationErrors] = useState<SkillsValidationErrors[string]>({});

    const handleCategoryUpdate = (field: keyof SkillCategory, value: any) => {
        const updatedCategory = { ...category, [field]: value };

        // If category name changed, update all skills' category field
        if (field === 'categoryName') {
            const updatedSkills = category.skills.map(skill => ({
                ...skill,
                category: value
            }));
            onUpdate(categoryIndex, { [field]: value, skills: updatedSkills });
        } else {
            onUpdate(categoryIndex, { [field]: value });
        }

        // Validate the updated category
        const errors = validateSkillCategory(updatedCategory);
        setValidationErrors(errors);
    };

    const handleSkillsUpdate = (skills: Skill[]) => {
        // Ensure all skills have the correct category
        // Ensure all skills have the correct category
        const updatedSkills = skills.map(skill => ({
            ...skill,
            category: category.categoryName
        }));
        handleCategoryUpdate("skills", updatedSkills);
    };

    const handleDeleteConfirm = () => {
        onDelete(categoryIndex);
        setShowDeleteConfirm(false);
    };

    return (
        <div className="bg-surface border border-border-ui rounded-card p-4 space-y-3">
            {/* Category Header */}
            <div className="flex items-start justify-between gap-2">
                <button
                    type="button"
                    onClick={() => onToggleEdit(categoryIndex)}
                    className="flex items-start space-x-2.5 flex-1 min-w-0 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-control"
                >
                    <div className="w-9 h-9 bg-accent-soft text-accent rounded-control flex items-center justify-center flex-shrink-0 mt-0.5">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className="text-[14px] font-semibold text-ink group-hover:text-accent transition-colors truncate">
                            {category.categoryName || "New Category"}
                        </h4>
                        <p className="text-xs text-ink-muted mt-0.5">
                            {category.skills.length} {category.skills.length === 1 ? "skill" : "skills"}
                        </p>
                    </div>
                </button>

                <div className="flex items-center gap-1 flex-shrink-0">
                    {/* Move buttons */}
                    <button
                        type="button"
                        onClick={() => onMoveUp(categoryIndex)}
                        className="p-1.5 text-ink-muted hover:text-ink hover:bg-canvas rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        title="Move up"
                        aria-label="Move up"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        onClick={() => onMoveDown(categoryIndex)}
                        className="p-1.5 text-ink-muted hover:text-ink hover:bg-canvas rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        title="Move down"
                        aria-label="Move down"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>

                    {/* Action buttons */}
                    <button
                        type="button"
                        onClick={() => onToggleEdit(categoryIndex)}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            isEditing
                                ? "bg-accent-soft text-accent"
                                : "text-ink-subtle hover:text-ink hover:bg-canvas"
                        }`}
                    >
                        {isEditing ? "Done" : "Edit"}
                    </button>
                    <button
                        type="button"
                        onClick={() => onDuplicate(categoryIndex)}
                        className="p-1.5 text-ink-muted hover:text-ink hover:bg-canvas rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        title="Duplicate category"
                        aria-label="Duplicate category"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="p-1.5 text-danger hover:bg-danger-soft rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                        title="Delete category"
                        aria-label="Delete category"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Validation Status */}
            {isEditing && (
                <div className="flex flex-wrap gap-1.5">
                    {hasValidationErrors(validationErrors) ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-soft text-danger">
                            ⚠ Issues
                        </span>
                    ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-soft text-success">
                            ✓ Valid
                        </span>
                    )}
                </div>
            )}

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(false)}
                title="Delete Category"
                size="sm"
            >
                <p className="text-[14px] text-ink-muted mb-5">
                    Are you sure you want to delete this skill category and all its skills? This action cannot be undone.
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

            {/* Category Form */}
            {isEditing && (
                <div className="space-y-4 border-t border-border-ui pt-4">
                    <Input
                        label="Category Name"
                        value={category.categoryName}
                        onChange={(e) => handleCategoryUpdate("categoryName", e.target.value)}
                        error={validationErrors.categoryName}
                        required
                        placeholder="e.g., Programming Languages"
                        className="text-sm"
                    />

                    <SkillTagInput
                        skills={category.skills}
                        categoryName={category.categoryName}
                        onSkillsUpdate={handleSkillsUpdate}
                    />

                    {validationErrors.general && (
                        <p className="text-xs text-danger">{validationErrors.general}</p>
                    )}
                </div>
            )}

            {/* Summary View (when not editing) */}
            {!isEditing && (
                <div className="space-y-2 border-t border-border-ui pt-3">
                    {category.skills.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {category.skills.map((skill) => {
                                const levelInfo = SKILL_LEVELS.find(l => l.value === skill.level) || SKILL_LEVELS[1];
                                return (
                                    <span
                                        key={skill.id}
                                        className={`inline-flex items-center px-2 py-0.5 rounded-control text-xs font-medium ${levelInfo.color}`}
                                        title={`${skill.name} - ${levelInfo.label}`}
                                    >
                                        {skill.name}
                                    </span>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="text-xs text-ink-muted italic">No skills added to this category yet.</p>
                    )}
                </div>
            )}
        </div>
    );
};

/**
 * Technical Skills Editor Component
 *
 * Provides comprehensive editing capabilities for technical skills including:
 * - Category-based skill organization
 * - Tag-based skill input with suggestions
 * - Skill level indicators
 * - Category templates for quick setup
 * - Bulk skill input functionality
 * - Real-time validation and ATS compliance
 */
export const SkillsEditor: React.FC<SkillsEditorProps> = ({
    className = "",
}) => {
    const { resume, dispatch } = useResumeContext();
    const [editingCategoryIndex, setEditingCategoryIndex] = useState<number | null>(null);
    const [showTemplates, setShowTemplates] = useState(false);

    // Find the skills section
    const skillsSection = (resume.sections || []).find(
        (section) => section.type === "skills"
    );

    // Convert flat skills array to categorized structure
    const flatSkills = skillsSection?.content
        ? (skillsSection.content as { skills: Skill[] }).skills
        : [];

    const storageKey = `skillCategories_${resume.id}_${skillsSection?.id}`;

    const buildCategoriesFromSkills = useCallback((skillsList: Skill[], key: string): SkillCategory[] => {
        const savedCategories = localStorage.getItem(key);
        if (savedCategories) {
            try {
                const parsed = JSON.parse(savedCategories) as SkillCategory[];
                const savedSkillIds = new Set(parsed.flatMap((cat: SkillCategory) => cat.skills.map(s => s.id)));
                const currentSkillIds = new Set(skillsList.map(s => s.id));

                if (savedSkillIds.size === currentSkillIds.size &&
                    [...savedSkillIds].every(id => currentSkillIds.has(id))) {
                    return parsed;
                }
            } catch (e) {
                console.error('Failed to parse saved categories', e);
            }
        }

        if (skillsList.length > 0) {
            const categoryMap = new Map<string, Skill[]>();

            skillsList.forEach(skill => {
                const categoryName = skill.category || "Other";

                if (!categoryMap.has(categoryName)) {
                    categoryMap.set(categoryName, []);
                }
                categoryMap.get(categoryName)!.push(skill);
            });

            return Array.from(categoryMap.entries()).map(([categoryName, skills]) => ({
                categoryName,
                skills
            }));
        }
        return [];
    }, []);

    const [skillCategories, setSkillCategories] = useState<SkillCategory[]>(() =>
        buildCategoriesFromSkills(flatSkills, storageKey)
    );

    const lastDispatchedSkillsRef = useRef<string>(JSON.stringify(flatSkills));

    // Resync local categories if resume changes or skills are updated externally (e.g. backend load, undo/redo)
    useEffect(() => {
        const serialized = JSON.stringify(flatSkills);
        if (serialized !== lastDispatchedSkillsRef.current) {
            lastDispatchedSkillsRef.current = serialized;
            setSkillCategories(buildCategoriesFromSkills(flatSkills, storageKey));
            setEditingCategoryIndex(null);
        }
    }, [flatSkills, storageKey, buildCategoriesFromSkills]);

    // Ref to store the debounce timer
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const backendSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const pendingLocalFlushRef = useRef<(() => void) | null>(null);
    const pendingBackendFlushRef = useRef<(() => void) | null>(null);

    /**
     * Debounced update function
     */
    const debouncedUpdate = useCallback(
        (updatedCategories: SkillCategory[]) => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            const commit = () => {
                pendingLocalFlushRef.current = null;
                debounceTimerRef.current = null;
                // Convert categories back to flat skills array
                const flatSkills: Skill[] = [];
                const skillToCategoryMap: Record<string, string> = {}; // Map skill ID to category name

                updatedCategories.forEach(category => {
                    category.skills.forEach(skill => {
                        const updatedSkill: Skill = {
                            ...skill,
                            category: category.categoryName,
                        };

                        flatSkills.push(updatedSkill);
                        // Store mapping of skill ID to category name
                        skillToCategoryMap[skill.id] = category.categoryName;
                    });
                });

                if (skillsSection) {
                    lastDispatchedSkillsRef.current = JSON.stringify(flatSkills);
                    dispatch({
                        type: "UPDATE_SECTION",
                        payload: {
                            id: skillsSection.id,
                            updates: {
                                content: {
                                    skills: flatSkills,
                                    skillCategories: skillToCategoryMap // Store skill ID to category name mapping
                                },
                            },
                        },
                    });
                }
            };
            pendingLocalFlushRef.current = commit;
            debounceTimerRef.current = setTimeout(commit, 300);
        },
        [dispatch, skillsSection]
    );

    // Flush pending timers on unmount so navigating away never drops skill edits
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
     * Update skill categories and sync with context
     */
    const updateSkillCategories = (updatedCategories: SkillCategory[]) => {
        setSkillCategories(updatedCategories);

        // Save to localStorage to preserve user's custom category names
        if (skillsSection?.id) {
            localStorage.setItem(storageKey, JSON.stringify(updatedCategories));
        }

        debouncedUpdate(updatedCategories);
    };

    const { updateResume } = useResumeBackend();

    /**
     * Helper to save skills to backend
     */
    const saveToBackend = (categories: SkillCategory[]) => {
        const flatSkills: Skill[] = [];
        categories.forEach(category => {
            category.skills.forEach(skill => {
                const updatedSkill: Skill = {
                    ...skill,
                    category: category.categoryName,
                };
                flatSkills.push(updatedSkill);
            });
        });

        const contentToSave = mapResumeToContent(resume);
        contentToSave.skills = flatSkills;

        updateResume({
            content: contentToSave as any
        });
    };

    /**
     * Add new skill category
     */
    const addCategory = () => {
        const newCategory: SkillCategory = {
            categoryName: "",
            skills: [],
        };

        const updatedCategories = [...skillCategories, newCategory];
        updateSkillCategories(updatedCategories);
        saveToBackend(updatedCategories); // Ensure immediate save
        setEditingCategoryIndex(updatedCategories.length - 1);
    };

    /**
     * Update skill category
     */
    const updateCategory = (index: number, updates: Partial<SkillCategory>) => {
        const updatedCategories = skillCategories.map((category, i) =>
            i === index ? { ...category, ...updates } : category
        );
        updateSkillCategories(updatedCategories);

        // Debounce backend save
        if (backendSaveTimerRef.current) {
            clearTimeout(backendSaveTimerRef.current);
        }
        const commitBackend = () => {
            pendingBackendFlushRef.current = null;
            backendSaveTimerRef.current = null;
            saveToBackend(updatedCategories);
        };
        pendingBackendFlushRef.current = commitBackend;
        backendSaveTimerRef.current = setTimeout(commitBackend, 1000);
    };

    /**
     * Delete skill category
     */
    const deleteCategory = (index: number) => {
        const updatedCategories = skillCategories.filter((_, i) => i !== index);
        updateSkillCategories(updatedCategories);
        saveToBackend(updatedCategories);
        if (editingCategoryIndex === index) {
            setEditingCategoryIndex(null);
        } else if (editingCategoryIndex !== null && editingCategoryIndex > index) {
            setEditingCategoryIndex(editingCategoryIndex - 1);
        }
    };

    /**
     * Duplicate skill category
     */
    const duplicateCategory = (index: number) => {
        const categoryToDuplicate = skillCategories[index];
        if (categoryToDuplicate) {
            const newCategoryName = `${categoryToDuplicate.categoryName} (Copy)`;
            const duplicatedCategory: SkillCategory = {
                ...categoryToDuplicate,
                categoryName: newCategoryName,
                skills: categoryToDuplicate.skills.map(skill => ({
                    ...skill,
                    id: generateId(),
                    category: newCategoryName,
                })),
            };
            const updatedCategories = [...skillCategories, duplicatedCategory];
            updateSkillCategories(updatedCategories);
            saveToBackend(updatedCategories);
            setEditingCategoryIndex(updatedCategories.length - 1);
        }
    };

    const toggleEditCategory = (index: number) => {
        // If we are currently editing this category and toggling it off (saving)
        if (editingCategoryIndex === index) {
            saveToBackend(skillCategories);
        }
        setEditingCategoryIndex(editingCategoryIndex === index ? null : index);
    };

    /**
     * Move category up
     */
    const moveCategoryUp = (index: number) => {
        if (index > 0) {
            const updatedCategories = [...skillCategories];
            [updatedCategories[index - 1], updatedCategories[index]] =
                [updatedCategories[index], updatedCategories[index - 1]];
            updateSkillCategories(updatedCategories);
            saveToBackend(updatedCategories);
            if (editingCategoryIndex === index) {
                setEditingCategoryIndex(index - 1);
            } else if (editingCategoryIndex === index - 1) {
                setEditingCategoryIndex(index);
            }
        }
    };

    /**
     * Move category down
     */
    const moveCategoryDown = (index: number) => {
        if (index < skillCategories.length - 1) {
            const updatedCategories = [...skillCategories];
            [updatedCategories[index], updatedCategories[index + 1]] =
                [updatedCategories[index + 1], updatedCategories[index]];
            updateSkillCategories(updatedCategories);
            saveToBackend(updatedCategories);
            if (editingCategoryIndex === index) {
                setEditingCategoryIndex(index + 1);
            } else if (editingCategoryIndex === index + 1) {
                setEditingCategoryIndex(index);
            }
        }
    };

    /**
     * Apply category template
     */
    const applyTemplate = (templateId: string) => {
        const template = CATEGORY_TEMPLATES[templateId as keyof typeof CATEGORY_TEMPLATES];
        if (template) {
            const newCategories = template.categories.map(cat => {
                return {
                    categoryName: cat.categoryName,
                    skills: cat.skills.map(skillName => ({
                        id: generateId(),
                        name: skillName,
                        category: cat.categoryName,
                        level: "intermediate" as const,
                    })),
                };
            });

            // Merge with existing categories
            const mergedCategories = [...skillCategories];
            newCategories.forEach(newCat => {
                const existingIndex = mergedCategories.findIndex(
                    existing => existing.categoryName.toLowerCase() === newCat.categoryName.toLowerCase()
                );

                if (existingIndex >= 0) {
                    // Merge skills into existing category
                    const existingSkillNames = mergedCategories[existingIndex].skills.map(s => s.name.toLowerCase());
                    const newSkills = newCat.skills
                        .filter(skill => !existingSkillNames.includes(skill.name.toLowerCase()))
                        .map(skill => ({ ...skill, category: newCat.categoryName })); // Ensure category name matches
                    mergedCategories[existingIndex].skills.push(...newSkills);
                } else {
                    // Add new category
                    mergedCategories.push(newCat);
                }
            });

            updateSkillCategories(mergedCategories);
            saveToBackend(mergedCategories);
            setShowTemplates(false);
        }
    };



    // Don't render if no skills section exists
    if (!skillsSection) {
        return null;
    }

    const totalSkills = skillCategories.reduce((total, category) => total + category.skills.length, 0);
    const atsCheck = checkSkillsATSCompliance(skillCategories);

    return (
        <div className={className}>
            <div className="space-y-3">
                {/* Header Section */}
                <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[13px] text-ink-muted">
                            {skillCategories.length} {skillCategories.length === 1 ? "category" : "categories"}, {totalSkills} skills
                        </p>
                        <Button
                            type="button"
                            variant={showTemplates ? "soft" : "secondary"}
                            size="sm"
                            onClick={() => setShowTemplates(!showTemplates)}
                        >
                            Templates
                        </Button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                        {/* ATS Status */}
                        {atsCheck.isCompliant ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-soft text-success">
                                ✓ ATS-Friendly
                            </span>
                        ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-soft text-warning">
                                ⚠ ATS Issues
                            </span>
                        )}

                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={addCategory}
                            leftIcon={
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                            }
                        >
                            Add Category
                        </Button>
                    </div>
                </div>

                {/* Skills Content */}
                <div className="space-y-3">
                    {/* Templates */}
                    {showTemplates && (
                        <div className="bg-canvas border border-border-ui rounded-card p-4 space-y-3">
                            <div>
                                <h4 className="text-[14px] font-semibold text-ink">Category Templates</h4>
                                <p className="text-xs text-ink-muted mt-1">
                                    Choose a template to quickly set up skill categories for your role. Templates will merge with existing skills.
                                </p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {Object.entries(CATEGORY_TEMPLATES).map(([id, template]) => (
                                    <div key={id} className="bg-surface rounded-control p-3.5 border border-border-ui space-y-2">
                                        <div>
                                            <h5 className="font-semibold text-[13px] text-ink">{template.name}</h5>
                                            <p className="text-xs text-ink-muted mt-0.5">{template.description}</p>
                                        </div>
                                        <div className="text-xs text-ink-subtle">
                                            Categories: {template.categories.map(cat => cat.categoryName).join(", ")}
                                        </div>
                                        <Button
                                            type="button"
                                            variant="soft"
                                            size="sm"
                                            onClick={() => applyTemplate(id)}
                                        >
                                            Apply Template
                                        </Button>
                                    </div>
                                ))}
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowTemplates(false)}
                            >
                                Close Templates
                            </Button>
                        </div>
                    )}

                    {/* Skill Categories */}
                    {skillCategories.length === 0 ? (
                        <div className="rounded-card bg-canvas border border-border-ui p-6 text-center space-y-3">
                            <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center mx-auto">
                                <svg
                                    className="w-5 h-5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                                    />
                                </svg>
                            </div>
                            <div>
                                <h4 className="text-[15px] font-semibold text-ink">No skill categories added</h4>
                                <p className="text-[13px] text-ink-muted mt-1">
                                    Organize your technical skills into categories to showcase your expertise effectively.
                                </p>
                            </div>
                            <div className="flex flex-wrap justify-center gap-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => setShowTemplates(true)}
                                >
                                    Use Template
                                </Button>
                                <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    onClick={addCategory}
                                    leftIcon={
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                    }
                                >
                                    Add Your First Category
                                </Button>
                            </div>
                        </div>
                    ) : (
                        skillCategories.map((category, index) => (
                            <SkillCategoryComponent
                                key={index}
                                category={category}
                                categoryIndex={index}
                                isEditing={editingCategoryIndex === index}
                                onUpdate={updateCategory}
                                onDelete={deleteCategory}
                                onDuplicate={duplicateCategory}
                                onToggleEdit={toggleEditCategory}
                                onMoveUp={moveCategoryUp}
                                onMoveDown={moveCategoryDown}
                            />
                        ))
                    )}

                    {/* ATS Issues */}
                    {!atsCheck.isCompliant && atsCheck.issues.length > 0 && (
                        <div className="bg-warning-soft border border-warning/20 rounded-card p-4">
                            <h4 className="text-[13px] font-semibold text-warning mb-2">ATS Compliance Issues</h4>
                            <ul className="text-xs text-warning space-y-1">
                                {atsCheck.issues.map((issue, index) => (
                                    <li key={index} className="flex items-start">
                                        <span className="text-warning mr-2">•</span>
                                        <span>{issue}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* ATS Suggestions */}
                    {atsCheck.suggestions.length > 0 && (
                        <div className="bg-accent-soft border border-accent-border/40 rounded-card p-4">
                            <h4 className="text-[13px] font-semibold text-accent mb-2">Suggestions</h4>
                            <ul className="text-xs text-ink-subtle space-y-1">
                                {atsCheck.suggestions.map((suggestion, index) => (
                                    <li key={index} className="flex items-start">
                                        <span className="text-accent mr-2">•</span>
                                        <span>{suggestion}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SkillsEditor;