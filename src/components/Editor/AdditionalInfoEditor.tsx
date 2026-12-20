import React, { FC, useState, useCallback, useRef, useEffect } from "react";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { frontendResumeToBackendContent } from "../../utils/resumeConverter";
import { Button, Input, Modal, Textarea } from "../UI";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Sortable Item Component
const SortableItem: FC<{ item: any; onUpdate: any; onDelete: any }> = ({ item, onUpdate, onDelete }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-surface p-4 rounded-card border border-border-ui"
    >
      <div className="flex justify-between items-start gap-2">
        <div
          {...attributes}
          {...listeners}
          className="mt-2 cursor-move text-ink-subtle hover:text-ink transition-colors"
          title="Drag to reorder"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
          </svg>
        </div>
        <div className="flex-1 space-y-3 min-w-0">
          <Input
            label="Category / Title"
            value={item.title}
            onChange={(e) => onUpdate(item.id, "title", e.target.value)}
            placeholder="e.g. Languages, Volunteering"
          />
          <Textarea
            label="Details (one per line)"
            value={Array.isArray(item.content) ? item.content.join("\n") : item.content}
            onChange={(e) => onUpdate(item.id, "content", e.target.value)}
            rows={4}
            placeholder={"e.g. English (Native)\nSpanish (Conversational)"}
          />
        </div>
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          className="text-danger hover:bg-danger-soft p-1.5 rounded-control transition-colors flex-shrink-0"
          title="Delete item"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export const AdditionalInfoEditor: React.FC = () => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();

  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<(() => void) | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const section = resume.sections.find((s) => s.type === "additional-info");

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        pendingSaveRef.current?.();
      }
    };
  }, []);

  /**
   * Save to backend helper
   */
  const saveToBackend = useCallback(async (updatedItems: any[]) => {
    if (!currentResume) return;

    try {
      const content = frontendResumeToBackendContent(resume);
      content.additionalInfo = updatedItems;
      await updateResume({ content });
    } catch (err) {
      console.error("Autosave failed:", err);
    }
  }, [currentResume, resume, updateResume]);

  /**
   * Debounced save function
   */
  const debouncedSave = useCallback(
    (updatedItems: any[]) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      const commit = () => {
        pendingSaveRef.current = null;
        debounceTimerRef.current = null;
        saveToBackend(updatedItems);
      };
      pendingSaveRef.current = commit;
      debounceTimerRef.current = setTimeout(commit, 1000);
    },
    [saveToBackend]
  );

  if (!section) return null;

  const items = (section.content as any).additionalInfo || [];

  const handleAddItem = () => {
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      title: "",
      content: [],
    };

    const updatedItems = [...items, newItem];

    dispatch({
      type: "UPDATE_SECTION",
      payload: {
        id: section.id,
        updates: {
          content: {
            additionalInfo: updatedItems,
          },
        },
      },
    });

    debouncedSave(updatedItems);
  };

  const handleUpdateItem = (id: string, field: "title" | "content", value: any) => {
    const updatedItems = items.map((item: any) => {
      if (item.id === id) {
        if (field === "content") {
           return { ...item, content: typeof value === 'string' ? value.split('\n') : value };
        }
        return { ...item, [field]: value };
      }
      return item;
    });

    dispatch({
      type: "UPDATE_SECTION",
      payload: {
        id: section.id,
        updates: {
          content: {
            additionalInfo: updatedItems,
          },
        },
      },
    });

    debouncedSave(updatedItems);
  };

  const handleDeleteItem = (id: string) => {
    setItemToDelete(id);
  };

  const confirmDeleteItem = () => {
    if (!itemToDelete) return;
    const updatedItems = items.filter((item: any) => item.id !== itemToDelete);
    dispatch({
      type: "UPDATE_SECTION",
      payload: {
        id: section.id,
        updates: {
          content: {
            additionalInfo: updatedItems,
          },
        },
      },
    });
    setItemToDelete(null);
    debouncedSave(updatedItems);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex((item: any) => item.id === active.id);
      const newIndex = items.findIndex((item: any) => item.id === over.id);

      const newItems = arrayMove(items, oldIndex, newIndex);

      dispatch({
        type: "UPDATE_SECTION",
        payload: {
          id: section.id,
          updates: {
            content: {
              additionalInfo: newItems,
            },
          },
        },
      });

      debouncedSave(newItems);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-3">
        <div>
          <p className="text-[13px] font-medium text-ink-muted">
            Languages, interests, or volunteer work
          </p>
        </div>
        <Button variant="primary" onClick={handleAddItem} size="sm">
          Add item
        </Button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={items.map((item: any) => item.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-4">
            {items.map((item: any) => (
              <SortableItem
                key={item.id}
                item={item}
                onUpdate={handleUpdateItem}
                onDelete={handleDeleteItem}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {items.length === 0 && (
        <div className="text-center py-8 px-4 bg-canvas rounded-card border border-dashed border-border-ui-strong space-y-3">
          <p className="text-[14px] font-medium text-ink-muted">
            No additional information added yet.
          </p>
          <Button onClick={handleAddItem} variant="primary" size="sm">
            Add your first item
          </Button>
        </div>
      )}

      <Modal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        title="Delete item"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-[14px] text-ink-muted leading-relaxed">
            Are you sure you want to remove this entry? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setItemToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDeleteItem}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
