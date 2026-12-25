import React, { useState, useCallback, useRef, useEffect } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { Briefcase, Plus } from "lucide-react";
import { Button, Input, Modal, Textarea } from "../UI";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { WorkExperience } from "../../types/resume.types";
import { frontendResumeToBackendContent as mapResumeToContent } from "../../utils/resumeConverter";
import { SectionEntryCard } from "./SectionEntryCard";
import { SectionEmptyState } from "./SectionEmptyState";
import { SortableEntryList } from "./SortableEntryList";

export interface ExperienceEditorProps {
  className?: string;
  /** Optional controlled active entry index for tab-switch state preservation */
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  /** Legacy compat */
  onDoneSinglePosition?: () => void;
  /** Legacy compat */
  onBackToSections?: () => void;
  /** Legacy compat */
  onNextSection?: () => void;
  /** Legacy compat */
  nextSectionTitle?: string;
}

const formatDisplayDate = (dateStr?: string): string => {
  if (!dateStr) return "";
  if (/^\d{4}-\d{2}$/.test(dateStr)) {
    const [yearStr, monthStr] = dateStr.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (year && month >= 1 && month <= 12) {
      return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      });
    }
  }
  return dateStr;
};

const formatDateRange = (exp: WorkExperience): string => {
  const start = formatDisplayDate(exp.startDate);
  const end = exp.current ? "Present" : formatDisplayDate(exp.endDate);
  if (start && end) return `${start} – ${end}`;
  if (start) return start;
  if (end) return end;
  return "";
};

const achievementsToMultiline = (achievements?: string[]): string => {
  if (!achievements || achievements.length === 0) return "";
  return achievements
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";
      return trimmed.startsWith("•") ? trimmed : `• ${trimmed}`;
    })
    .filter(Boolean)
    .join("\n");
};

const multilineToAchievements = (text: string): string[] => {
  return text
    .split("\n")
    .map((line) => line.replace(/^\s*[•\-*]\s*/, "").trim())
    .filter((line) => line.length > 0);
};

