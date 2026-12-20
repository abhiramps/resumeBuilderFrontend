import React, { createContext, useContext, useCallback, useRef, useEffect, useState } from 'react';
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
    Resume,
    ResumeSection,
} from '../types/resume.types';

export interface CanvasEditContextValue {
    /** Whether direct inline editing on the canvas is currently enabled */
    enabled: boolean;
    /** True while an inline field is actively focused (pauses re-pagination) */
    isEditingField: boolean;
    /** Toggle active field focus state */
    setEditingField: (active: boolean) => void;
    /** Jump to & expand a section in the left sidebar (e.g. when clicking dates or skills) */
    focusSection: (sectionTarget: string) => void;
    /** Commit a PersonalInfo field change */
    updatePersonalInfoField: (field: keyof PersonalInfo, value: string) => void;
    /** Commit a section title rename */
    updateSectionTitle: (sectionId: string, title: string) => void;
    /** Commit a summary text change */
    updateSummary: (sectionId: string, summary: string) => void;
    /** Commit a field change on a work experience entry (by exp.id) */
    updateExperienceField: (
        sectionId: string,
        expId: string,
        field: keyof WorkExperience,
        value: any
    ) => void;
    /** Commit a single achievement bullet point on a work experience entry */
    updateExperienceBullet: (
        sectionId: string,
        expId: string,
        bulletIndex: number,
        value: string
    ) => void;
    /** Commit a field change on an education entry (by edu.id) */
    updateEducationField: (
        sectionId: string,
        eduId: string,
        field: keyof Education,
        value: any
    ) => void;
    /** Commit a field change on a project entry (by project.id) */
    updateProjectField: (
        sectionId: string,
        projectId: string,
        field: keyof Project,
        value: any
    ) => void;
    /** Commit a single highlight bullet on a project entry */
    updateProjectBullet: (
        sectionId: string,
        projectId: string,
        bulletIndex: number,
        value: string
    ) => void;
    /** Commit a field change on a certification entry (by cert.id) */
    updateCertificationField: (
        sectionId: string,
        certId: string,
        field: keyof Certification,
        value: any
    ) => void;
    /** Commit a field change on an additional-info item (by item.id) */
    updateAdditionalInfoField: (
        sectionId: string,
        itemId: string,
        field: keyof AdditionalInfoItem,
        value: any
    ) => void;
    /** Commit a single line item in a custom section */
    updateCustomSectionItem: (
        sectionId: string,
        itemIndex: number,
        value: string
    ) => void;
}

const CanvasEditContext = createContext<CanvasEditContextValue | null>(null);

export const useCanvasEdit = (): CanvasEditContextValue | null => {
    return useContext(CanvasEditContext);
};

interface CanvasEditProviderProps {
    enabled: boolean;
    onFocusSection?: (sectionTarget: string) => void;
    onEditingFieldChange?: (isEditing: boolean) => void;
    children: React.ReactNode;
}

