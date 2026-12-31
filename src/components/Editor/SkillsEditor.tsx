import React, { useState, useCallback, useRef, useEffect } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { Tag, Plus } from "lucide-react";
import { Button, Input, Modal } from "../UI";
import { SectionEntryCard } from "./SectionEntryCard";
import { SectionEmptyState } from "./SectionEmptyState";
import { SortableEntryList } from "./SortableEntryList";
import { SectionNewEntryComposer } from "./SectionNewEntryComposer";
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
    sortableId: string;
    category: SkillCategory;
    categoryIndex: number;
    total: number;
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
                            className={`inline-flex items-center pl-2.5 pr-1 py-1 rounded-control text-xs font-medium ${levelInfo.color} group`}
                        >
                            <span>{skill.name}</span>
                            {allowLevels && (
                                <select
                                    value={skill.level}
                                    onChange={(e) => updateSkillLevel(skill.id, e.target.value as Skill["level"])}
                                    aria-label={`${skill.name} skill level`}
                                    className="ml-1 appearance-none text-[16px] sm:text-[12px] bg-transparent border-none pl-1 pr-3 py-0.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer text-current"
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
                                className="ml-0.5 min-w-[26px] min-h-[26px] inline-flex items-center justify-center rounded text-current hover:text-danger opacity-75 group-hover:opacity-100 transition-colors"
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
                        onBlur={() => setShowSuggestions(false)}
                        placeholder={skills.length === 0 ? "Add skills (e.g., React, Python)" : "Add more..."}
                        className="flex-1 min-w-[110px] outline-none bg-transparent text-[16px] sm:text-[13px] text-ink placeholder-[#8A95AA]"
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
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => addSkill(suggestion)}
                                className="w-full text-left px-3 py-2 text-[13px] text-ink hover:bg-canvas focus:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent transition-colors"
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
    sortableId,
    category,
    categoryIndex,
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
        <SectionEntryCard
            sortableId={sortableId}
            icon={<Tag className="w-4 h-4" />}
            title={category.categoryName || "New category"}
            subtitle={`${category.skills.length} ${category.skills.length === 1 ? "skill" : "skills"}`}
            isEditing={isEditing}
            index={categoryIndex}
            total={total}
            onToggleEdit={() => onToggleEdit(categoryIndex)}
            onMoveUp={() => onMoveUp(categoryIndex)}
            onMoveDown={() => onMoveDown(categoryIndex)}
            onDuplicate={() => onDuplicate(categoryIndex)}
            onDeleteRequest={() => setShowDeleteConfirm(true)}
            badges={
                isEditing ? (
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
                ) : undefined
            }
            modal={
                <Modal
                    isOpen={showDeleteConfirm}
                    onClose={() => setShowDeleteConfirm(false)}
                    title="Delete category"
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
            }
            editContent={
                <>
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
                </>
            }
            summaryContent={
                category.skills.length > 0 ? (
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
                )
            }
        />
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
    const [isAdding, setIsAdding] = useState(false);
    const [draftCategory, setDraftCategory] = useState<SkillCategory>({
        categoryName: "",
        skills: [],
    });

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
                const savedSkills = parsed.flatMap((cat: SkillCategory) =>
                    cat.skills.map(s => ({ ...s, category: cat.categoryName }))
                );
                const currentById = new Map(skillsList.map(s => [s.id, s]));

                const allMatch =
                    savedSkills.length === skillsList.length &&
                    savedSkills.every(s => {
                        const cur = currentById.get(s.id);
                        return (
                            cur &&
                            cur.name === s.name &&
                            (cur.category || "Other") === (s.category || "Other") &&
                            cur.level === s.level
                        );
                    });

                if (allMatch) {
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
    const [categoryIds, setCategoryIds] = useState<string[]>(() =>
        buildCategoriesFromSkills(flatSkills, storageKey).map(() => generateId())
    );

    const lastDispatchedSkillsRef = useRef<string>(JSON.stringify(flatSkills));

    // Resync local categories if resume changes or skills are updated externally (e.g. backend load, undo/redo)
    useEffect(() => {
        const serialized = JSON.stringify(flatSkills);
        if (serialized !== lastDispatchedSkillsRef.current) {
            lastDispatchedSkillsRef.current = serialized;
            const rebuilt = buildCategoriesFromSkills(flatSkills, storageKey);
            setSkillCategories(rebuilt);
            setCategoryIds(rebuilt.map(() => generateId()));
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

        Promise.resolve(
            updateResume({
                content: contentToSave as any
            })
        ).catch(() => {});
    };

    /**
     * Add new skill category
     */
    const handleStartAddCategory = () => {
        setEditingCategoryIndex(null);
        setShowTemplates(false);
        setDraftCategory({ categoryName: "", skills: [] });
        setIsAdding(true);
    };

    const handleCancelAddCategory = () => {
        setIsAdding(false);
        setDraftCategory({ categoryName: "", skills: [] });
    };

    const handleConfirmAddCategory = () => {
        const trimmedName = draftCategory.categoryName.trim() || "Skills";
        const normalizedCategory: SkillCategory = {
            categoryName: trimmedName,
            skills: draftCategory.skills.map((skill) => ({
                ...skill,
                category: trimmedName,
            })),
        };
        const updatedCategories = [...skillCategories, normalizedCategory];
        setCategoryIds((prev) => [...prev, generateId()]);
        updateSkillCategories(updatedCategories);
        saveToBackend(updatedCategories);
        setIsAdding(false);
        setDraftCategory({ categoryName: "", skills: [] });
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
        setCategoryIds((prev) => prev.filter((_, i) => i !== index));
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
            setCategoryIds((prev) => [...prev, generateId()]);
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
     * Reorder categories by index (used by both drag-and-drop and Move up/down)
     */
    const reorderCategories = (oldIndex: number, newIndex: number) => {
        if (oldIndex === newIndex) return;
        const updatedCategories = arrayMove(skillCategories, oldIndex, newIndex);
        setCategoryIds((prev) => arrayMove(prev, oldIndex, newIndex));
        updateSkillCategories(updatedCategories);
        saveToBackend(updatedCategories);
        if (editingCategoryIndex !== null) {
            if (editingCategoryIndex === oldIndex) {
                setEditingCategoryIndex(newIndex);
            } else if (oldIndex < editingCategoryIndex && newIndex >= editingCategoryIndex) {
                setEditingCategoryIndex(editingCategoryIndex - 1);
            } else if (oldIndex > editingCategoryIndex && newIndex <= editingCategoryIndex) {
                setEditingCategoryIndex(editingCategoryIndex + 1);
            }
        }
    };

    /**
     * Move category up
     */
    const moveCategoryUp = (index: number) => {
        if (index > 0) {
            reorderCategories(index, index - 1);
        }
    };

    /**
     * Move category down
     */
    const moveCategoryDown = (index: number) => {
        if (index < skillCategories.length - 1) {
            reorderCategories(index, index + 1);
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

            const addedCount = mergedCategories.length - skillCategories.length;
            if (addedCount > 0) {
                setCategoryIds((prev) => [
                    ...prev,
                    ...Array.from({ length: addedCount }, () => generateId()),
                ]);
            }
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
            <div className="space-y-4">
                {/* Unified Single-Row Toolbar */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                        <p className="text-[13px] font-medium text-ink-muted truncate">
                            {skillCategories.length} {skillCategories.length === 1 ? "category" : "categories"} · {totalSkills} {totalSkills === 1 ? "skill" : "skills"}
                        </p>
                        {!atsCheck.isCompliant && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-warning-soft text-warning flex-shrink-0">
                                ⚠ ATS
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                            type="button"
                            variant={showTemplates ? "soft" : "secondary"}
                            size="sm"
                            onClick={() => setShowTemplates(!showTemplates)}
                        >
                            Templates
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={handleStartAddCategory}
                            disabled={isAdding}
                        >
                            <Plus className="w-3.5 h-3.5 mr-1.5" />
                            Add category
                        </Button>
                    </div>
                </div>

                {/* New Category Draft Composer */}
                {isAdding && (
                    <SectionNewEntryComposer
                        icon={<Tag className="w-4 h-4" />}
                        title="New category"
                        submitLabel="Add category"
                        submitDisabled={
                            !draftCategory.categoryName.trim() && draftCategory.skills.length === 0
                        }
                        onCancel={handleCancelAddCategory}
                        onSubmit={handleConfirmAddCategory}
                    >
                        <Input
                            label="Category Name"
                            value={draftCategory.categoryName}
                            onChange={(e) =>
                                setDraftCategory((prev) => ({
                                    ...prev,
                                    categoryName: e.target.value,
                                    skills: prev.skills.map((s) => ({
                                        ...s,
                                        category: e.target.value,
                                    })),
                                }))
                            }
                            required
                            placeholder="e.g., Programming Languages"
                            className="text-sm"
                        />
                        <SkillTagInput
                            skills={draftCategory.skills}
                            categoryName={draftCategory.categoryName || "Other"}
                            onSkillsUpdate={(skills) =>
                                setDraftCategory((prev) => ({
                                    ...prev,
                                    skills: skills.map((s) => ({
                                        ...s,
                                        category: prev.categoryName,
                                    })),
                                }))
                            }
                        />
                    </SectionNewEntryComposer>
                )}

                {/* Skills Content */}
                <div className="space-y-3">
                    {/* Templates */}
                    {showTemplates && (
                        <div className="bg-canvas border border-border-ui rounded-card p-4 space-y-3">
                            <div>
                                <h4 className="text-[14px] font-semibold text-ink">Category templates</h4>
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
                                            Apply template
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
                                Close templates
                            </Button>
                        </div>
                    )}

                    {/* Skill Categories */}
                    {skillCategories.length === 0 && !isAdding ? (
                        <SectionEmptyState
                            icon={<Tag className="w-5 h-5" />}
                            title="No skill categories added"
                            description="Organize your technical skills into categories to showcase your expertise effectively."
                            actionLabel="Add your first category"
                            onAction={handleStartAddCategory}
                            secondaryActionLabel="Use template"
                            onSecondaryAction={() => setShowTemplates(true)}
                        />
                    ) : skillCategories.length > 0 ? (
                        <SortableEntryList
                            itemIds={skillCategories.map((_, i) => categoryIds[i] || `cat-${i}`)}
                            onReorder={reorderCategories}
                        >
                            {skillCategories.map((category, index) => {
                                const stableId = categoryIds[index] || `cat-${index}`;
                                return (
                                    <SkillCategoryComponent
                                        key={stableId}
                                        sortableId={stableId}
                                        category={category}
                                        categoryIndex={index}
                                        total={skillCategories.length}
                                        isEditing={editingCategoryIndex === index}
                                        onUpdate={updateCategory}
                                        onDelete={deleteCategory}
                                        onDuplicate={duplicateCategory}
                                        onToggleEdit={toggleEditCategory}
                                        onMoveUp={moveCategoryUp}
                                        onMoveDown={moveCategoryDown}
                                    />
                                );
                            })}
                        </SortableEntryList>
                    ) : null}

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