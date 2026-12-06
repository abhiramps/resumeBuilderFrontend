import React, { useState, useEffect, useRef } from 'react';
import { useResumeContext } from '../../contexts/ResumeContext';
import { useResumeBackend } from '../../contexts/ResumeBackendContext';
import { frontendResumeToBackendContent } from '../../utils/resumeConverter';
import { SortableSectionList } from './SortableSectionList';
import { ATSScorePanel } from './ATSScorePanel';
import { PersonalInfoEditor } from './PersonalInfoEditor';
import { SummaryEditor } from './SummaryEditor';
import { ExperienceEditor } from './ExperienceEditor';
import { ProjectsEditor } from './ProjectsEditor';
import { SkillsEditor } from './SkillsEditor';
import { EducationEditor } from './EducationEditor';
import { CertificationsEditor } from './CertificationsEditor';
import { AdditionalInfoEditor } from './AdditionalInfoEditor';
import { CustomSectionEditor } from './CustomSectionEditor';
import { ResumeSection } from '../../types/resume.types';
import { SidebarIconNav } from './SidebarIconNav';
import { Modal } from '../UI/Modal';
import { Button } from '../UI/Button';
import { Input } from '../UI/Input';
import { Plus, ChevronsUpDown } from 'lucide-react';

interface EditorSidebarProps {
    isCollapsed?: boolean;
    onToggleCollapse?: () => void;
    /** Hide inline ATS panel when ATS has its own dedicated tab */
    hideAtsPanel?: boolean;
    /** External request to expand & scroll to a section id or type/name */
    focusSectionRequest?: { target: string; nonce: number } | null;
}

const getSectionSummaryBadge = (section: ResumeSection): string | undefined => {
    const content = section.content as any;
    switch (section.type) {
        case 'summary':
            return content?.summary?.trim() ? 'Filled' : 'Empty';
        case 'experience': {
            const count = content?.experiences?.length || 0;
            return `${count}`;
        }
        case 'education': {
            const count = content?.education?.length || 0;
            return `${count}`;
        }
        case 'skills': {
            const count = content?.skills?.length || 0;
            return `${count}`;
        }
        case 'projects': {
            const count = content?.projects?.length || 0;
            return `${count}`;
        }
        case 'certifications': {
            const count = content?.certifications?.length || 0;
            return `${count}`;
        }
        case 'additional-info': {
            const count = content?.additionalInfo?.length || 0;
            return `${count}`;
        }
        case 'custom': {
            const lines = (content?.custom?.content || '')
                .split('\n')
                .filter((line: string) => line.trim().length > 0).length;
            return `${lines}`;
        }
        default:
            return undefined;
    }
};

