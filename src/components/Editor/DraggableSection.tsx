import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Eye, EyeOff, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { ResumeSection } from '../../types/resume.types';
import { SectionIcon } from './SectionIcon';

interface DraggableSectionProps {
    section: ResumeSection;
    children: React.ReactNode;
    onToggle: () => void;
    onDelete: () => void;
    isDragging?: boolean;
    /** Optional controlled expanded state */
    isExpanded?: boolean;
    /** Optional controlled toggle handler */
    onToggleExpand?: () => void;
    /** Optional completion/count badge text */
    summaryBadge?: string;
}

export const DraggableSection: React.FC<DraggableSectionProps> = ({
    section,
    children,
    onToggle,
    onDelete,
    isExpanded: controlledExpanded,
    onToggleExpand,
    summaryBadge,
}) => {
    const [internalExpanded, setInternalExpanded] = useState(false);
    const isExpanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded;

    const handleToggleExpand = () => {
        if (onToggleExpand) {
            onToggleExpand();
        } else {
            setInternalExpanded((prev) => !prev);
        }
    };

    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: section.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            data-section-id={section.id}
            data-section-type={section.type}
            className={`bg-white rounded-xl border transition-all duration-200 ${
                isDragging
                    ? 'border-blue-500 shadow-lg'
                    : isExpanded
                    ? 'border-blue-200 shadow-sm ring-1 ring-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
            }`}
        >
            {/* Section Header with Drag Handle */}
            <div
                className={`flex items-center gap-2 px-3 py-2.5 transition-colors group ${
                    isExpanded
                        ? 'bg-blue-50/40 border-b border-gray-200 rounded-t-xl'
                        : 'bg-white rounded-xl hover:bg-gray-50/80'
                }`}
            >
                {/* Drag Handle */}
                <button
                    type="button"
                    {...attributes}
                    {...listeners}
                    className="cursor-grab active:cursor-grabbing p-1 hover:bg-gray-200/70 rounded transition-colors touch-none text-gray-400 hover:text-gray-600"
                    aria-label="Drag to reorder section"
                    title="Drag to reorder"
                >
                    <GripVertical className="w-4 h-4" />
                </button>

                {/* Section Title & Icon - Clickable to collapse/expand */}
                <button
                    type="button"
                    onClick={handleToggleExpand}
                    className="flex-1 min-w-0 text-left flex items-center gap-2 py-0.5"
                    aria-expanded={isExpanded}
                >
                    <span className={isExpanded ? 'text-blue-600' : 'text-gray-500'}>
                        <SectionIcon type={section.type} className="w-4 h-4" />
                    </span>
                    <span
                        className={`text-xs font-semibold tracking-wide truncate ${
                            !section.enabled
                                ? 'text-gray-400 line-through'
                                : isExpanded
                                ? 'text-blue-900'
                                : 'text-gray-800 group-hover:text-blue-600'
                        }`}
                    >
                        {section.title}
                    </span>
                    {summaryBadge && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 flex-shrink-0">
                            {summaryBadge}
                        </span>
                    )}
                    <span className="ml-auto text-gray-400 flex-shrink-0">
                        {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                        ) : (
                            <ChevronDown className="w-4 h-4" />
                        )}
                    </span>
                </button>

                {/* Action Buttons */}
                <div className="flex items-center gap-0.5 border-l border-gray-200/80 pl-1.5">
                    <button
                        type="button"
                        onClick={onToggle}
                        className="p-1.5 hover:bg-gray-200/70 rounded-md transition-colors"
                        aria-label={section.enabled ? 'Hide section' : 'Show section'}
                        title={section.enabled ? 'Hide section from resume' : 'Show section on resume'}
                    >
                        {section.enabled ? (
                            <Eye className="w-3.5 h-3.5 text-gray-500" />
                        ) : (
                            <EyeOff className="w-3.5 h-3.5 text-gray-400" />
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={onDelete}
                        className="p-1.5 hover:bg-red-50 rounded-md transition-colors text-gray-400 hover:text-red-600"
                        aria-label="Delete section"
                        title="Delete section"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Section Content - Collapsible */}
            {isExpanded && (
                <div className={`p-3.5 sm:p-4 ${!section.enabled ? 'opacity-50' : ''}`}>
                    {children}
                </div>
            )}
        </div>
    );
};
