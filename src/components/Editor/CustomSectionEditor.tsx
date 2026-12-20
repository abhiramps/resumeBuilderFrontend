import React, { useState, useRef, useEffect } from 'react';
import { ResumeSection } from '../../types/resume.types';
import { frontendResumeToBackendContent as mapResumeToContent } from '../../utils/resumeConverter';
import { useResumeContext } from '../../contexts/ResumeContext';
import { useResumeBackend } from '../../contexts/ResumeBackendContext';
import { Button, Input } from '../UI';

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
                label="Section Title"
                value={title}
                onChange={handleTitleChange}
                placeholder="e.g., Volunteering, Awards, Hobbies"
                className="font-medium"
            />

            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <label className="block text-[13px] font-semibold text-ink">
                        List Items
                    </label>
                    <Button
                        type="button"
                        variant="soft"
                        size="sm"
                        onClick={handleAddItem}
                        leftIcon={
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                        }
                    >
                        Add Item
                    </Button>
                </div>

                <div className="space-y-2.5">
                    {items.length === 0 && (
                        <div className="rounded-card bg-canvas border border-border-ui p-5 text-center space-y-2">
                            <p className="text-[13px] text-ink-muted">No items added yet.</p>
                            <button
                                type="button"
                                onClick={handleAddItem}
                                className="text-[13px] font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                            >
                                Add your first item
                            </button>
                        </div>
                    )}

                    {items.map((item, index) => (
                        <div key={index} className="flex items-start gap-2 group">
                            <div className="flex flex-col gap-0.5 mt-1.5">
                                <button
                                    type="button"
                                    onClick={() => handleMoveItem(index, 'up')}
                                    disabled={index === 0}
                                    className="p-1 text-ink-muted hover:text-ink hover:bg-canvas rounded-control disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                    aria-label="Move item up"
                                    title="Move up"
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleMoveItem(index, 'down')}
                                    disabled={index === items.length - 1}
                                    className="p-1 text-ink-muted hover:text-ink hover:bg-canvas rounded-control disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                    aria-label="Move item down"
                                    title="Move down"
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>
                            </div>
                            
                            <div className="flex-1">
                                <textarea
                                    value={item}
                                    onChange={(e) => handleItemChange(index, e.target.value)}
                                    rows={2}
                                    className="w-full px-3.5 py-2.5 text-[14px] leading-relaxed bg-surface text-ink border border-border-ui-strong hover:border-[#B2BBD0] rounded-control placeholder-[#8A95AA] focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent transition-colors duration-150 resize-none"
                                    placeholder="Description..."
                                />
                            </div>

                            <button
                                type="button"
                                onClick={() => handleDeleteItem(index)}
                                className="mt-1.5 p-1.5 text-ink-muted hover:text-danger hover:bg-danger-soft rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                                title="Delete item"
                                aria-label="Delete item"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};