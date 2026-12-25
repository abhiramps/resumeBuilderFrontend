import React, {
  createContext,
  useContext,
  useCallback,
  useRef,
  useEffect,
  useState,
  useMemo,
} from 'react';
import { useResumeContext } from './ResumeContext';
import { useResumeBackend } from './ResumeBackendContext';
import { frontendResumeToBackendContent } from '../utils/resumeConverter';
import {
  PersonalInfo,
  WorkExperience,
  Education,
  Project,
  Certification,
  AdditionalInfoItem,
  Skill,
  Resume,
  ResumeSection,
  SectionType,
} from '../types/resume.types';

const generateId = (): string => Math.random().toString(36).slice(2, 11);

export const STANDARD_SECTION_CATALOG: Array<{
  type: Exclude<SectionType, 'custom'>;
  title: string;
  description: string;
}> = [
  {
    type: 'summary',
    title: 'Professional Summary',
    description: 'Short overview of your experience and strengths',
  },
  {
    type: 'experience',
    title: 'Work Experience',
    description: 'Roles, impact bullets, and career timeline',
  },
  {
    type: 'education',
    title: 'Education',
    description: 'Degrees, institutions, GPA, and coursework',
  },
  {
    type: 'skills',
    title: 'Technical Skills',
    description: 'Categorized skills, tools, and technologies',
  },
  {
    type: 'projects',
    title: 'Projects',
    description: 'Key projects, tech stack, links, and highlights',
  },
  {
    type: 'certifications',
    title: 'Certifications',
    description: 'Licenses, certificates, and credential IDs',
  },
  {
    type: 'additional-info',
    title: 'Additional Information',
    description: 'Languages, volunteering, awards, or interests',
  },
];

const DEFAULT_SKILL_CATEGORY_NAMES: Record<string, string> = {
  languages: 'Programming Languages',
  frameworks: 'Frameworks & Libraries',
  databases: 'Databases',
  tools: 'Tools & Software',
  cloud: 'Cloud & DevOps',
  other: 'Other',
};

export const resolveSkillCategoryDisplayName = (
  categoryKey: string,
  customMap?: Record<string, string>,
  skillId?: string
): string => {
  if (skillId && customMap?.[skillId]) return customMap[skillId];
  return DEFAULT_SKILL_CATEGORY_NAMES[categoryKey] || categoryKey || 'General';
};

export interface CanvasUndoNotice {
  id: number;
  label: string;
}

export interface CanvasSelectedTarget {
  sectionId?: string;
  itemId?: string;
  itemLabel?: string;
  addNextLabel?: string;
  optionalFields?: Array<{ key: string; label: string; onAdd: () => void }>;
  bulletAction?: {
    onAddBelow: () => void;
    onDelete: () => void;
  };
  removeBlockAction?: {
    label: string;
    onRemove: () => void;
  };
  tagListAction?: {
    label: string;
    onAddTags: (tags: string[]) => void;
  };
  skillAction?: {
    sectionId: string;
    categoryDisplay: string;
    rawCategoryKey: string;
    categoryIndex: number;
    totalCategories: number;
    skillId?: string;
    skillName?: string;
  };
}

export interface SectionOrderInfo {
  index: number;
  total: number;
  isFirst: boolean;
  isLast: boolean;
}

export interface ItemOrderInfo {
  index: number;
  total: number;
  isFirst: boolean;
  isLast: boolean;
}

export interface CanvasEditContextValue {
  /** Whether direct inline editing on the canvas is currently enabled */
  enabled: boolean;
  /** Current zoom scale of the A4 preview paper */
  canvasScale: number;
  /** True while an inline field or popover is actively focused (pauses re-pagination) */
  isEditingField: boolean;
  /** Human-readable label of the currently focused field for the live status pill */
  activeFieldLabel: string | null;
  /** Toggle active field focus state */
  setEditingField: (active: boolean, fieldLabel?: string | null) => void;
  /** Jump to & expand a section in the left sidebar */
  focusSection: (sectionTarget: string) => void;

  /** Touch / explicit selection state so mobile users get a Canva contextual action bar */
  selectedTarget: CanvasSelectedTarget | null;
  setSelectedTarget: (target: CanvasSelectedTarget | null) => void;
  patchSelectedTarget: (patch: Partial<CanvasSelectedTarget>) => void;

  /** Auto-focus coordination for newly added items, bullets, and sections */
  pendingFocusKey: string | null;
  requestFocus: (key: string) => void;
  consumeFocus: (key: string) => boolean;
  /** Preserve focus when an actively focused field unmounts due to a cross-page reflow */
  preserveFocusOnUnmount: (key: string) => void;

  /** Temporarily revealed empty optional fields (e.g. + Role summary, + LinkedIn, + GPA) */
  revealField: (fieldKey: string, focusKey?: string) => void;
  hideRevealedField: (fieldKey: string) => void;
  isFieldRevealed: (fieldKey: string) => boolean;

  /** Floating Undo toast state for instant reversible canvas deletes */
  undoNotice: CanvasUndoNotice | null;
  triggerCanvasUndo: () => void;
  dismissUndoNotice: () => void;

  /** Multi-page-aware section & item order queries (against full resume) */
  getSectionOrderInfo: (sectionId: string) => SectionOrderInfo;
  getItemOrderInfo: (sectionId: string, itemId: string) => ItemOrderInfo;
  isLastSectionFragment: (sectionId: string, visibleItemIds?: string[]) => boolean;
  getAvailableSectionsToAdd: () => {
    hiddenSections: ResumeSection[];
    missingStandardTypes: typeof STANDARD_SECTION_CATALOG;
  };

  /** Personal Info mutations */
  updatePersonalInfoField: (field: keyof PersonalInfo, value: string) => void;
  removePersonalInfoField: (field: keyof PersonalInfo, label?: string) => void;

  /** Section-level mutations */
  updateSectionTitle: (sectionId: string, title: string) => void;
  addSectionAfter: (
    afterSectionId: string | null,
    type: SectionType,
    customTitle?: string
  ) => void;
  restoreHiddenSectionAfter: (afterSectionId: string | null, hiddenSectionId: string) => void;
  deleteSection: (sectionId: string) => void;
  toggleSectionVisibility: (sectionId: string) => void;
  moveSection: (sectionId: string, direction: 'up' | 'down') => void;
  duplicateSection: (sectionId: string) => void;

  /** Summary mutations */
  updateSummary: (sectionId: string, summary: string) => void;

  /** Generic repeatable item CRUD / Reorder / Duplicate */
  addSectionItem: (sectionId: string, afterItemId?: string) => void;
  deleteSectionItem: (sectionId: string, itemId: string, label?: string) => void;
  duplicateSectionItem: (sectionId: string, itemId: string) => void;
  moveSectionItem: (sectionId: string, itemId: string, direction: 'up' | 'down') => void;

  /** Work Experience mutations */
  updateExperienceField: (
    sectionId: string,
    expId: string,
    field: keyof WorkExperience,
    value: any,
    undoLabel?: string
  ) => void;
  updateExperienceDates: (
    sectionId: string,
    expId: string,
    dates: { startDate: string; endDate: string; current: boolean }
  ) => void;
  updateExperienceBullet: (
    sectionId: string,
    expId: string,
    bulletIndex: number,
    value: string
  ) => void;
  insertExperienceBullet: (
    sectionId: string,
    expId: string,
    afterIndex: number,
    initialValue?: string
  ) => void;
  deleteExperienceBullet: (sectionId: string, expId: string, bulletIndex: number) => void;

