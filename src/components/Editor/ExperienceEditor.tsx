import React, { useState, useCallback, useRef, useEffect } from "react";
import { Button, Input, Textarea } from "../UI";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { WorkExperience } from "../../types/resume.types";
import { frontendResumeToBackendContent as mapResumeToContent } from "../../utils/resumeConverter";
import {
  Plus,
  ArrowRight,
  MoreHorizontal,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Briefcase,
} from "lucide-react";

export interface ExperienceEditorProps {
  className?: string;
  /** Controlled active entry index so switching tabs preserves current position */
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  /** Optional button to jump back to All sections */
  onBackToSections?: () => void;
  /** Optional button to advance to the next section in outline order */
  onNextSection?: () => void;
  /** Optional next section title for tooltip */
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

export const ExperienceEditor: React.FC<ExperienceEditorProps> = ({
  className = "",
  activeIndex: controlledIndex,
  onActiveIndexChange,
  onBackToSections,
  onNextSection,
  nextSectionTitle,
}) => {
  const { resume, dispatch } = useResumeContext();
  const { updateResume } = useResumeBackend();

  const experienceSection = (resume.sections || []).find(
    (section) => section.type === "experience"
  );

  const experiences: WorkExperience[] = experienceSection?.content
    ? (experienceSection.content as { experiences: WorkExperience[] }).experiences || []
    : [];

  const [internalIndex, setInternalIndex] = useState(0);
  const rawIndex = controlledIndex !== undefined ? controlledIndex : internalIndex;
  const safeIndex =
    experiences.length > 0 ? Math.min(Math.max(0, rawIndex), experiences.length - 1) : 0;

  const setActiveIndex = useCallback(
    (next: number) => {
      if (onActiveIndexChange) {
        onActiveIndexChange(next);
      } else {
        setInternalIndex(next);
      }
    },
    [onActiveIndexChange]
  );

  const activeEntry = experiences[safeIndex] || null;

  // Local text state for achievements textarea so typing newlines/bullets feels fluid
  const [achievementsDraft, setAchievementsDraft] = useState<string>(() =>
    achievementsToMultiline(activeEntry?.achievements)
  );
  const [showEntryMenu, setShowEntryMenu] = useState(false);
  const lastEntryIdRef = useRef<string | null>(activeEntry?.id ?? null);
  const isAchievementsFocusedRef = useRef(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const currentId = activeEntry?.id ?? null;
    if (currentId !== lastEntryIdRef.current) {
      lastEntryIdRef.current = currentId;
      setAchievementsDraft(achievementsToMultiline(activeEntry?.achievements));
      return;
    }
    if (!isAchievementsFocusedRef.current) {
      const externalText = achievementsToMultiline(activeEntry?.achievements);
      if (
        JSON.stringify(multilineToAchievements(achievementsDraft)) !==
        JSON.stringify(activeEntry?.achievements || [])
      ) {
        setAchievementsDraft(externalText);
      }
    }
  }, [activeEntry?.id, activeEntry?.achievements]);

