import React from 'react';
import { ResumeSection } from '../../types/resume.types';
import { SectionIcon } from './SectionIcon';

interface SidebarIconNavProps {
    sections: ResumeSection[];
    activeSectionId?: string;
    onSectionClick: (sectionId: string) => void;
    onExpand: () => void;
}

export const SidebarIconNav: React.FC<SidebarIconNavProps> = ({
    sections,
    activeSectionId,
    onSectionClick,
    onExpand,
}) => {
    const sortedSections = [...sections].sort((a, b) => a.order - b.order);

    return (
        <div className="flex flex-col items-center gap-2 py-3 w-full h-full bg-white border-r border-gray-200 overflow-y-auto">
            {/* Personal Info Icon */}
            <button
                type="button"
                onClick={() => onSectionClick('personal-info')}
                className={`p-2.5 rounded-xl transition-colors relative group ${
                    activeSectionId === 'personal-info'
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-gray-500 hover:bg-gray-100 hover:text-blue-600'
                }`}
                title="Personal Info"
            >
                <SectionIcon type="personal-info" className="w-5 h-5" />
                <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none z-50 transition-opacity">
                    Personal Info
                </div>
            </button>

            <div className="w-7 h-px bg-gray-200 my-1" />

            {sortedSections.map((section) => (
                <button
                    type="button"
                    key={section.id}
                    onClick={() => onSectionClick(section.id)}
                    className={`p-2.5 rounded-xl transition-colors relative group ${
                        activeSectionId === section.id
                            ? 'bg-blue-50 text-blue-600'
                            : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                    title={section.title}
                >
                    <SectionIcon type={section.type} className="w-5 h-5" />
                    {!section.enabled && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-gray-300 rounded-full border border-white" />
                    )}
                    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none z-50 transition-opacity">
                        {section.title}
                    </div>
                </button>
            ))}

            <div className="flex-1" />

            <button
                type="button"
                onClick={onExpand}
                className="p-2.5 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-blue-600 transition-colors mt-auto"
                title="Expand Editor Panel"
                aria-label="Expand Editor Panel"
            >
                <svg className="w-5 h-5 rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                </svg>
            </button>
        </div>
    );
};