  /** Education mutations */
  updateEducationField: (
    sectionId: string,
    eduId: string,
    field: keyof Education,
    value: any,
    undoLabel?: string
  ) => void;
  updateEducationDates: (
    sectionId: string,
    eduId: string,
    dates: { startDate: string; endDate: string }
  ) => void;

  /** Project mutations */
  updateProjectField: (
    sectionId: string,
    projectId: string,
    field: keyof Project,
    value: any,
    undoLabel?: string
  ) => void;
  updateProjectDates: (
    sectionId: string,
    projectId: string,
    dates: { startDate: string; endDate: string; current: boolean }
  ) => void;
  updateProjectBullet: (
    sectionId: string,
    projectId: string,
    bulletIndex: number,
    value: string
  ) => void;
  insertProjectBullet: (
    sectionId: string,
    projectId: string,
    afterIndex: number,
    initialValue?: string
  ) => void;
  deleteProjectBullet: (sectionId: string, projectId: string, bulletIndex: number) => void;

  /** Certification mutations */
  updateCertificationField: (
    sectionId: string,
    certId: string,
    field: keyof Certification,
    value: any,
    undoLabel?: string
  ) => void;
  updateCertificationDates: (
    sectionId: string,
    certId: string,
    dates: { issueDate: string; expiryDate: string }
  ) => void;

  /** Additional Info mutations */
  updateAdditionalInfoField: (
    sectionId: string,
    itemId: string,
    field: keyof AdditionalInfoItem,
    value: any,
    undoLabel?: string
  ) => void;
  insertAdditionalInfoLine: (
    sectionId: string,
    itemId: string,
    afterIndex: number,
    initialValue?: string
  ) => void;
  deleteAdditionalInfoLine: (sectionId: string, itemId: string, lineIndex: number) => void;

  /** Custom section mutations */
  updateCustomSectionItem: (sectionId: string, itemIndex: number, value: string) => void;
  insertCustomSectionLine: (
    sectionId: string,
    afterIndex: number,
    initialValue?: string
  ) => void;
  deleteCustomSectionLine: (sectionId: string, lineIndex: number) => void;

  /** Skills mutations */
  addSkill: (sectionId: string, category: string, name: string, level?: Skill['level']) => void;
  updateSkillName: (sectionId: string, skillId: string, name: string) => void;
  deleteSkill: (sectionId: string, skillId: string) => void;
  renameSkillCategory: (
    sectionId: string,
    oldCategoryDisplay: string,
    newCategoryDisplay: string
  ) => void;
  addSkillCategory: (sectionId: string, categoryName?: string) => void;
  deleteSkillCategory: (sectionId: string, categoryDisplay: string) => void;
  moveSkillCategory: (
    sectionId: string,
    categoryDisplay: string,
    direction: 'up' | 'down'
  ) => void;
}

const CanvasEditContext = createContext<CanvasEditContextValue | null>(null);

export const useCanvasEdit = (): CanvasEditContextValue | null => {
  return useContext(CanvasEditContext);
};

interface CanvasEditProviderProps {
  enabled: boolean;
  canvasScale?: number;
  onFocusSection?: (sectionTarget: string) => void;
  onEditingFieldChange?: (isEditing: boolean) => void;
  onFirstCanvasInteraction?: () => void;
  children: React.ReactNode;
}

const getSectionItemsArray = (section: ResumeSection): Array<{ id: string }> => {
  const c = section.content as any;
  switch (section.type) {
    case 'experience':
      return c?.experiences || [];
    case 'education':
      return c?.education || [];
    case 'projects':
      return c?.projects || [];
    case 'certifications':
      return c?.certifications || [];
    case 'additional-info':
      return c?.additionalInfo || [];
    default:
      return [];
  }
};

const createStarterSection = (
  type: SectionType,
  order: number,
  customTitle?: string
): { section: ResumeSection; focusKey: string } => {
  const sectionId = generateId();
  const itemId = generateId();

  switch (type) {
    case 'summary':
      return {
        section: {
          id: sectionId,
          type: 'summary',
          title: 'Professional Summary',
          enabled: true,
          order,
          content: { summary: '' },
        },
        focusKey: `summary:${sectionId}`,
      };
    case 'experience':
      return {
        section: {
          id: sectionId,
          type: 'experience',
          title: 'Work Experience',
          enabled: true,
          order,
          content: {
            experiences: [
              {
                id: itemId,
                jobTitle: '',
                company: '',
                location: '',
                startDate: '',
                endDate: '',
                current: false,
                description: '',
                achievements: [''],
              },
            ],
          },
        },
        focusKey: `exp:${itemId}:jobTitle`,
      };
    case 'education':
      return {
        section: {
          id: sectionId,
          type: 'education',
          title: 'Education',
          enabled: true,
          order,
          content: {
            education: [
              {
                id: itemId,
                degree: '',
                institution: '',
                location: '',
                startDate: '',
                endDate: '',
              },
            ],
          },
        },
        focusKey: `edu:${itemId}:degree`,
      };
    case 'projects':
      return {
        section: {
          id: sectionId,
          type: 'projects',
          title: 'Projects',
          enabled: true,
          order,
          content: {
            projects: [
              {
                id: itemId,
                name: '',
                description: '',
                techStack: [],
                startDate: '',
                endDate: '',
                current: false,
                achievements: [''],
              },
            ],
          },
        },
        focusKey: `proj:${itemId}:name`,
      };
    case 'skills':
      return {
        section: {
          id: sectionId,
          type: 'skills',
          title: 'Technical Skills',
          enabled: true,
          order,
          content: {
            skills: [
              {
                id: itemId,
                name: 'Skill',
                category: 'Core Skills',
                level: 'intermediate',
              },
            ],
          },
        },
        focusKey: `skill:${itemId}`,
      };
    case 'certifications':
      return {
        section: {
          id: sectionId,
          type: 'certifications',
          title: 'Certifications',
          enabled: true,
          order,
          content: {
            certifications: [
              {
                id: itemId,
                name: '',
                issuer: '',
                issueDate: '',
              },
            ],
          },
        },
        focusKey: `cert:${itemId}:name`,
      };
    case 'additional-info':
      return {
        section: {
          id: sectionId,
          type: 'additional-info',
          title: 'Additional Information',
          enabled: true,
          order,
          content: {
            additionalInfo: [
              {
                id: itemId,
                title: '',
                content: [''],
              },
            ],
          },
        },
        focusKey: `addinfo:${itemId}:title`,
      };
    case 'custom':
    default: {
      const title = customTitle?.trim() || 'Custom Section';
      return {
        section: {
          id: sectionId,
          type: 'custom',
          title,
          enabled: true,
          order,
          content: {
            custom: {
              id: sectionId,
              title,
              content: '',
            },
          },
        },
        focusKey: `custom:${sectionId}:0`,
      };
    }
  }
};