export const CanvasEditProvider: React.FC<CanvasEditProviderProps> = ({
    enabled,
    onFocusSection,
    onEditingFieldChange,
    children,
}) => {
    const { resume, dispatch } = useResumeContext();
    const { currentResume, updateResume } = useResumeBackend();

    const [isEditingField, setIsEditingFieldState] = useState(false);
    const resumeRef = useRef<Resume>(resume);
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pendingSaveFnRef = useRef<(() => void) | null>(null);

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
        };
    }, []);

    const setEditingField = useCallback(
        (active: boolean) => {
            setIsEditingFieldState(active);
            onEditingFieldChange?.(active);
        },
        [onEditingFieldChange]
    );

    const scheduleBackendSave = useCallback(
        (nextResume: Resume) => {
            if (!currentResume) return;
            if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current);
            }
            const commit = () => {
                pendingSaveFnRef.current = null;
                saveTimerRef.current = null;
                const content = frontendResumeToBackendContent(nextResume);
                Promise.resolve(updateResume({ content })).catch(() => {});
            };
            pendingSaveFnRef.current = commit;
            saveTimerRef.current = setTimeout(commit, 600);
        },
        [currentResume, updateResume]
    );

    const commitSectionsUpdate = useCallback(
        (sectionId: string, updater: (section: ResumeSection) => ResumeSection) => {
            const current = resumeRef.current;
            const target = current.sections.find((s) => s.id === sectionId);
            if (!target) return;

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
                    },
                },
            });

            scheduleBackendSave(nextResume);
        },
        [dispatch, scheduleBackendSave]
    );

    const updatePersonalInfoField = useCallback(
        (field: keyof PersonalInfo, value: string) => {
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
        [dispatch, scheduleBackendSave]
    );

    const updateSectionTitle = useCallback(
        (sectionId: string, title: string) => {
            const trimmed = title.trim();
            if (!trimmed) return;
            commitSectionsUpdate(sectionId, (section) => {
                if (section.type === 'custom') {
                    const custom = (section.content as any)?.custom || { id: section.id, title: trimmed, content: '' };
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

    const updateSummary = useCallback(
        (sectionId: string, summary: string) => {
            commitSectionsUpdate(sectionId, (section) => ({
                ...section,
                content: { summary },
            }));
        },
        [commitSectionsUpdate]
    );

    const updateExperienceField = useCallback(
        (sectionId: string, expId: string, field: keyof WorkExperience, value: any) => {
            commitSectionsUpdate(sectionId, (section) => {
                const experiences: WorkExperience[] = (section.content as any)?.experiences || [];
                const updated = experiences.map((exp) =>
                    exp.id === expId ? { ...exp, [field]: value } : exp
                );
                return { ...section, content: { experiences: updated } };
            });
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

    const updateEducationField = useCallback(
        (sectionId: string, eduId: string, field: keyof Education, value: any) => {
            commitSectionsUpdate(sectionId, (section) => {
                const education: Education[] = (section.content as any)?.education || [];
                const updated = education.map((edu) =>
                    edu.id === eduId ? { ...edu, [field]: value } : edu
                );
                return { ...section, content: { education: updated } };
            });
        },
        [commitSectionsUpdate]
    );

    const updateProjectField = useCallback(
        (sectionId: string, projectId: string, field: keyof Project, value: any) => {
            commitSectionsUpdate(sectionId, (section) => {
                const projects: Project[] = (section.content as any)?.projects || [];
                const updated = projects.map((proj) =>
                    proj.id === projectId ? { ...proj, [field]: value } : proj
                );
                return { ...section, content: { projects: updated } };
            });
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

    const updateCertificationField = useCallback(
        (sectionId: string, certId: string, field: keyof Certification, value: any) => {
            commitSectionsUpdate(sectionId, (section) => {
                const certifications: Certification[] = (section.content as any)?.certifications || [];
                const updated = certifications.map((cert) =>
                    cert.id === certId ? { ...cert, [field]: value } : cert
                );
                return { ...section, content: { certifications: updated } };
            });
        },
        [commitSectionsUpdate]
    );

    const updateAdditionalInfoField = useCallback(
        (sectionId: string, itemId: string, field: keyof AdditionalInfoItem, value: any) => {
            commitSectionsUpdate(sectionId, (section) => {
                const additionalInfo: AdditionalInfoItem[] = (section.content as any)?.additionalInfo || [];
                const updated = additionalInfo.map((item) =>
                    item.id === itemId ? { ...item, [field]: value } : item
                );
                return { ...section, content: { additionalInfo: updated } };
            });
        },
        [commitSectionsUpdate]
    );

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
                isEditingField,
                setEditingField,
                focusSection,
                updatePersonalInfoField,
                updateSectionTitle,
                updateSummary,
                updateExperienceField,
                updateExperienceBullet,
                updateEducationField,
                updateProjectField,
                updateProjectBullet,
                updateCertificationField,
                updateAdditionalInfoField,
                updateCustomSectionItem,
            }}
        >
            {children}
        </CanvasEditContext.Provider>
    );
};
