import React, { useState, useCallback, useRef, useEffect } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { Plus, ListPlus } from "lucide-react";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { AdditionalInfoItem } from "../../types/resume.types";
import { frontendResumeToBackendContent } from "../../utils/resumeConverter";
import { Button, Input, Modal, Textarea } from "../UI";
import { SectionEntryCard } from "./SectionEntryCard";
import { SectionEmptyState } from "./SectionEmptyState";
import { SortableEntryList } from "./SortableEntryList";
import { SectionNewEntryComposer } from "./SectionNewEntryComposer";

export const AdditionalInfoEditor: React.FC = () => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDetails, setDraftDetails] = useState("");
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<(() => void) | null>(null);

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

  const saveToBackend = useCallback(
    async (updatedItems: AdditionalInfoItem[]) => {
      if (!currentResume) return;
      try {
        const content = frontendResumeToBackendContent(resume);
        content.additionalInfo = updatedItems;
        await updateResume({ content });
      } catch (err) {
        console.error("Autosave failed:", err);
      }
    },
    [currentResume, resume, updateResume]
  );

  const debouncedSave = useCallback(
    (updatedItems: AdditionalInfoItem[]) => {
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

  const items: AdditionalInfoItem[] = (section.content as any).additionalInfo || [];

  const commitItems = (updatedItems: AdditionalInfoItem[], immediate = false) => {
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
    if (immediate) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        pendingSaveRef.current = null;
      }
      saveToBackend(updatedItems);
    } else {
      debouncedSave(updatedItems);
    }
  };

  const handleStartAddItem = () => {
    setEditingItemId(null);
    setDraftTitle("");
    setDraftDetails("");
    setIsAdding(true);
  };

  const handleCancelAddItem = () => {
    setIsAdding(false);
    setDraftTitle("");
    setDraftDetails("");
  };

  const handleConfirmAddItem = () => {
    const newItem: AdditionalInfoItem = {
      id: Math.random().toString(36).slice(2, 11),
      title: draftTitle.trim(),
      content: draftDetails ? draftDetails.split("\n") : [],
    };
    commitItems([...items, newItem], true);
    setIsAdding(false);
    setDraftTitle("");
    setDraftDetails("");
  };

  const handleUpdateItem = (id: string, field: "title" | "content", value: string) => {
    const updatedItems = items.map((item) => {
      if (item.id === id) {
        if (field === "content") {
          return { ...item, content: value.split("\n") };
        }
        return { ...item, [field]: value };
      }
      return item;
    });
    commitItems(updatedItems);
  };

  const handleDuplicateItem = (id: string) => {
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) return;
    const source = items[idx];
    const clone: AdditionalInfoItem = {
      ...source,
      id: Math.random().toString(36).slice(2, 11),
      title: source.title ? `${source.title} (Copy)` : "",
      content: [...(Array.isArray(source.content) ? source.content : [])],
    };
    const updated = [...items];
    updated.splice(idx + 1, 0, clone);
    commitItems(updated, true);
    setEditingItemId(clone.id);
  };

  const handleMoveUp = (id: string) => {
    const idx = items.findIndex((item) => item.id === id);
    if (idx <= 0) return;
    commitItems(arrayMove(items, idx, idx - 1), true);
  };

  const handleMoveDown = (id: string) => {
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1 || idx >= items.length - 1) return;
    commitItems(arrayMove(items, idx, idx + 1), true);
  };

  const handleReorder = (oldIndex: number, newIndex: number) => {
    commitItems(arrayMove(items, oldIndex, newIndex), true);
  };

  const confirmDeleteItem = () => {
    if (!itemToDelete) return;
    const updatedItems = items.filter((item) => item.id !== itemToDelete);
    commitItems(updatedItems, true);
    if (editingItemId === itemToDelete) {
      setEditingItemId(null);
    }
    setItemToDelete(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-3">
        <p className="text-[13px] font-medium text-ink-muted">
          {items.length > 0
            ? `${items.length} ${items.length === 1 ? "item" : "items"}`
            : "Languages, interests, or volunteer work"}
        </p>
        <Button
          variant="primary"
          onClick={handleStartAddItem}
          size="sm"
          disabled={isAdding}
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add item
        </Button>
      </div>

      {isAdding && (
        <SectionNewEntryComposer
          icon={<ListPlus className="w-4 h-4" />}
          title="New item"
          submitLabel="Add item"
          submitDisabled={!draftTitle.trim() && !draftDetails.trim()}
          onCancel={handleCancelAddItem}
          onSubmit={handleConfirmAddItem}
        >
          <div className="space-y-3">
            <Input
              label="Category / Title"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="e.g. Languages, Volunteering"
            />
            <Textarea
              label="Details (one per line)"
              value={draftDetails}
              onChange={(e) => setDraftDetails(e.target.value)}
              rows={4}
              placeholder={"e.g. English (Native)\nSpanish (Conversational)"}
            />
          </div>
        </SectionNewEntryComposer>
      )}

      {items.length === 0 && !isAdding ? (
        <SectionEmptyState
          icon={<ListPlus className="w-5 h-5" />}
          title="No additional information added"
          description="Add languages, volunteer work, awards, or other details relevant to your role."
          actionLabel="Add your first item"
          onAction={handleStartAddItem}
        />
      ) : items.length > 0 ? (
        <SortableEntryList
          itemIds={items.map((item) => item.id)}
          onReorder={handleReorder}
        >
          {items.map((item, idx) => {
            const lines = (Array.isArray(item.content) ? item.content : [item.content])
              .map((l) => String(l || "").trim())
              .filter(Boolean);
            const subtitle =
              lines.length > 0
                ? `${lines.length} ${lines.length === 1 ? "detail" : "details"}`
                : undefined;

            return (
              <SectionEntryCard
                key={item.id}
                sortableId={item.id}
                icon={<ListPlus className="w-4 h-4" />}
                title={item.title || "New item"}
                subtitle={subtitle}
                isEditing={editingItemId === item.id}
                index={idx}
                total={items.length}
                onToggleEdit={() =>
                  setEditingItemId((prev) => (prev === item.id ? null : item.id))
                }
                onMoveUp={() => handleMoveUp(item.id)}
                onMoveDown={() => handleMoveDown(item.id)}
                onDuplicate={() => handleDuplicateItem(item.id)}
                onDeleteRequest={() => setItemToDelete(item.id)}
                editContent={
                  <div className="space-y-3">
                    <Input
                      label="Category / Title"
                      value={item.title}
                      onChange={(e) => handleUpdateItem(item.id, "title", e.target.value)}
                      placeholder="e.g. Languages, Volunteering"
                    />
                    <Textarea
                      label="Details (one per line)"
                      value={Array.isArray(item.content) ? item.content.join("\n") : item.content}
                      onChange={(e) => handleUpdateItem(item.id, "content", e.target.value)}
                      rows={4}
                      placeholder={"e.g. English (Native)\nSpanish (Conversational)"}
                    />
                  </div>
                }
                summaryContent={
                  lines.length > 0 ? (
                    <ul className="space-y-1">
                      {lines.slice(0, 3).map((line, lineIdx) => (
                        <li key={lineIdx} className="text-xs text-ink-muted flex items-start">
                          <span className="text-accent mr-1.5 flex-shrink-0">•</span>
                          <span className="leading-relaxed">{line}</span>
                        </li>
                      ))}
                      {lines.length > 3 && (
                        <li className="text-xs text-ink-muted italic ml-3">
                          +{lines.length - 3} more
                        </li>
                      )}
                    </ul>
                  ) : undefined
                }
              />
            );
          })}
        </SortableEntryList>
      ) : null}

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
