/**
 * Resume Converter Utilities
 * Convert between frontend Resume format and backend API format
 */

import type { Resume, BackendResume, ResumeContent, ResumeSection, TemplateType } from '../types/resume.types';
import type { ResumeResponse } from '../types/api.types';
import { createDefaultResume } from '../constants/defaultResume';

/**
 * Convert backend resume response to frontend Resume format
 */
export const backendToFrontendResume = (backendResume: ResumeResponse | BackendResume): Resume => {
    const content: any = backendResume.content || {};

    // Convert content to sections
    const sections: ResumeSection[] = [];
    let order = 0;

    // Summary section
    if (content.summary) {
        sections.push({
            id: 'summary',
            type: 'summary',
            title: 'Professional Summary',
            enabled: true,
            order: order++,
            content: { summary: content.summary },
        });
    }

    // Experience section
    if (content.experience && content.experience.length > 0) {
        sections.push({
            id: 'experience',
            type: 'experience',
            title: 'Work Experience',
            enabled: true,
            order: order++,
            content: { experiences: content.experience },
        });
    }

    // Projects section
    if (content.projects && content.projects.length > 0) {
        sections.push({
            id: 'projects',
            type: 'projects',
            title: 'Projects',
            enabled: true,
            order: order++,
            content: { projects: content.projects },
        });
    }

    // Skills section
    if (content.skills && content.skills.length > 0) {
        // Convert SkillItem to Skill by ensuring category and level are valid types
        const skills = content.skills.map((skill: any) => ({
            id: skill.id,
            name: skill.name,
            category: (skill.category as any) || 'other',
            level: skill.level || 'intermediate',
        }));
        sections.push({
            id: 'skills',
            type: 'skills',
            title: 'Skills',
            enabled: true,
            order: order++,
            content: { skills },
        });
    }

    // Education section
    if (content.education && content.education.length > 0) {
        sections.push({
            id: 'education',
            type: 'education',
            title: 'Education',
            enabled: true,
            order: order++,
            content: { education: content.education },
        });
    }

    // Certifications section
    if (content.certifications && content.certifications.length > 0) {
        sections.push({
            id: 'certifications',
            type: 'certifications',
            title: 'Certifications',
            enabled: true,
            order: order++,
            content: { certifications: content.certifications },
        });
    }

    // Additional info section
    if (content.additionalInfo && content.additionalInfo.length > 0) {
        sections.push({
            id: 'additional-info',
            type: 'additional-info',
            title: 'Additional Information',
            enabled: true,
            order: order++,
            content: { additionalInfo: content.additionalInfo },
        });
    }

    // Custom sections
    if (content.customSections && content.customSections.length > 0) {
        content.customSections.forEach((customSection: any) => {
            sections.push({
                id: customSection.id,
                type: 'custom',
                title: customSection.title,
                enabled: true,
                order: customSection.order || order++,
                content: { custom: customSection },
            });
        });
    }

    const storedLayout = content.layout || {};

    return {
        id: backendResume.id,
        personalInfo: content.personalInfo || {
            fullName: '',
            title: '',
            email: '',
            phone: '',
            location: '',
        },
        sections,
        layout: {
            pageMargins: {
                top: storedLayout.pageMargins?.top ?? 0.5,
                right: storedLayout.pageMargins?.right ?? 0.5,
                bottom: storedLayout.pageMargins?.bottom ?? 0.5,
                left: storedLayout.pageMargins?.left ?? 0.5,
            },
            sectionSpacing: storedLayout.sectionSpacing ?? 16,
            lineHeight: storedLayout.lineHeight ?? 1.35,
            fontSize: {
                name: storedLayout.fontSize?.name ?? 22,
                title: storedLayout.fontSize?.title ?? 12,
                sectionHeader: storedLayout.fontSize?.sectionHeader ?? 12,
                body: storedLayout.fontSize?.body ?? 10,
            },
            fontFamily: storedLayout.fontFamily || 'Arial, Helvetica, sans-serif',
            colors: {
                primary: storedLayout.colors?.primary || '#2c3e50',
                secondary: storedLayout.colors?.secondary || '#555555',
                text: storedLayout.colors?.text || '#333333',
            },
        },
        template: (backendResume.templateId as any) || 'professional',
        createdAt: backendResume.createdAt,
        updatedAt: backendResume.updatedAt,
    };
};

/**
 * Convert a full backend ResumeResponse into the editor's frontend Resume state,
 * preserving sectionOrder metadata, disabled sections, custom sections, layout,
 * and template selection.
 */