export const CanvasEditProvider: React.FC<CanvasEditProviderProps> = ({
  enabled,
  canvasScale = 1,
  onFocusSection,
  onEditingFieldChange,
  onFirstCanvasInteraction,
  children,
}) => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();

  const [isEditingField, setIsEditingFieldState] = useState(false);
  const [activeFieldLabel, setActiveFieldLabel] = useState<string | null>(null);
  const [pendingFocusKey, setPendingFocusKey] = useState<string | null>(null);
  const [revealedFields, setRevealedFields] = useState<Record<string, boolean>>({});
  const [selectedTarget, setSelectedTarget] = useState<CanvasSelectedTarget | null>(null);
  const patchSelectedTarget = useCallback((patch: Partial<CanvasSelectedTarget>) => {
    setSelectedTarget((prev) => ({ ...(prev || {}), ...patch }));
  }, []);
  const [undoNotice, setUndoNotice] = useState<CanvasUndoNotice | null>(null);

  const resumeRef = useRef<Resume>(resume);
  const pendingFocusKeyRef = useRef<string | null>(null);
  const focusClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const detachedFocusKeyRef = useRef<string | null>(null);
  const detachedFocusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveFnRef = useRef<(() => void) | null>(null);
  const undoSnapshotRef = useRef<{ id: number; label: string; previousResume: Resume } | null>(
    null
  );
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInteractedRef = useRef(false);

  useEffect(() => {
    resumeRef.current = resume;
  }, [resume]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        pendingSaveFnRef.current?.();
      }
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (focusClearTimerRef.current) clearTimeout(focusClearTimerRef.current);
      if (detachedFocusTimerRef.current) clearTimeout(detachedFocusTimerRef.current);
    };
  }, []);

  const markInteracted = useCallback(() => {
    if (!hasInteractedRef.current) {
      hasInteractedRef.current = true;
      onFirstCanvasInteraction?.();
    }
  }, [onFirstCanvasInteraction]);

  const setEditingField = useCallback(
    (active: boolean, fieldLabel?: string | null) => {
      if (active) markInteracted();
      setIsEditingFieldState(active);
      setActiveFieldLabel(active ? fieldLabel ?? null : null);
      onEditingFieldChange?.(active);
    },
    [onEditingFieldChange, markInteracted]
  );

  const requestFocus = useCallback((key: string) => {
    pendingFocusKeyRef.current = key;
    setPendingFocusKey(key);
    if (focusClearTimerRef.current) clearTimeout(focusClearTimerRef.current);
    focusClearTimerRef.current = setTimeout(() => {
      if (pendingFocusKeyRef.current === key) {
        pendingFocusKeyRef.current = null;
        setPendingFocusKey(null);
      }
    }, 600);
  }, []);

  const preserveFocusOnUnmount = useCallback((key: string) => {
    detachedFocusKeyRef.current = key;
    if (detachedFocusTimerRef.current) clearTimeout(detachedFocusTimerRef.current);
    detachedFocusTimerRef.current = setTimeout(() => {
      if (detachedFocusKeyRef.current === key) {
        detachedFocusKeyRef.current = null;
      }
    }, 300);
  }, []);

  const consumeFocus = useCallback((key: string): boolean => {
    if (pendingFocusKeyRef.current === key) {
      pendingFocusKeyRef.current = null;
      setPendingFocusKey(null);
      if (focusClearTimerRef.current) {
        clearTimeout(focusClearTimerRef.current);
        focusClearTimerRef.current = null;
      }
      return true;
    }
    if (detachedFocusKeyRef.current === key) {
      detachedFocusKeyRef.current = null;
      if (detachedFocusTimerRef.current) {
        clearTimeout(detachedFocusTimerRef.current);
        detachedFocusTimerRef.current = null;
      }
      return true;
    }
    return false;
  }, []);

  const revealField = useCallback(
    (fieldKey: string, focusKey?: string) => {
      markInteracted();
      setRevealedFields((prev) => ({ ...prev, [fieldKey]: true }));
      if (focusKey) {
        requestFocus(focusKey);
      }
    },
    [requestFocus, markInteracted]
  );

  const hideRevealedField = useCallback((fieldKey: string) => {
    setRevealedFields((prev) => {
      if (!prev[fieldKey]) return prev;
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  }, []);

  const isFieldRevealed = useCallback(
    (fieldKey: string) => Boolean(revealedFields[fieldKey]),
    [revealedFields]
  );

  const scheduleBackendSave = useCallback(
    (nextResume: Resume, immediate = false) => {
      if (!currentResume) return;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      const commit = () => {
        pendingSaveFnRef.current = null;
        saveTimerRef.current = null;
        const content = frontendResumeToBackendContent(nextResume);
        Promise.resolve(updateResume({ content })).catch(() => {});
      };
      if (immediate) {
        commit();
      } else {
        pendingSaveFnRef.current = commit;
        saveTimerRef.current = setTimeout(commit, 550);
      }
    },
    [currentResume, updateResume]
  );

  const pushUndoSnapshot = useCallback((previousResume: Resume, label: string) => {
    const id = Date.now();
    undoSnapshotRef.current = { id, label, previousResume };
    setUndoNotice({ id, label });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      undoSnapshotRef.current = null;
      setUndoNotice(null);
    }, 6500);
  }, []);

  const dismissUndoNotice = useCallback(() => {
    undoSnapshotRef.current = null;
    setUndoNotice(null);
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  const triggerCanvasUndo = useCallback(() => {
    const snapshot = undoSnapshotRef.current;
    if (!snapshot) return;
    undoSnapshotRef.current = null;
    setUndoNotice(null);
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    resumeRef.current = snapshot.previousResume;
    dispatch({ type: 'SET_RESUME', payload: snapshot.previousResume });
    scheduleBackendSave(snapshot.previousResume, true);
  }, [dispatch, scheduleBackendSave]);

  const commitFullResume = useCallback(
    (nextResume: Resume, options?: { undoLabel?: string; immediateSave?: boolean }) => {
      markInteracted();
      const previous = resumeRef.current;
      if (options?.undoLabel) {
        pushUndoSnapshot(previous, options.undoLabel);
      }
      resumeRef.current = nextResume;
      dispatch({ type: 'SET_RESUME', payload: nextResume });
      scheduleBackendSave(nextResume, options?.immediateSave ?? false);
    },
    [dispatch, scheduleBackendSave, pushUndoSnapshot, markInteracted]
  );

  const commitSectionsUpdate = useCallback(
    (
      sectionId: string,
      updater: (section: ResumeSection) => ResumeSection,
      options?: { undoLabel?: string; immediateSave?: boolean }
    ) => {
      markInteracted();
      const current = resumeRef.current;
      const target = current.sections.find((s) => s.id === sectionId);
      if (!target) return;

      if (options?.undoLabel) {
        pushUndoSnapshot(current, options.undoLabel);
      }

      const updatedSection = updater(target);
      const nextSections = current.sections.map((s) =>
        s.id === sectionId ? updatedSection : s
      );
      const nextResume: Resume = { ...current, sections: nextSections };
      resumeRef.current = nextResume;

      dispatch({
        type: 'UPDATE_SECTION',
        payload: {
          id: sectionId,
          updates: {
            title: updatedSection.title,
            content: updatedSection.content,
            enabled: updatedSection.enabled,
          },
        },
      });

      scheduleBackendSave(nextResume, options?.immediateSave ?? false);
    },
    [dispatch, scheduleBackendSave, pushUndoSnapshot, markInteracted]
  );

  // ---- Multi-page aware queries ----
  const enabledSectionsSorted = useMemo(
    () => resume.sections.filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    [resume.sections]
  );

  const getSectionOrderInfo = useCallback(
    (sectionId: string): SectionOrderInfo => {
      const idx = enabledSectionsSorted.findIndex((s) => s.id === sectionId);
      const total = enabledSectionsSorted.length;
      return {
        index: idx,
        total,
        isFirst: idx <= 0,
        isLast: idx === -1 || idx >= total - 1,
      };
    },
    [enabledSectionsSorted]
  );

  const getItemOrderInfo = useCallback(
    (sectionId: string, itemId: string): ItemOrderInfo => {
      const section = resume.sections.find((s) => s.id === sectionId);
      if (!section) return { index: -1, total: 0, isFirst: true, isLast: true };
      const items = getSectionItemsArray(section);
      const idx = items.findIndex((item) => item.id === itemId);
      return {
        index: idx,
        total: items.length,
        isFirst: idx <= 0,
        isLast: idx === -1 || idx >= items.length - 1,
      };
    },
    [resume.sections]
  );

  const isLastSectionFragment = useCallback(
    (sectionId: string, visibleItemIds?: string[]): boolean => {
      const section = resume.sections.find((s) => s.id === sectionId);
      if (!section) return true;
      const items = getSectionItemsArray(section);
      if (items.length === 0 || !visibleItemIds || visibleItemIds.length === 0) return true;
      const lastFullId = items[items.length - 1]?.id;
      return visibleItemIds[visibleItemIds.length - 1] === lastFullId;
    },
    [resume.sections]
  );

  const getAvailableSectionsToAdd = useCallback(() => {
    const hiddenSections = resume.sections.filter((s) => !s.enabled);
    const existingTypes = new Set(resume.sections.map((s) => s.type));
    const missingStandardTypes = STANDARD_SECTION_CATALOG.filter(
      (item) => !existingTypes.has(item.type)
    );
    return { hiddenSections, missingStandardTypes };
  }, [resume.sections]);

  // ---- Personal Info mutations ----
  const updatePersonalInfoField = useCallback(
    (field: keyof PersonalInfo, value: string) => {
      markInteracted();
      const current = resumeRef.current;
      const updatedInfo = { ...current.personalInfo, [field]: value };
      const nextResume: Resume = { ...current, personalInfo: updatedInfo };
      resumeRef.current = nextResume;

      dispatch({
        type: 'UPDATE_PERSONAL_INFO',
        payload: { [field]: value },
      });

      scheduleBackendSave(nextResume);
    },
    [dispatch, scheduleBackendSave, markInteracted]
  );

  const removePersonalInfoField = useCallback(
    (field: keyof PersonalInfo, label?: string) => {
      markInteracted();
      const current = resumeRef.current;
      const prevVal = current.personalInfo[field];
      hideRevealedField(`header:${field}`);
      if (!prevVal) return;

      pushUndoSnapshot(current, `Removed ${label || field}`);
      const updatedInfo = { ...current.personalInfo, [field]: '' };
      const nextResume: Resume = { ...current, personalInfo: updatedInfo };
      resumeRef.current = nextResume;

      dispatch({
        type: 'UPDATE_PERSONAL_INFO',
        payload: { [field]: '' },
      });

      scheduleBackendSave(nextResume, true);
    },
    [dispatch, scheduleBackendSave, pushUndoSnapshot, hideRevealedField, markInteracted]
  );

  // ---- Section-level mutations ----
  const updateSectionTitle = useCallback(
    (sectionId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      commitSectionsUpdate(sectionId, (section) => {
        if (section.type === 'custom') {
          const custom = (section.content as any)?.custom || {
            id: section.id,
            title: trimmed,
            content: '',
          };
          return {
            ...section,
            title: trimmed,
            content: { custom: { ...custom, title: trimmed } },
          };
        }
        return { ...section, title: trimmed };
      });
    },
    [commitSectionsUpdate]
  );

  const insertSectionOrdered = useCallback(
    (sections: ResumeSection[], sectionToInsert: ResumeSection, afterSectionId: string | null) => {
      const sorted = [...sections]
        .filter((s) => s.id !== sectionToInsert.id)
        .sort((a, b) => a.order - b.order);

      let insertIdx = sorted.length;
      if (afterSectionId) {
        const afterIdx = sorted.findIndex((s) => s.id === afterSectionId);
        if (afterIdx !== -1) insertIdx = afterIdx + 1;
      }

      const next = [
        ...sorted.slice(0, insertIdx),
        sectionToInsert,
        ...sorted.slice(insertIdx),
      ].map((s, idx) => ({ ...s, order: idx }));

      return next;
    },
    []
  );

  const restoreHiddenSectionAfter = useCallback(
    (afterSectionId: string | null, hiddenSectionId: string) => {
      const current = resumeRef.current;
      const hidden = current.sections.find((s) => s.id === hiddenSectionId);
      if (!hidden) return;
      const enabledCopy: ResumeSection = { ...hidden, enabled: true };
      const nextSections = insertSectionOrdered(current.sections, enabledCopy, afterSectionId);
      commitFullResume({ ...current, sections: nextSections }, { immediateSave: true });
    },
    [insertSectionOrdered, commitFullResume]
  );

  const addSectionAfter = useCallback(
    (afterSectionId: string | null, type: SectionType, customTitle?: string) => {
      const current = resumeRef.current;

      // If non-custom and a hidden section of that type already exists, restore & position it
      if (type !== 'custom') {
        const existingHidden = current.sections.find((s) => s.type === type && !s.enabled);
        if (existingHidden) {
          restoreHiddenSectionAfter(afterSectionId, existingHidden.id);
          return;
        }
      }

      const { section: starter, focusKey } = createStarterSection(
        type,
        current.sections.length,
        customTitle
      );
      const nextSections = insertSectionOrdered(current.sections, starter, afterSectionId);
      commitFullResume({ ...current, sections: nextSections }, { immediateSave: true });
      requestFocus(focusKey);
    },
    [insertSectionOrdered, commitFullResume, restoreHiddenSectionAfter, requestFocus]
  );

  const deleteSection = useCallback(
    (sectionId: string) => {
      const current = resumeRef.current;
      const target = current.sections.find((s) => s.id === sectionId);
      if (!target) return;

      const remaining = current.sections
        .filter((s) => s.id !== sectionId)
        .sort((a, b) => a.order - b.order)
        .map((s, idx) => ({ ...s, order: idx }));

      commitFullResume(
        { ...current, sections: remaining },
        { undoLabel: `Deleted "${target.title}"`, immediateSave: true }
      );
    },
    [commitFullResume]
  );

  const toggleSectionVisibility = useCallback(
    (sectionId: string) => {
      const current = resumeRef.current;
      const target = current.sections.find((s) => s.id === sectionId);
      if (!target) return;

      const nextEnabled = !target.enabled;
      const nextSections = current.sections.map((s) =>
        s.id === sectionId ? { ...s, enabled: nextEnabled } : s
      );
      commitFullResume(
        { ...current, sections: nextSections },
        {
          undoLabel: nextEnabled ? undefined : `Hid "${target.title}"`,
          immediateSave: true,
        }
      );
    },
    [commitFullResume]
  );

  const moveSection = useCallback(
    (sectionId: string, direction: 'up' | 'down') => {
      const current = resumeRef.current;
      const sorted = [...current.sections].sort((a, b) => a.order - b.order);
      const enabledIds = sorted.filter((s) => s.enabled).map((s) => s.id);
      const enabledIdx = enabledIds.indexOf(sectionId);
      const swapEnabledIdx = direction === 'up' ? enabledIdx - 1 : enabledIdx + 1;
      if (enabledIdx === -1 || swapEnabledIdx < 0 || swapEnabledIdx >= enabledIds.length) return;

      const targetSwapId = enabledIds[swapEnabledIdx];
      const fullIdxA = sorted.findIndex((s) => s.id === sectionId);
      const fullIdxB = sorted.findIndex((s) => s.id === targetSwapId);
      if (fullIdxA === -1 || fullIdxB === -1) return;

      const reordered = [...sorted];
      const [moved] = reordered.splice(fullIdxA, 1);
      reordered.splice(fullIdxB, 0, moved);
      const normalized = reordered.map((s, idx) => ({ ...s, order: idx }));

      commitFullResume({ ...current, sections: normalized }, { immediateSave: true });
    },
    [commitFullResume]
  );

  const duplicateSection = useCallback(
    (sectionId: string) => {
      const current = resumeRef.current;
      const target = current.sections.find((s) => s.id === sectionId);
      if (!target) return;

      const cloned: ResumeSection = {
        ...JSON.parse(JSON.stringify(target)),
        id: generateId(),
        title: `${target.title} (Copy)`,
      };
      const nextSections = insertSectionOrdered(current.sections, cloned, sectionId);
      commitFullResume({ ...current, sections: nextSections }, { immediateSave: true });
    },
    [insertSectionOrdered, commitFullResume]
  );

  // ---- Summary ----
  const updateSummary = useCallback(
    (sectionId: string, summary: string) => {
      commitSectionsUpdate(sectionId, (section) => ({
        ...section,
        content: { summary },
      }));
    },
    [commitSectionsUpdate]
  );

  // ---- Generic Repeatable Item CRUD / Reorder / Duplicate ----
  const addSectionItem = useCallback(
    (sectionId: string, afterItemId?: string) => {
      const current = resumeRef.current;
      const section = current.sections.find((s) => s.id === sectionId);
      if (!section) return;

      const newId = generateId();
      let focusKey = '';

      const insertInList = <T extends { id: string }>(list: T[], item: T): T[] => {
        if (!afterItemId) return [...list, item];
        const idx = list.findIndex((i) => i.id === afterItemId);
        if (idx === -1) return [...list, item];
        return [...list.slice(0, idx + 1), item, ...list.slice(idx + 1)];
      };

      commitSectionsUpdate(
        sectionId,
        (sec) => {
          const c = sec.content as any;
          switch (sec.type) {
            case 'experience': {
              const newItem: WorkExperience = {
                id: newId,
                jobTitle: '',
                company: '',
                location: '',
                startDate: '',
                endDate: '',
                current: false,
                description: '',
                achievements: [''],
              };
              focusKey = `exp:${newId}:jobTitle`;
              return {
                ...sec,
                content: { experiences: insertInList(c?.experiences || [], newItem) },
              };
            }
            case 'education': {
              const newItem: Education = {
                id: newId,
                degree: '',
                institution: '',
                location: '',
                startDate: '',
                endDate: '',
              };
              focusKey = `edu:${newId}:degree`;
              return {
                ...sec,
                content: { education: insertInList(c?.education || [], newItem) },
              };
            }
            case 'projects': {
              const newItem: Project = {
                id: newId,
                name: '',
                description: '',
                techStack: [],
                startDate: '',
                endDate: '',
                current: false,
                achievements: [''],
              };
              focusKey = `proj:${newId}:name`;
              return {
                ...sec,
                content: { projects: insertInList(c?.projects || [], newItem) },
              };
            }
            case 'certifications': {
              const newItem: Certification = {
                id: newId,
                name: '',
                issuer: '',
                issueDate: '',
              };
              focusKey = `cert:${newId}:name`;
              return {
                ...sec,
                content: { certifications: insertInList(c?.certifications || [], newItem) },
              };
            }
            case 'additional-info': {
              const newItem: AdditionalInfoItem = {
                id: newId,
                title: '',
                content: [''],
              };
              focusKey = `addinfo:${newId}:title`;
              return {
                ...sec,
                content: { additionalInfo: insertInList(c?.additionalInfo || [], newItem) },
              };
            }
            default:
              return sec;
          }
        },
        { immediateSave: true }
      );

      if (focusKey) requestFocus(focusKey);
    },
    [commitSectionsUpdate, requestFocus]
  );

  const deleteSectionItem = useCallback(
    (sectionId: string, itemId: string, label?: string) => {
      commitSectionsUpdate(
        sectionId,
        (sec) => {
          const c = sec.content as any;
          switch (sec.type) {
            case 'experience':
              return {
                ...sec,
                content: {
                  experiences: (c?.experiences || []).filter((i: any) => i.id !== itemId),
                },
              };
            case 'education':
              return {
                ...sec,
                content: {
                  education: (c?.education || []).filter((i: any) => i.id !== itemId),
                },
              };
            case 'projects':
              return {
                ...sec,
                content: {
                  projects: (c?.projects || []).filter((i: any) => i.id !== itemId),
                },
              };
            case 'certifications':
              return {
                ...sec,
                content: {
                  certifications: (c?.certifications || []).filter((i: any) => i.id !== itemId),
                },
              };
            case 'additional-info':
              return {
                ...sec,
                content: {
                  additionalInfo: (c?.additionalInfo || []).filter((i: any) => i.id !== itemId),
                },
              };
            default:
              return sec;
          }
        },
        { undoLabel: `Deleted ${label || 'entry'}`, immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const duplicateSectionItem = useCallback(
    (sectionId: string, itemId: string) => {
      const newId = generateId();
      const dupInList = <T extends { id: string }>(list: T[]): T[] => {
        const idx = list.findIndex((i) => i.id === itemId);
        if (idx === -1) return list;
        const clone: T = { ...JSON.parse(JSON.stringify(list[idx])), id: newId };
        return [...list.slice(0, idx + 1), clone, ...list.slice(idx + 1)];
      };

      commitSectionsUpdate(
        sectionId,
        (sec) => {
          const c = sec.content as any;
          switch (sec.type) {
            case 'experience':
              return { ...sec, content: { experiences: dupInList(c?.experiences || []) } };
            case 'education':
              return { ...sec, content: { education: dupInList(c?.education || []) } };
            case 'projects':
              return { ...sec, content: { projects: dupInList(c?.projects || []) } };
            case 'certifications':
              return { ...sec, content: { certifications: dupInList(c?.certifications || []) } };
            case 'additional-info':
              return { ...sec, content: { additionalInfo: dupInList(c?.additionalInfo || []) } };
            default:
              return sec;
          }
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const moveSectionItem = useCallback(
    (sectionId: string, itemId: string, direction: 'up' | 'down') => {
      const reorder = <T extends { id: string }>(list: T[]): T[] => {
        const idx = list.findIndex((i) => i.id === itemId);
        const target = direction === 'up' ? idx - 1 : idx + 1;
        if (idx === -1 || target < 0 || target >= list.length) return list;
        const next = [...list];
        const [item] = next.splice(idx, 1);
        next.splice(target, 0, item);
        return next;
      };

      commitSectionsUpdate(
        sectionId,
        (sec) => {
          const c = sec.content as any;
          switch (sec.type) {
            case 'experience':
              return { ...sec, content: { experiences: reorder(c?.experiences || []) } };
            case 'education':
              return { ...sec, content: { education: reorder(c?.education || []) } };
            case 'projects':
              return { ...sec, content: { projects: reorder(c?.projects || []) } };
            case 'certifications':
              return { ...sec, content: { certifications: reorder(c?.certifications || []) } };
            case 'additional-info':
              return { ...sec, content: { additionalInfo: reorder(c?.additionalInfo || []) } };
            default:
              return sec;
          }
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  // ---- Experience ----
  const updateExperienceField = useCallback(
    (
      sectionId: string,
      expId: string,
      field: keyof WorkExperience,
      value: any,
      undoLabel?: string
    ) => {
      if (value === '') hideRevealedField(`exp:${expId}:${String(field)}`);
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const experiences: WorkExperience[] = (section.content as any)?.experiences || [];
          const updated = experiences.map((exp) =>
            exp.id === expId ? { ...exp, [field]: value } : exp
          );
          return { ...section, content: { experiences: updated } };
        },
        undoLabel ? { undoLabel, immediateSave: true } : undefined
      );
    },
    [commitSectionsUpdate, hideRevealedField]
  );

  const updateExperienceDates = useCallback(
    (
      sectionId: string,
      expId: string,
      dates: { startDate: string; endDate: string; current: boolean }
    ) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const experiences: WorkExperience[] = (section.content as any)?.experiences || [];
          const updated = experiences.map((exp) =>
            exp.id === expId
              ? {
                  ...exp,
                  startDate: dates.startDate,
                  endDate: dates.current ? '' : dates.endDate,
                  current: dates.current,
                }
              : exp
          );
          return { ...section, content: { experiences: updated } };
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const updateExperienceBullet = useCallback(
    (sectionId: string, expId: string, bulletIndex: number, value: string) => {
      commitSectionsUpdate(sectionId, (section) => {
        const experiences: WorkExperience[] = (section.content as any)?.experiences || [];
        const updated = experiences.map((exp) => {
          if (exp.id !== expId) return exp;
          const achievements = [...(exp.achievements || [])];
          achievements[bulletIndex] = value;
          return { ...exp, achievements };
        });
        return { ...section, content: { experiences: updated } };
      });
    },
    [commitSectionsUpdate]
  );

  const insertExperienceBullet = useCallback(
    (sectionId: string, expId: string, afterIndex: number, initialValue = '') => {
      const insertIdx = Math.max(0, afterIndex + 1);
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const experiences: WorkExperience[] = (section.content as any)?.experiences || [];
          const updated = experiences.map((exp) => {
            if (exp.id !== expId) return exp;
            const achievements = [...(exp.achievements || [])];
            const clampedIdx = Math.min(insertIdx, achievements.length);
            achievements.splice(clampedIdx, 0, initialValue);
            return { ...exp, achievements };
          });
          return { ...section, content: { experiences: updated } };
        },
        { immediateSave: true }
      );
      requestFocus(`exp-bullet:${expId}:${insertIdx}`);
    },
    [commitSectionsUpdate, requestFocus]
  );

  const deleteExperienceBullet = useCallback(
    (sectionId: string, expId: string, bulletIndex: number) => {
      const current = resumeRef.current;
      const sec = current.sections.find((s) => s.id === sectionId);
      const exp = ((sec?.content as any)?.experiences || []).find((e: any) => e.id === expId);
      const prevText: string = exp?.achievements?.[bulletIndex] || '';

      commitSectionsUpdate(
        sectionId,
        (section) => {
          const experiences: WorkExperience[] = (section.content as any)?.experiences || [];
          const updated = experiences.map((item) => {
            if (item.id !== expId) return item;
            const achievements = (item.achievements || []).filter((_, i) => i !== bulletIndex);
            return { ...item, achievements };
          });
          return { ...section, content: { experiences: updated } };
        },
        prevText.trim() ? { undoLabel: 'Deleted bullet point', immediateSave: true } : { immediateSave: true }
      );

      if (bulletIndex > 0) {
        requestFocus(`exp-bullet:${expId}:${bulletIndex - 1}`);
      }
    },
    [commitSectionsUpdate, requestFocus]
  );

  // ---- Education ----
  const updateEducationField = useCallback(
    (
      sectionId: string,
      eduId: string,
      field: keyof Education,
      value: any,
      undoLabel?: string
    ) => {
      if (value === '' || (Array.isArray(value) && value.length === 0)) {
        hideRevealedField(`edu:${eduId}:${String(field)}`);
      }
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const education: Education[] = (section.content as any)?.education || [];
          const updated = education.map((edu) =>
            edu.id === eduId ? { ...edu, [field]: value } : edu
          );
          return { ...section, content: { education: updated } };
        },
        undoLabel ? { undoLabel, immediateSave: true } : undefined
      );
    },
    [commitSectionsUpdate, hideRevealedField]
  );

  const updateEducationDates = useCallback(
    (sectionId: string, eduId: string, dates: { startDate: string; endDate: string }) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const education: Education[] = (section.content as any)?.education || [];
          const updated = education.map((edu) =>
            edu.id === eduId
              ? { ...edu, startDate: dates.startDate, endDate: dates.endDate }
              : edu
          );
          return { ...section, content: { education: updated } };
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  // ---- Projects ----
  const updateProjectField = useCallback(
    (
      sectionId: string,
      projectId: string,
      field: keyof Project,
      value: any,
      undoLabel?: string
    ) => {
      if (value === '' || (Array.isArray(value) && value.length === 0)) {
        hideRevealedField(`proj:${projectId}:${String(field)}`);
      }
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const projects: Project[] = (section.content as any)?.projects || [];
          const updated = projects.map((proj) =>
            proj.id === projectId ? { ...proj, [field]: value } : proj
          );
          return { ...section, content: { projects: updated } };
        },
        undoLabel ? { undoLabel, immediateSave: true } : undefined
      );
    },
    [commitSectionsUpdate, hideRevealedField]
  );

  const updateProjectDates = useCallback(
    (
      sectionId: string,
      projectId: string,
      dates: { startDate: string; endDate: string; current: boolean }
    ) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const projects: Project[] = (section.content as any)?.projects || [];
          const updated = projects.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  startDate: dates.startDate,
                  endDate: dates.current ? '' : dates.endDate,
                  current: dates.current,
                }
              : proj
          );
          return { ...section, content: { projects: updated } };
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const updateProjectBullet = useCallback(
    (sectionId: string, projectId: string, bulletIndex: number, value: string) => {
      commitSectionsUpdate(sectionId, (section) => {
        const projects: Project[] = (section.content as any)?.projects || [];
        const updated = projects.map((proj) => {
          if (proj.id !== projectId) return proj;
          const achievements = [...(proj.achievements || [])];
          achievements[bulletIndex] = value;
          return { ...proj, achievements };
        });
        return { ...section, content: { projects: updated } };
      });
    },
    [commitSectionsUpdate]
  );

  const insertProjectBullet = useCallback(
    (sectionId: string, projectId: string, afterIndex: number, initialValue = '') => {
      const insertIdx = Math.max(0, afterIndex + 1);
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const projects: Project[] = (section.content as any)?.projects || [];
          const updated = projects.map((proj) => {
            if (proj.id !== projectId) return proj;
            const achievements = [...(proj.achievements || [])];
            const clampedIdx = Math.min(insertIdx, achievements.length);
            achievements.splice(clampedIdx, 0, initialValue);
            return { ...proj, achievements };
          });
          return { ...section, content: { projects: updated } };
        },
        { immediateSave: true }
      );
      requestFocus(`proj-bullet:${projectId}:${insertIdx}`);
    },
    [commitSectionsUpdate, requestFocus]
  );

  const deleteProjectBullet = useCallback(
    (sectionId: string, projectId: string, bulletIndex: number) => {
      const current = resumeRef.current;
      const sec = current.sections.find((s) => s.id === sectionId);
      const proj = ((sec?.content as any)?.projects || []).find((p: any) => p.id === projectId);
      const prevText: string = proj?.achievements?.[bulletIndex] || '';

      commitSectionsUpdate(
        sectionId,
        (section) => {
          const projects: Project[] = (section.content as any)?.projects || [];
          const updated = projects.map((item) => {
            if (item.id !== projectId) return item;
            const achievements = (item.achievements || []).filter((_, i) => i !== bulletIndex);
            return { ...item, achievements };
          });
          return { ...section, content: { projects: updated } };
        },
        prevText.trim()
          ? { undoLabel: 'Deleted highlight', immediateSave: true }
          : { immediateSave: true }
      );

      if (bulletIndex > 0) {
        requestFocus(`proj-bullet:${projectId}:${bulletIndex - 1}`);
      }
    },
    [commitSectionsUpdate, requestFocus]
  );

  // ---- Certifications ----
  const updateCertificationField = useCallback(
    (
      sectionId: string,
      certId: string,
      field: keyof Certification,
      value: any,
      undoLabel?: string
    ) => {
      if (value === '') hideRevealedField(`cert:${certId}:${String(field)}`);
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const certifications: Certification[] = (section.content as any)?.certifications || [];
          const updated = certifications.map((cert) =>
            cert.id === certId ? { ...cert, [field]: value } : cert
          );
          return { ...section, content: { certifications: updated } };
        },
        undoLabel ? { undoLabel, immediateSave: true } : undefined
      );
    },
    [commitSectionsUpdate, hideRevealedField]
  );

  const updateCertificationDates = useCallback(
    (sectionId: string, certId: string, dates: { issueDate: string; expiryDate: string }) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const certifications: Certification[] = (section.content as any)?.certifications || [];
          const updated = certifications.map((cert) =>
            cert.id === certId
              ? { ...cert, issueDate: dates.issueDate, expiryDate: dates.expiryDate }
              : cert
          );
          return { ...section, content: { certifications: updated } };
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  // ---- Additional Info ----
  const updateAdditionalInfoField = useCallback(
    (
      sectionId: string,
      itemId: string,
      field: keyof AdditionalInfoItem,
      value: any,
      undoLabel?: string
    ) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const additionalInfo: AdditionalInfoItem[] =
            (section.content as any)?.additionalInfo || [];
          const updated = additionalInfo.map((item) =>
            item.id === itemId ? { ...item, [field]: value } : item
          );
          return { ...section, content: { additionalInfo: updated } };
        },
        undoLabel ? { undoLabel, immediateSave: true } : undefined
      );
    },
    [commitSectionsUpdate]
  );

  const insertAdditionalInfoLine = useCallback(
    (sectionId: string, itemId: string, afterIndex: number, initialValue = '') => {
      const insertIdx = Math.max(0, afterIndex + 1);
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const additionalInfo: AdditionalInfoItem[] =
            (section.content as any)?.additionalInfo || [];
          const updated = additionalInfo.map((item) => {
            if (item.id !== itemId) return item;
            const lines = [...(item.content || [])];
            lines.splice(Math.min(insertIdx, lines.length), 0, initialValue);
            return { ...item, content: lines };
          });
          return { ...section, content: { additionalInfo: updated } };
        },
        { immediateSave: true }
      );
      requestFocus(`addinfo-line:${itemId}:${insertIdx}`);
    },
    [commitSectionsUpdate, requestFocus]
  );

  const deleteAdditionalInfoLine = useCallback(
    (sectionId: string, itemId: string, lineIndex: number) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const additionalInfo: AdditionalInfoItem[] =
            (section.content as any)?.additionalInfo || [];
          const updated = additionalInfo.map((item) => {
            if (item.id !== itemId) return item;
            const lines = (item.content || []).filter((_, i) => i !== lineIndex);
            return { ...item, content: lines };
          });
          return { ...section, content: { additionalInfo: updated } };
        },
        { undoLabel: 'Deleted item line', immediateSave: true }
      );
      if (lineIndex > 0) {
        requestFocus(`addinfo-line:${itemId}:${lineIndex - 1}`);
      }
    },
    [commitSectionsUpdate, requestFocus]
  );

  // ---- Custom Section ----
  const updateCustomSectionItem = useCallback(
    (sectionId: string, itemIndex: number, value: string) => {
      commitSectionsUpdate(sectionId, (section) => {
        const custom = (section.content as any)?.custom || {
          id: section.id,
          title: section.title,
          content: '',
        };
        const lines = (custom.content || '').split('\n');
        lines[itemIndex] = value;
        return {
          ...section,
          content: {
            custom: {
              ...custom,
              content: lines.join('\n'),
            },
          },
        };
      });
    },
    [commitSectionsUpdate]
  );

  const insertCustomSectionLine = useCallback(
    (sectionId: string, afterIndex: number, initialValue = '') => {
      const insertIdx = Math.max(0, afterIndex + 1);
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const custom = (section.content as any)?.custom || {
            id: section.id,
            title: section.title,
            content: '',
          };
          const lines = custom.content ? custom.content.split('\n') : [];
          lines.splice(Math.min(insertIdx, lines.length), 0, initialValue);
          return {
            ...section,
            content: {
              custom: {
                ...custom,
                content: lines.join('\n'),
              },
            },
          };
        },
        { immediateSave: true }
      );
      requestFocus(`custom:${sectionId}:${insertIdx}`);
    },
    [commitSectionsUpdate, requestFocus]
  );

  const deleteCustomSectionLine = useCallback(
    (sectionId: string, lineIndex: number) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const custom = (section.content as any)?.custom || {
            id: section.id,
            title: section.title,
            content: '',
          };
          const lines = (custom.content || '').split('\n').filter((_: string, i: number) => i !== lineIndex);
          return {
            ...section,
            content: {
              custom: {
                ...custom,
                content: lines.join('\n'),
              },
            },
          };
        },
        { undoLabel: 'Deleted line', immediateSave: true }
      );
      if (lineIndex > 0) {
        requestFocus(`custom:${sectionId}:${lineIndex - 1}`);
      }
    },
    [commitSectionsUpdate, requestFocus]
  );

  // ---- Skills ----
  const addSkill = useCallback(
    (
      sectionId: string,
      category: string,
      name: string,
      level: Skill['level'] = 'intermediate'
    ) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newSkill: Skill = {
        id: generateId(),
        name: trimmed,
        category: category.trim() || 'Other',
        level,
      };
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const skills: Skill[] = (section.content as any)?.skills || [];
          return {
            ...section,
            content: { ...(section.content as any), skills: [...skills, newSkill] },
          };
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const updateSkillName = useCallback(
    (sectionId: string, skillId: string, name: string) => {
      const trimmed = name.trim();
      commitSectionsUpdate(sectionId, (section) => {
        const skills: Skill[] = (section.content as any)?.skills || [];
        const updated = trimmed
          ? skills.map((s) => (s.id === skillId ? { ...s, name: trimmed } : s))
          : skills.filter((s) => s.id !== skillId);
        return {
          ...section,
          content: { ...(section.content as any), skills: updated },
        };
      });
    },
    [commitSectionsUpdate]
  );

  const deleteSkill = useCallback(
    (sectionId: string, skillId: string) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const skills: Skill[] = (section.content as any)?.skills || [];
          return {
            ...section,
            content: {
              ...(section.content as any),
              skills: skills.filter((s) => s.id !== skillId),
            },
          };
        },
        { undoLabel: 'Removed skill', immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const renameSkillCategory = useCallback(
    (sectionId: string, oldCategoryDisplay: string, newCategoryDisplay: string) => {
      const trimmed = newCategoryDisplay.trim();
      if (!trimmed || trimmed === oldCategoryDisplay) return;
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const content = section.content as any;
          const skills: Skill[] = content?.skills || [];
          const customMap: Record<string, string> | undefined = content?.skillCategories;
          const updatedSkills = skills.map((skill) => {
            const display = resolveSkillCategoryDisplayName(skill.category, customMap, skill.id);
            if (display === oldCategoryDisplay) {
              return { ...skill, category: trimmed };
            }
            return skill;
          });
          const nextCustomMap = customMap ? { ...customMap } : undefined;
          if (nextCustomMap) {
            skills.forEach((skill) => {
              const display = resolveSkillCategoryDisplayName(skill.category, customMap, skill.id);
              if (display === oldCategoryDisplay) {
                nextCustomMap[skill.id] = trimmed;
              }
            });
          }
          return {
            ...section,
            content: {
              ...content,
              skills: updatedSkills,
              ...(nextCustomMap ? { skillCategories: nextCustomMap } : {}),
            },
          };
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const addSkillCategory = useCallback(
    (sectionId: string, categoryName = 'New Category') => {
      const newSkillId = generateId();
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const content = section.content as any;
          const skills: Skill[] = content?.skills || [];
          const existingNames = new Set(
            skills.map((s) =>
              resolveSkillCategoryDisplayName(s.category, content?.skillCategories, s.id)
            )
          );
          let uniqueCat = categoryName.trim() || 'New Category';
          let counter = 2;
          while (existingNames.has(uniqueCat)) {
            uniqueCat = `${categoryName} ${counter++}`;
          }
          const newSkill: Skill = {
            id: newSkillId,
            name: 'New Skill',
            category: uniqueCat,
            level: 'intermediate',
          };
          return {
            ...section,
            content: { ...content, skills: [...skills, newSkill] },
          };
        },
        { immediateSave: true }
      );
      requestFocus(`skill:${newSkillId}`);
    },
    [commitSectionsUpdate, requestFocus]
  );

  const deleteSkillCategory = useCallback(
    (sectionId: string, categoryDisplay: string) => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const content = section.content as any;
          const skills: Skill[] = content?.skills || [];
          const filtered = skills.filter(
            (s) =>
              resolveSkillCategoryDisplayName(s.category, content?.skillCategories, s.id) !==
              categoryDisplay
          );
          return {
            ...section,
            content: { ...content, skills: filtered },
          };
        },
        { undoLabel: `Deleted "${categoryDisplay}"`, immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const moveSkillCategory = useCallback(
    (sectionId: string, categoryDisplay: string, direction: 'up' | 'down') => {
      commitSectionsUpdate(
        sectionId,
        (section) => {
          const content = section.content as any;
          const skills: Skill[] = content?.skills || [];
          const order: string[] = [];
          const groups = new Map<string, Skill[]>();
          skills.forEach((s) => {
            const disp = resolveSkillCategoryDisplayName(s.category, content?.skillCategories, s.id);
            if (!groups.has(disp)) {
              order.push(disp);
              groups.set(disp, []);
            }
            groups.get(disp)!.push(s);
          });
          const idx = order.indexOf(categoryDisplay);
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (idx === -1 || targetIdx < 0 || targetIdx >= order.length) return section;
          const [moved] = order.splice(idx, 1);
          order.splice(targetIdx, 0, moved);
          const flattened = order.flatMap((cat) => groups.get(cat) || []);
          return {
            ...section,
            content: { ...content, skills: flattened },
          };
        },
        { immediateSave: true }
      );
    },
    [commitSectionsUpdate]
  );

  const focusSection = useCallback(
    (sectionTarget: string) => {
      onFocusSection?.(sectionTarget);
    },
    [onFocusSection]
  );

  return (
    <CanvasEditContext.Provider
      value={{
        enabled,
        canvasScale,
        isEditingField,
        activeFieldLabel,
        setEditingField,
        focusSection,
        selectedTarget,
        setSelectedTarget,
        patchSelectedTarget,
        pendingFocusKey,
        requestFocus,
        consumeFocus,
        preserveFocusOnUnmount,
        revealField,
        hideRevealedField,
        isFieldRevealed,
        undoNotice,
        triggerCanvasUndo,
        dismissUndoNotice,
        getSectionOrderInfo,
        getItemOrderInfo,
        isLastSectionFragment,
        getAvailableSectionsToAdd,
        updatePersonalInfoField,
        removePersonalInfoField,
        updateSectionTitle,
        addSectionAfter,
        restoreHiddenSectionAfter,
        deleteSection,
        toggleSectionVisibility,
        moveSection,
        duplicateSection,
        updateSummary,
        addSectionItem,
        deleteSectionItem,
        duplicateSectionItem,
        moveSectionItem,
        updateExperienceField,
        updateExperienceDates,
        updateExperienceBullet,
        insertExperienceBullet,
        deleteExperienceBullet,
        updateEducationField,
        updateEducationDates,
        updateProjectField,
        updateProjectDates,
        updateProjectBullet,
        insertProjectBullet,
        deleteProjectBullet,
        updateCertificationField,
        updateCertificationDates,
        updateAdditionalInfoField,
        insertAdditionalInfoLine,
        deleteAdditionalInfoLine,
        updateCustomSectionItem,
        insertCustomSectionLine,
        deleteCustomSectionLine,
        addSkill,
        updateSkillName,
        deleteSkill,
        renameSkillCategory,
        addSkillCategory,
        deleteSkillCategory,
        moveSkillCategory,
      }}
    >
      {children}
    </CanvasEditContext.Provider>
  );
};