interface ExperienceEntryProps {
  experience: WorkExperience;
  index: number;
  total: number;
  isEditing: boolean;
  onUpdate: (id: string, updates: Partial<WorkExperience>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onToggleEdit: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
}

const ExperienceEntry: React.FC<ExperienceEntryProps> = ({
  experience,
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
  const [achievementsDraft, setAchievementsDraft] = useState<string>(() =>
    achievementsToMultiline(experience.achievements)
  );
  const isAchievementsFocusedRef = useRef(false);

  useEffect(() => {
    if (!isAchievementsFocusedRef.current) {
      const externalText = achievementsToMultiline(experience.achievements);
      if (
        JSON.stringify(multilineToAchievements(achievementsDraft)) !==
        JSON.stringify(experience.achievements || [])
      ) {
        setAchievementsDraft(externalText);
      }
    }
  }, [experience.id, experience.achievements]);

  const dateRange = formatDateRange(experience);
  const subtitleParts = [experience.company, dateRange].filter(Boolean);
  const subtitle = subtitleParts.length > 0 ? subtitleParts.join(" · ") : undefined;
  const achievements = (experience.achievements || []).filter((a) => a.trim().length > 0);

  const hasSummary = Boolean(
    experience.location || experience.description || achievements.length > 0
  );

  return (
    <SectionEntryCard
      sortableId={experience.id}
      icon={<Briefcase className="w-4 h-4" />}
      title={experience.jobTitle || "New position"}
      subtitle={subtitle}
      isEditing={isEditing}
      index={index}
      total={total}
      onToggleEdit={() => onToggleEdit(experience.id)}
      onMoveUp={() => onMoveUp(experience.id)}
      onMoveDown={() => onMoveDown(experience.id)}
      onDuplicate={() => onDuplicate(experience.id)}
      onDeleteRequest={() => setShowDeleteConfirm(true)}
      modal={
        <Modal
          isOpen={showDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          title="Delete position"
          size="sm"
        >
          <p className="text-[14px] text-ink-muted mb-5">
            Are you sure you want to delete this work experience entry? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onDelete(experience.id);
                setShowDeleteConfirm(false);
              }}
            >
              Delete
            </Button>
          </div>
        </Modal>
      }
      editContent={
        <div className="space-y-4">
          <Input
            label="Job title"
            value={experience.jobTitle || ""}
            onChange={(e) => onUpdate(experience.id, { jobTitle: e.target.value })}
            placeholder="Backend Engineer"
          />

          <Input
            label="Company"
            value={experience.company || ""}
            onChange={(e) => onUpdate(experience.id, { company: e.target.value })}
            placeholder="Orbit Labs"
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start date"
              value={formatDisplayDate(experience.startDate)}
              onChange={(e) => onUpdate(experience.id, { startDate: e.target.value })}
              placeholder="Jan 2023"
            />
            <Input
              label="End date"
              value={
                experience.current
                  ? "Present"
                  : formatDisplayDate(experience.endDate)
              }
              onChange={(e) => {
                const val = e.target.value;
                const isPresent = val.trim().toLowerCase() === "present";
                onUpdate(experience.id, {
                  endDate: isPresent ? "" : val,
                  current: isPresent,
                });
              }}
              placeholder="Present"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-[13px] text-ink-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(experience.current)}
              onChange={(e) =>
                onUpdate(experience.id, {
                  current: e.target.checked,
                  endDate: e.target.checked ? "" : experience.endDate,
                })
              }
              className="w-4 h-4 rounded border-border-ui-strong text-accent focus:ring-accent"
            />
            <span>Currently work here</span>
          </label>

          <Textarea
            label="Achievements"
            value={achievementsDraft}
            onFocus={() => {
              isAchievementsFocusedRef.current = true;
            }}
            onBlur={() => {
              isAchievementsFocusedRef.current = false;
            }}
            onChange={(e) => {
              const nextVal = e.target.value;
              setAchievementsDraft(nextVal);
              onUpdate(experience.id, {
                achievements: multilineToAchievements(nextVal),
              });
            }}
            rows={5}
            placeholder={
              "• Cut order lookup time by 32% with indexed PostgreSQL queries.\n• Built a queue to retry failed deliveries across six regions."
            }
            helperText="Tip · Include a result and how you achieved it."
          />

          <Textarea
            label="Role summary (optional)"
            value={experience.description || ""}
            onChange={(e) => onUpdate(experience.id, { description: e.target.value })}
            rows={2}
            placeholder="Brief context about the team, scope, or product (optional)"
          />

          <Input
            label="Location (optional)"
            value={experience.location || ""}
            onChange={(e) => onUpdate(experience.id, { location: e.target.value })}
            placeholder="Kochi, India"
          />
        </div>
      }
      summaryContent={
        hasSummary ? (
          <>
            {experience.location && (
              <p className="text-[12px] text-ink-muted">{experience.location}</p>
            )}
            {experience.description && (
              <p className="text-[13px] text-ink-muted leading-relaxed">
                {experience.description}
              </p>
            )}
            {achievements.length > 0 && (
              <ul className="space-y-1">
                {achievements.slice(0, 3).map((item, idx) => (
                  <li key={idx} className="text-xs text-ink-muted flex items-start">
                    <span className="text-accent mr-1.5 flex-shrink-0">•</span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
                {achievements.length > 3 && (
                  <li className="text-xs text-ink-muted italic ml-3">
                    +{achievements.length - 3} more achievements
                  </li>
                )}
              </ul>
            )}
          </>
        ) : undefined
      }
    />
  );
};

export const ExperienceEditor: React.FC<ExperienceEditorProps> = ({
  className = "",
  onActiveIndexChange,
}) => {
  const { resume, dispatch } = useResumeContext();
  const { updateResume } = useResumeBackend();

  const experienceSection = (resume.sections || []).find(
    (section) => section.type === "experience"
  );

  const experiences: WorkExperience[] = experienceSection?.content
    ? (experienceSection.content as { experiences: WorkExperience[] }).experiences || []
    : [];

  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);

  const backendSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingBackendCommitRef = useRef<(() => void) | null>(null);

  // Flush any pending backend save on unmount so navigating away never loses edits
  useEffect(() => {
    return () => {
      if (backendSaveTimerRef.current) {
        clearTimeout(backendSaveTimerRef.current);
        backendSaveTimerRef.current = null;
        pendingBackendCommitRef.current?.();
      }
    };
  }, []);

  const persistExperiences = useCallback(
    (updatedExperiences: WorkExperience[], immediate = false) => {
      if (!experienceSection) return;

      dispatch({
        type: "UPDATE_SECTION",
        payload: {
          id: experienceSection.id,
          updates: {
            content: { experiences: updatedExperiences },
          },
        },
      });

      const commitBackend = () => {
        pendingBackendCommitRef.current = null;
        backendSaveTimerRef.current = null;
        const contentToSave = mapResumeToContent({
          ...resume,
          sections: resume.sections.map((s) =>
            s.id === experienceSection.id
              ? { ...s, content: { experiences: updatedExperiences } }
              : s
          ),
        });
        Promise.resolve(updateResume({ content: contentToSave })).catch(() => {});
      };

      if (backendSaveTimerRef.current) clearTimeout(backendSaveTimerRef.current);

      if (immediate) {
        commitBackend();
        return;
      }

      pendingBackendCommitRef.current = commitBackend;
      backendSaveTimerRef.current = setTimeout(commitBackend, 900);
    },
    [dispatch, experienceSection, resume, updateResume]
  );

  const handleUpdateEntry = (id: string, updates: Partial<WorkExperience>) => {
    const updated = experiences.map((exp) =>
      exp.id === id ? { ...exp, ...updates } : exp
    );
    persistExperiences(updated);
  };

  const handleAddPosition = () => {
    const newExp: WorkExperience = {
      id: Math.random().toString(36).slice(2, 11),
      jobTitle: "",
      company: "",
      location: "",
      startDate: "",
      endDate: "",
      current: false,
      description: "",
      achievements: [],
    };
    const updated = [...experiences, newExp];
    persistExperiences(updated, true);
    setEditingEntryId(newExp.id);
    onActiveIndexChange?.(updated.length - 1);
  };

  const handleDuplicateEntry = (id: string) => {
    const idx = experiences.findIndex((exp) => exp.id === id);
    if (idx === -1) return;
    const source = experiences[idx];
    const clone: WorkExperience = {
      ...source,
      id: Math.random().toString(36).slice(2, 11),
      jobTitle: source.jobTitle ? `${source.jobTitle} (Copy)` : "",
    };
    const updated = [...experiences];
    updated.splice(idx + 1, 0, clone);
    persistExperiences(updated, true);
    setEditingEntryId(clone.id);
    onActiveIndexChange?.(idx + 1);
  };

  const handleDeleteEntry = (id: string) => {
    const updated = experiences.filter((exp) => exp.id !== id);
    persistExperiences(updated, true);
    if (editingEntryId === id) {
      setEditingEntryId(null);
    }
  };

  const handleToggleEdit = (id: string) => {
    const nextId = editingEntryId === id ? null : id;
    if (editingEntryId === id && pendingBackendCommitRef.current) {
      if (backendSaveTimerRef.current) clearTimeout(backendSaveTimerRef.current);
      pendingBackendCommitRef.current();
    }
    setEditingEntryId(nextId);
    if (nextId) {
      const idx = experiences.findIndex((exp) => exp.id === nextId);
      if (idx >= 0) onActiveIndexChange?.(idx);
    }
  };

  const handleMoveUp = (id: string) => {
    const idx = experiences.findIndex((exp) => exp.id === id);
    if (idx <= 0) return;
    const updated = arrayMove(experiences, idx, idx - 1);
    persistExperiences(updated, true);
  };

  const handleMoveDown = (id: string) => {
    const idx = experiences.findIndex((exp) => exp.id === id);
    if (idx === -1 || idx >= experiences.length - 1) return;
    const updated = arrayMove(experiences, idx, idx + 1);
    persistExperiences(updated, true);
  };

  const handleReorder = (oldIndex: number, newIndex: number) => {
    const updated = arrayMove(experiences, oldIndex, newIndex);
    persistExperiences(updated, true);
  };

  if (!experienceSection) return null;

  return (
    <div data-tutorial="work-experience" className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-ink-muted">
          {experiences.length} {experiences.length === 1 ? "position" : "positions"}
        </p>
        <Button type="button" variant="primary" size="sm" onClick={handleAddPosition}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add position
        </Button>
      </div>

      {experiences.length === 0 ? (
        <SectionEmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No positions added yet"
          description="Add your most recent role first, along with measurable achievements."
          actionLabel="Add your first position"
          onAction={handleAddPosition}
        />
      ) : (
        <SortableEntryList
          itemIds={experiences.map((exp) => exp.id)}
          onReorder={handleReorder}
        >
          {experiences.map((exp, idx) => (
            <ExperienceEntry
              key={exp.id}
              experience={exp}
              index={idx}
              total={experiences.length}
              isEditing={editingEntryId === exp.id}
              onUpdate={handleUpdateEntry}
              onDelete={handleDeleteEntry}
              onDuplicate={handleDuplicateEntry}
              onToggleEdit={handleToggleEdit}
              onMoveUp={handleMoveUp}
              onMoveDown={handleMoveDown}
            />
          ))}
        </SortableEntryList>
      )}
    </div>
  );
};

export default ExperienceEditor;