export const EditorSidebar: React.FC<EditorSidebarProps> = ({
    isCollapsed = false,
    onToggleCollapse = () => {},
    hideAtsPanel = false,
    focusSectionRequest = null,
}) => {
    const { resume, dispatch, atsValidation } = useResumeContext();
    const { currentResume, updateResume } = useResumeBackend();

    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const [personalInfoExpanded, setPersonalInfoExpanded] = useState(true);
    const [expandedSectionIds, setExpandedSectionIds] = useState<Set<string>>(new Set());
    const [activeSectionId, setActiveSectionId] = useState<string>('personal-info');

    // Modal states (replacing window.prompt and window.confirm)
    const [showAddSectionModal, setShowAddSectionModal] = useState(false);
    const [newSectionTitle, setNewSectionTitle] = useState('');
    const [sectionToDelete, setSectionToDelete] = useState<ResumeSection | null>(null);

    const scrollToTarget = (targetId: string) => {
        requestAnimationFrame(() => {
            const container = scrollContainerRef.current;
            if (!container) return;
            const el = container.querySelector(`[data-section-id="${targetId}"]`) as HTMLElement | null;
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    };

    const focusSectionByTarget = (target: string) => {
        const normalized = target.toLowerCase().trim();
        if (normalized === 'personal-info' || normalized.includes('personal') || normalized.includes('contact')) {
            setPersonalInfoExpanded(true);
            setActiveSectionId('personal-info');
            scrollToTarget('personal-info');
            return;
        }

        const matchedSection = resume.sections.find(
            (s) =>
                s.id === target ||
                s.type.toLowerCase() === normalized ||
                s.title.toLowerCase().includes(normalized) ||
                normalized.includes(s.type.toLowerCase())
        );

        if (matchedSection) {
            setExpandedSectionIds((prev) => {
                const next = new Set(prev);
                next.add(matchedSection.id);
                return next;
            });
            setActiveSectionId(matchedSection.id);
            scrollToTarget(matchedSection.id);
        }
    };

    // Handle external focus requests (e.g. from ATS tab or collapsed icon rail)
    useEffect(() => {
        if (focusSectionRequest?.target) {
            focusSectionByTarget(focusSectionRequest.target);
        }
    }, [focusSectionRequest]);

    const saveSectionsToBackend = (updatedSections: ResumeSection[]) => {
        if (!currentResume) return;
        const content = frontendResumeToBackendContent({
            ...resume,
            sections: updatedSections,
        });
        Promise.resolve(updateResume({ content })).catch(() => {});
    };

    const handleReorderSections = (sectionIds: string[]) => {
        dispatch({ type: 'REORDER_SECTIONS', payload: sectionIds });
        const reorderedSections = sectionIds
            .map((sectionId, index) => {
                const section = resume.sections.find((s) => s.id === sectionId);
                return section ? { ...section, order: index } : null;
            })
            .filter(Boolean) as ResumeSection[];
        saveSectionsToBackend(reorderedSections);
    };

    const handleToggleSection = (sectionId: string) => {
        dispatch({ type: 'TOGGLE_SECTION', payload: sectionId });
        const updatedSections = resume.sections.map((section) =>
            section.id === sectionId ? { ...section, enabled: !section.enabled } : section
        );
        saveSectionsToBackend(updatedSections);
    };

    const handleToggleExpand = (sectionId: string) => {
        setExpandedSectionIds((prev) => {
            const next = new Set(prev);
            if (next.has(sectionId)) {
                next.delete(sectionId);
            } else {
                next.add(sectionId);
                setActiveSectionId(sectionId);
            }
            return next;
        });
    };

    const allExpanded =
        personalInfoExpanded &&
        resume.sections.length > 0 &&
        resume.sections.every((s) => expandedSectionIds.has(s.id));

    const handleToggleExpandAll = () => {
        if (allExpanded) {
            setPersonalInfoExpanded(false);
            setExpandedSectionIds(new Set());
        } else {
            setPersonalInfoExpanded(true);
            setExpandedSectionIds(new Set(resume.sections.map((s) => s.id)));
        }
    };

    const handleRequestDeleteSection = (sectionId: string) => {
        const target = resume.sections.find((s) => s.id === sectionId) || null;
        setSectionToDelete(target);
    };

    const handleConfirmDeleteSection = () => {
        if (!sectionToDelete) return;
        dispatch({ type: 'DELETE_SECTION', payload: sectionToDelete.id });
        const updatedSections = resume.sections.filter((section) => section.id !== sectionToDelete.id);
        saveSectionsToBackend(updatedSections);
        setSectionToDelete(null);
    };

    const handleConfirmAddSection = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = newSectionTitle.trim();
        if (!trimmed) return;

        const sectionId = Math.random().toString(36).substr(2, 9);
        const newSection: ResumeSection = {
            id: sectionId,
            type: 'custom',
            title: trimmed,
            enabled: true,
            order: resume.sections.length,
            content: {
                custom: {
                    id: sectionId,
                    title: trimmed,
                    content: '',
                },
            },
        };
        dispatch({ type: 'ADD_SECTION', payload: newSection });
        saveSectionsToBackend([...resume.sections, newSection]);
        setExpandedSectionIds((prev) => new Set(prev).add(sectionId));
        setActiveSectionId(sectionId);
        setNewSectionTitle('');
        setShowAddSectionModal(false);
        scrollToTarget(sectionId);
    };

    const renderSectionContent = (section: ResumeSection) => {
        switch (section.type) {
            case 'summary':
                return <SummaryEditor />;
            case 'experience':
                return <ExperienceEditor />;
            case 'projects':
                return <ProjectsEditor />;
            case 'skills':
                return <SkillsEditor />;
            case 'education':
                return <EducationEditor />;
            case 'certifications':
                return <CertificationsEditor />;
            case 'additional-info':
                return <AdditionalInfoEditor />;
            case 'custom':
                return <CustomSectionEditor section={section} />;
            default:
                return null;
        }
    };

    if (isCollapsed) {
        return (
            <SidebarIconNav
                sections={resume.sections}
                activeSectionId={activeSectionId}
                onSectionClick={(sectionId) => {
                    onToggleCollapse();
                    setTimeout(() => focusSectionByTarget(sectionId), 150);
                }}
                onExpand={onToggleCollapse}
            />
        );
    }

    return (
        <div className="h-full flex flex-col bg-gray-50/70">
            <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 custom-scrollbar">
                {/* Inline ATS Score Panel only when not in dedicated ATS tab mode */}
                {!hideAtsPanel && (
                    <ATSScorePanel
                        validation={atsValidation}
                        onJumpToSection={(sectionName) => focusSectionByTarget(sectionName)}
                    />
                )}

                {/* Personal Information */}
                <PersonalInfoEditor
                    isExpanded={personalInfoExpanded}
                    onToggleExpand={() => {
                        setPersonalInfoExpanded((prev) => !prev);
                        setActiveSectionId('personal-info');
                    }}
                />

                {/* Sortable Sections */}
                <div className="pt-1">
                    <div className="flex items-center justify-between mb-2 px-1">
                        <h3 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                            Resume Sections ({resume.sections.length})
                        </h3>
                        <button
                            type="button"
                            onClick={handleToggleExpandAll}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 hover:text-blue-600 transition-colors"
                        >
                            <ChevronsUpDown className="w-3 h-3" />
                            <span>{allExpanded ? 'Collapse all' : 'Expand all'}</span>
                        </button>
                    </div>
                    <SortableSectionList
                        sections={resume.sections}
                        onReorder={handleReorderSections}
                        onToggleSection={handleToggleSection}
                        onDeleteSection={handleRequestDeleteSection}
                        renderSectionContent={renderSectionContent}
                        expandedSectionIds={expandedSectionIds}
                        onToggleExpand={handleToggleExpand}
                        getSectionBadge={getSectionSummaryBadge}
                    />
                </div>

                {/* Add Custom Section Button */}
                <button
                    type="button"
                    onClick={() => {
                        setNewSectionTitle('');
                        setShowAddSectionModal(true);
                    }}
                    className="w-full py-2.5 px-4 bg-white border border-dashed border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/30 transition-colors flex items-center justify-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add Custom Section</span>
                </button>

                <div className="h-6" />
            </div>

            {/* Add Custom Section Modal */}
            <Modal
                isOpen={showAddSectionModal}
                onClose={() => setShowAddSectionModal(false)}
                title="Add Custom Section"
                size="sm"
            >
                <form onSubmit={handleConfirmAddSection} className="space-y-4">
                    <Input
                        label="Section Title"
                        value={newSectionTitle}
                        onChange={(e) => setNewSectionTitle(e.target.value)}
                        placeholder="e.g., Awards, Publications, Volunteering"
                        autoFocus
                        required
                    />
                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setShowAddSectionModal(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            disabled={!newSectionTitle.trim()}
                        >
                            Add Section
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Delete Section Confirmation Modal */}
            <Modal
                isOpen={!!sectionToDelete}
                onClose={() => setSectionToDelete(null)}
                title="Delete Section"
                size="sm"
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                        Are you sure you want to delete{' '}
                        <span className="font-semibold text-gray-900">
                            {sectionToDelete?.title}
                        </span>
                        ? You can also hide it with the eye icon instead of deleting it.
                    </p>
                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setSectionToDelete(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={handleConfirmDeleteSection}
                        >
                            Delete Section
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
