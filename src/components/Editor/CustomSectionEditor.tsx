import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, ArrowDown, Trash2, Plus, FileText } from 'lucide-react';
import { ResumeSection } from '../../types/resume.types';
import { frontendResumeToBackendContent as mapResumeToContent } from '../../utils/resumeConverter';
import { useResumeContext } from '../../contexts/ResumeContext';
import { useResumeBackend } from '../../contexts/ResumeBackendContext';
import { Button, Input, Textarea } from '../UI';
import { SectionEmptyState } from './SectionEmptyState';

interface CustomSectionEditorProps {
    section: ResumeSection;
}

export const CustomSectionEditor: React.FC<CustomSectionEditorProps> = ({ section }) => {
    const { resume, dispatch } = useResumeContext();
    const { updateResume } = useResumeBackend();
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const backendSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const isCustom = section.type === 'custom';
    const customContent = isCustom ? (section.content as any)?.custom : undefined;
    const initialTitle = customContent?.title ?? section.title ?? '';
    const initialContent = customContent?.content ?? '';

    // Local state
    const [title, setTitle] = useState(initialTitle);
    const [items, setItems] = useState<string[]>(
        initialContent ? initialContent.split('\n') : []
    );

    // Sync local state only when switching to a different custom section or when external content diverges
    // without wiping out newly added blank lines while editing
    const lastDispatchedRef = useRef<{ title: string; content: string }>({
        title: initialTitle,
        content: initialContent,
    });

    useEffect(() => {
        if (!isCustom) return;
        const incomingTitle = customContent?.title ?? section.title ?? '';
        const incomingContent = customContent?.content ?? '';
        if (
            incomingTitle !== lastDispatchedRef.current.title ||
            incomingContent !== lastDispatchedRef.current.content
        ) {
            setTitle(incomingTitle);
            setItems(incomingContent ? incomingContent.split('\n') : []);
            lastDispatchedRef.current = { title: incomingTitle, content: incomingContent };
        }
    }, [isCustom, section.id, section.title, customContent?.title, customContent?.content]);

    const pendingLocalRef = useRef<(() => void) | null>(null);
    const pendingBackendRef = useRef<(() => void) | null>(null);

    // Flush pending timers on unmount so navigating away never drops custom section edits
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
                debounceTimerRef.current = null;
                pendingLocalRef.current?.();
            }
            if (backendSaveTimerRef.current) {
                clearTimeout(backendSaveTimerRef.current);
                backendSaveTimerRef.current = null;
                pendingBackendRef.current?.();
            }
        };
    }, []);

    if (!isCustom) return null;

    /**
     * Save changes to backend
     */
    const saveToBackend = (updatedTitle: string, updatedContent: string) => {
        const updatedSections = resume.sections.map((s) =>
            s.id === section.id && s.type === 'custom'
                ? {
                      ...s,
                      title: updatedTitle || s.title,
                      content: {
                          custom: {
                              id: section.id,
                              title: updatedTitle,
                              content: updatedContent,
                          },
                      },
                  }
                : s
        );

        const contentToSave = mapResumeToContent({
            ...resume,
            sections: updatedSections,
        });

        Promise.resolve(
            updateResume({
                content: contentToSave as any,
            })
        ).catch(() => {});
    };

    /**
     * Dispatch updates to context and schedule backend save
     */
    const handleUpdate = (newTitle: string, newItems: string[]) => {
        const newContent = newItems.join('\n');

        setTitle(newTitle);
        setItems(newItems);
        lastDispatchedRef.current = { title: newTitle, content: newContent };

        // Debounce Context Update (Local UI)
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        const commitLocal = () => {
            pendingLocalRef.current = null;
            debounceTimerRef.current = null;
            dispatch({
                type: 'UPDATE_CUSTOM_SECTION',
                payload: {
                    sectionId: section.id,
                    title: newTitle,
                    content: newContent,
                },
            });
        };
        pendingLocalRef.current = commitLocal;
        debounceTimerRef.current = setTimeout(commitLocal, 300);

        // Debounce Backend Save
        if (backendSaveTimerRef.current) clearTimeout(backendSaveTimerRef.current);
        const commitBackend = () => {
            pendingBackendRef.current = null;
            backendSaveTimerRef.current = null;
            saveToBackend(newTitle, newContent);
        };
        pendingBackendRef.current = commitBackend;
        backendSaveTimerRef.current = setTimeout(commitBackend, 1000);
    };

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        handleUpdate(e.target.value, items);
    };

    const handleItemChange = (index: number, value: string) => {
        const newItems = [...items];
        newItems[index] = value;
        handleUpdate(title, newItems);
    };

    const handleAddItem = () => {
        const newItems = [...items, ''];
        handleUpdate(title, newItems);
    };

    const handleDeleteItem = (index: number) => {
        const newItems = items.filter((_, i) => i !== index);
        handleUpdate(title, newItems);
    };

    const handleMoveItem = (index: number, direction: 'up' | 'down') => {
        if (
            (direction === 'up' && index === 0) ||
            (direction === 'down' && index === items.length - 1)
        ) return;

        const newItems = [...items];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        [newItems[index], newItems[targetIndex]] = [newItems[targetIndex], newItems[index]];
        handleUpdate(title, newItems);
    };

    return (
        <div className="space-y-4">
            <Input
                label="Section title"
                value={title}
                onChange={handleTitleChange}
                placeholder="e.g., Volunteering, Awards, Hobbies"
                className="font-medium"
            />

            <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-ink-muted">
                        {items.length} {items.length === 1 ? 'item' : 'items'}
                    </p>
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleAddItem}
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" />
                        Add item
                    </Button>
                </div>

                <div className="space-y-2.5">
                    {items.length === 0 ? (
                        <SectionEmptyState
                            icon={<FileText className="w-5 h-5" />}
                            title="No items added yet"
                            description="Add bullet points or entries for this custom section."
                            actionLabel="Add your first item"
                            onAction={handleAddItem}
                        />
                    ) : (
                        items.map((item, index) => (
                            <div key={index} className="flex items-start gap-2 group">
                                <div className="flex flex-col gap-1 mt-1">
                                    <button
                                        type="button"
                                        onClick={() => handleMoveItem(index, 'up')}
                                        disabled={index === 0}
                                        className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas rounded-control disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                        aria-label="Move item up"
                                        title="Move up"
                                    >
                                        <ArrowUp className="w-4 h-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleMoveItem(index, 'down')}
                                        disabled={index === items.length - 1}
                                        className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas rounded-control disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                        aria-label="Move item down"
                                        title="Move down"
                                    >
                                        <ArrowDown className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="flex-1 min-w-0">
                                    <Textarea
                                        value={item}
                                        onChange={(e) => handleItemChange(index, e.target.value)}
                                        rows={2}
                                        placeholder="Description..."
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDeleteItem(index)}
                                    className="mt-1 w-9 h-9 flex items-center justify-center text-ink-muted hover:text-danger hover:bg-danger-soft rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger flex-shrink-0"
                                    title="Delete item"
                                    aria-label="Delete item"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};