export const backendResumeToEditorResume = (backendResume: ResumeResponse): Resume => {
    const defaultResume = createDefaultResume();
    const content = backendResume.content;
    const resolvedTemplate = (backendResume.templateId || defaultResume.template) as TemplateType;

    if (!content) {
        return {
            ...defaultResume,
            id: backendResume.id,
            template: resolvedTemplate,
            createdAt: backendResume.createdAt,
            updatedAt: backendResume.updatedAt,
        };
    }

    let updatedSections: ResumeSection[] = [];
    if (content.sectionOrder && content.sectionOrder.length > 0) {
        updatedSections = content.sectionOrder.map((metadata) => {
            let sectionContent: any = {};
            switch (metadata.type) {
                case 'summary':
                    sectionContent = { summary: content.summary || '' };
                    break;
                case 'experience':
                    sectionContent = { experiences: content.experience || [] };
                    break;
                case 'education':
                    sectionContent = { education: content.education || [] };
                    break;
                case 'skills':
                    sectionContent = {
                        skills: (content.skills || []).map((skill: any) => ({
                            ...skill,
                            category: (skill.category as any) || 'other',
                            level: skill.level || 'intermediate',
                        })),
                    };
                    break;
                case 'projects':
                    sectionContent = { projects: content.projects || [] };
                    break;
                case 'certifications':
                    sectionContent = { certifications: content.certifications || [] };
                    break;
                case 'additional-info':
                    sectionContent = { additionalInfo: content.additionalInfo || [] };
                    break;
                case 'custom': {
                    const customSectionData = content.customSections?.find(
                        (cs) => cs.id === metadata.id || cs.title === metadata.title
                    );
                    sectionContent = {
                        custom: {
                            id: metadata.id,
                            title: customSectionData?.title || metadata.title,
                            content: customSectionData?.content || '',
                        },
                    };
                    break;
                }
            }

            return {
                id: metadata.id,
                type: metadata.type as any,
                title: metadata.title,
                enabled: metadata.enabled,
                order: metadata.order,
                content: sectionContent,
            };
        });
        updatedSections.sort((a, b) => a.order - b.order);
    } else {
        updatedSections = defaultResume.sections.map((section) => {
            if (section.type === 'summary')
                return { ...section, content: { summary: content.summary || '' } };
            if (section.type === 'experience')
                return { ...section, content: { experiences: content.experience || [] } };
            if (section.type === 'education')
                return { ...section, content: { education: content.education || [] } };
            if (section.type === 'skills')
                return {
                    ...section,
                    content: {
                        skills: (content.skills || []).map((skill: any) => ({
                            ...skill,
                            category: (skill.category as any) || 'other',
                            level: skill.level || 'intermediate',
                        })),
                    },
                };
            if (section.type === 'projects')
                return { ...section, content: { projects: content.projects || [] } };
            if (section.type === 'certifications')
                return {
                    ...section,
                    content: { certifications: content.certifications || [] },
                };
            if (section.type === 'additional-info')
                return {
                    ...section,
                    content: { additionalInfo: content.additionalInfo || [] },
                };
            return section;
        });

        if (content.customSections && content.customSections.length > 0) {
            content.customSections.forEach((cs, idx) => {
                updatedSections.push({
                    id: cs.id || `custom-${idx}`,
                    type: 'custom' as const,
                    title: cs.title || 'Custom Section',
                    enabled: true,
                    order: cs.order ?? updatedSections.length,
                    content: {
                        custom: {
                            id: cs.id || `custom-${idx}`,
                            title: cs.title || 'Custom Section',
                            content: cs.content || '',
                        },
                    },
                });
            });
        }
    }

    return {
        ...defaultResume,
        id: backendResume.id,
        template: resolvedTemplate,
        personalInfo: content.personalInfo || defaultResume.personalInfo,
        sections: updatedSections,
        layout: content.layout || defaultResume.layout,
        createdAt: backendResume.createdAt,
        updatedAt: backendResume.updatedAt,
    };
};

/**
 * Map a frontend Resume to the backend content shape used by the editors'
 * `saveToBackend` helpers. Differs from `frontendToBackendContent`:
 *   - Includes `sectionOrder` metadata so the backend can preserve order.
 *   - Persists content for disabled sections too, so toggling visibility
 *     doesn't lose data.
 *
 * Editors duplicated this exact function five times before this lived here.
 * Use it from a `useCallback` (or call once per save) — don't run it in render.
 */
export const frontendResumeToBackendContent = (resume: Resume): any => {
    const content: any = {
        personalInfo: resume.personalInfo,
        sectionOrder: resume.sections.map(s => ({
            id: s.id,
            type: s.type,
            title: s.title,
            enabled: s.enabled,
            order: s.order,
        })),
        layout: resume.layout,
    };

    resume.sections.forEach(section => {
        const sectionContent = section.content as any;
        switch (section.type) {
            case 'summary':
                content.summary = sectionContent?.summary ?? '';
                break;
            case 'experience':
                content.experience = sectionContent?.experiences ?? [];
                break;
            case 'education':
                content.education = sectionContent?.education ?? [];
                break;
            case 'skills':
                content.skills = sectionContent?.skills ?? [];
                break;
            case 'projects':
                content.projects = sectionContent?.projects ?? [];
                break;
            case 'certifications':
                content.certifications = sectionContent?.certifications ?? [];
                break;
            case 'additional-info':
                content.additionalInfo = sectionContent?.additionalInfo ?? [];
                break;
            case 'custom':
                if (!content.customSections) content.customSections = [];
                content.customSections.push({
                    id: section.id,
                    title: sectionContent?.custom?.title ?? section.title ?? '',
                    content: sectionContent?.custom?.content ?? '',
                    order: section.order,
                });
                break;
        }
    });
    return content;
};

/**
 * Convert frontend Resume to backend ResumeContent format
 */
export const frontendToBackendContent = (resume: Resume): ResumeContent => {
    const content: ResumeContent = {
        personalInfo: resume.personalInfo,
    };

    // Extract content from sections
    resume.sections.forEach((section) => {
        if (!section.enabled) return;

        switch (section.type) {
            case 'summary':
                content.summary = (section.content as any).summary;
                break;
            case 'experience':
                content.experience = (section.content as any).experiences;
                break;
            case 'projects':
                content.projects = (section.content as any).projects;
                break;
            case 'skills':
                content.skills = (section.content as any).skills;
                break;
            case 'education':
                content.education = (section.content as any).education;
                break;
            case 'certifications':
                content.certifications = (section.content as any).certifications;
                break;
            case 'custom':
                if (!content.customSections) {
                    content.customSections = [];
                }
                content.customSections.push((section.content as any).custom);
                break;
        }
    });

    return content;
};