  // Close entry action menu on outside click
  useEffect(() => {
    if (!showEntryMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowEntryMenu(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showEntryMenu]);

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

      // Always commit local context immediately so controlled inputs never lag or drop keystrokes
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

  const updateActiveEntry = (updates: Partial<WorkExperience>) => {
    if (!activeEntry) return;
    const updated = experiences.map((exp) =>
      exp.id === activeEntry.id ? { ...exp, ...updates } : exp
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
    setActiveIndex(updated.length - 1);
    setAchievementsDraft("");
  };

  const handleDuplicateActive = () => {
    if (!activeEntry) return;
    setShowEntryMenu(false);
    const clone: WorkExperience = {
      ...activeEntry,
      id: Math.random().toString(36).slice(2, 11),
      jobTitle: activeEntry.jobTitle ? `${activeEntry.jobTitle} (Copy)` : "",
    };
    const updated = [...experiences];
    updated.splice(safeIndex + 1, 0, clone);
    persistExperiences(updated, true);
    setActiveIndex(safeIndex + 1);
  };

  const handleDeleteActive = () => {
    if (!activeEntry) return;
    setShowEntryMenu(false);
    const updated = experiences.filter((exp) => exp.id !== activeEntry.id);
    persistExperiences(updated, true);
    setActiveIndex(Math.max(0, Math.min(safeIndex, updated.length - 1)));
  };

  const handleMoveActive = (direction: "up" | "down") => {
    if (!activeEntry) return;
    setShowEntryMenu(false);
    const targetIdx = direction === "up" ? safeIndex - 1 : safeIndex + 1;
    if (targetIdx < 0 || targetIdx >= experiences.length) return;
    const updated = [...experiences];
    [updated[safeIndex], updated[targetIdx]] = [updated[targetIdx], updated[safeIndex]];
    persistExperiences(updated, true);
    setActiveIndex(targetIdx);
  };

  const handleNextPosition = () => {
    if (experiences.length <= 1) {
      if (onBackToSections) onBackToSections();
      return;
    }
    setActiveIndex((safeIndex + 1) % experiences.length);
  };

  if (experiences.length === 0) {
    return (
      <div
        data-tutorial="work-experience"
        className={`space-y-5 ${className}`}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[24px] font-bold tracking-tight text-ink">Experience</h2>
          {onBackToSections && (
            <Button variant="soft" size="sm" onClick={onBackToSections}>
              All sections
            </Button>
          )}
        </div>

        <div className="rounded-card bg-canvas border border-border-ui p-6 text-center space-y-3">
          <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center mx-auto">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-ink">No positions added yet</p>
            <p className="text-[13px] text-ink-muted mt-1">
              Add your most recent role first, along with measurable achievements.
            </p>
          </div>
          <Button variant="primary" onClick={handleAddPosition}>
            <Plus className="w-4 h-4 mr-1.5" />
            Add position
          </Button>
        </div>

        {(onBackToSections || onNextSection) && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border-ui">
            {onBackToSections && (
              <Button variant="secondary" fullWidth onClick={onBackToSections}>
                Back to sections
              </Button>
            )}
            <Button
              variant="primary"
              fullWidth
              onClick={onNextSection}
              disabled={!onNextSection}
              title={nextSectionTitle ? `Next: ${nextSectionTitle}` : "Last section"}
            >
              <span>Next section</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-tutorial="work-experience"
      className={`space-y-5 ${className}`}
    >
      {/* Header matching Web-Experience & Mobile-Experience */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[24px] font-bold tracking-tight text-ink">Experience</h2>
          <p className="text-[14px] text-ink-muted mt-0.5 truncate">
            {activeEntry?.company || activeEntry?.jobTitle || "New position"} ·{" "}
            {safeIndex + 1} of {experiences.length}{" "}
            {experiences.length === 1 ? "position" : "positions"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {onBackToSections && (
            <Button variant="soft" size="sm" onClick={onBackToSections}>
              All sections
            </Button>
          )}

          {/* Entry actions overflow menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setShowEntryMenu((v) => !v)}
              aria-label="Position options"
              className="w-10 h-10 rounded-control flex items-center justify-center text-ink-subtle hover:bg-canvas transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showEntryMenu && (
              <div className="absolute right-0 mt-1.5 w-44 bg-surface border border-border-ui rounded-card shadow-lg py-1.5 z-30">
                <button
                  type="button"
                  onClick={() => handleMoveActive("up")}
                  disabled={safeIndex === 0}
                  className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-40 flex items-center gap-2"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Move up</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveActive("down")}
                  disabled={safeIndex === experiences.length - 1}
                  className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-40 flex items-center gap-2"
                >
                  <ArrowDown className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Move down</span>
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateActive}
                  className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas flex items-center gap-2"
                >
                  <Copy className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Duplicate</span>
                </button>
                <div className="my-1 border-t border-border-ui" />
                <button
                  type="button"
                  onClick={handleDeleteActive}
                  className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-danger hover:bg-danger-soft flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove position</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact position switcher pills when > 1 position */}
      {experiences.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {experiences.map((exp, idx) => (
            <button
              key={exp.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`px-3 min-h-[34px] rounded-control text-[12px] font-semibold whitespace-nowrap transition-colors ${
                idx === safeIndex
                  ? "bg-accent-soft text-accent"
                  : "bg-canvas text-ink-muted hover:text-ink"
              }`}
            >
              {idx + 1}. {exp.company || exp.jobTitle || "Untitled"}
            </button>
          ))}
        </div>
      )}

      {/* Focused Single-Entry Form */}
      {activeEntry && (
        <div className="space-y-4">
          <Input
            label="Job title"
            value={activeEntry.jobTitle || ""}
            onChange={(e) => updateActiveEntry({ jobTitle: e.target.value })}
            placeholder="Backend Engineer"
          />

          <Input
            label="Company"
            value={activeEntry.company || ""}
            onChange={(e) => updateActiveEntry({ company: e.target.value })}
            placeholder="Orbit Labs"
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start date"
              value={formatDisplayDate(activeEntry.startDate)}
              onChange={(e) => updateActiveEntry({ startDate: e.target.value })}
              placeholder="Jan 2023"
            />
            <Input
              label="End date"
              value={
                activeEntry.current
                  ? "Present"
                  : formatDisplayDate(activeEntry.endDate)
              }
              onChange={(e) => {
                const val = e.target.value;
                const isPresent = val.trim().toLowerCase() === "present";
                updateActiveEntry({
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
              checked={Boolean(activeEntry.current)}
              onChange={(e) =>
                updateActiveEntry({
                  current: e.target.checked,
                  endDate: e.target.checked ? "" : activeEntry.endDate,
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
              updateActiveEntry({
                achievements: multilineToAchievements(nextVal),
              });
            }}
            rows={5}
            placeholder={"• Cut order lookup time by 32% with indexed PostgreSQL queries.\n• Built a queue to retry failed deliveries across six regions."}
            helperText="Tip · Include a result and how you achieved it."
          />

          <Textarea
            label="Role summary (optional)"
            value={activeEntry.description || ""}
            onChange={(e) => updateActiveEntry({ description: e.target.value })}
            rows={2}
            placeholder="Brief context about the team, scope, or product (optional)"
          />

          <Input
            label="Location (optional)"
            value={activeEntry.location || ""}
            onChange={(e) => updateActiveEntry({ location: e.target.value })}
            placeholder="Kochi, India"
          />
        </div>
      )}

      {/* Entry Action Bar matching Web-Experience & Mobile-Experience */}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <Button variant="secondary" fullWidth onClick={handleAddPosition}>
          <Plus className="w-4 h-4 mr-1.5" />
          Add position
        </Button>

        <Button variant="soft" fullWidth onClick={handleNextPosition}>
          <span>
            {experiences.length > 1
              ? safeIndex < experiences.length - 1
                ? "Next position"
                : "First position"
              : "Done"}
          </span>
          <ArrowRight className="w-4 h-4 ml-1.5" />
        </Button>
      </div>

      {/* Section Navigation: Back to sections + Next section */}
      {(onBackToSections || onNextSection) && (
        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-border-ui">
          {onBackToSections && (
            <Button variant="secondary" fullWidth onClick={onBackToSections}>
              Back to sections
            </Button>
          )}
          <Button
            variant="primary"
            fullWidth
            onClick={onNextSection}
            disabled={!onNextSection}
            title={nextSectionTitle ? `Next: ${nextSectionTitle}` : "Last section"}
          >
            <span>Next section</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default ExperienceEditor;
