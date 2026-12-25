import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { InlineEditableText } from '../InlineEditableText';

export interface InlineEditableTagListProps {
  tags: string[];
  onCommit: (nextTags: string[]) => void;
  /** Separator between tags (defaults to ", "; Modern uses " • ") */
  separator?: string;
  /** Optional prefix label, e.g. "Relevant Coursework: " or "Technologies: " */
  prefix?: React.ReactNode;
  /** Optional surrounding wrapper characters, e.g. "(" and ")" */
  wrapStart?: string;
  wrapEnd?: string;
  /** Label for the + Add chip */
  addLabel?: string;
  as?: 'div' | 'span' | 'p';
  style?: React.CSSProperties;
  className?: string;
}

/**
 * Inline editable tag list for Project Tech Stack, Education Coursework, and inline Additional Info.
 * - Zero in-flow chrome width at rest so line wrapping matches the static template 100%.
 * - Hover reveals per-tag × remove badges and an inline + Add trigger.
 */
export const InlineEditableTagList: React.FC<InlineEditableTagListProps> = ({
  tags,
  onCommit,
  separator = ', ',
  prefix,
  wrapStart = '',
  wrapEnd = '',
  addLabel = 'Tag',
  as = 'div',
  style,
  className = '',
}) => {
  const editCtx = useCanvasEdit();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const Tag = as as any;

  if (!editCtx?.enabled) {
    if (!tags || tags.length === 0) return null;
    return (
      <Tag style={style} className={className || undefined}>
        {prefix}
        {wrapStart}
        {tags.join(separator)}
        {wrapEnd}
      </Tag>
    );
  }

  const handleRename = (idx: number, nextVal: string) => {
    const trimmed = nextVal.trim();
    if (!trimmed) {
      onCommit(tags.filter((_, i) => i !== idx));
      return;
    }
    const next = [...tags];
    next[idx] = trimmed;
    onCommit(next);
  };

  const handleRemove = (idx: number) => {
    onCommit(tags.filter((_, i) => i !== idx));
  };

  const commitDraft = (keepOpen = false) => {
    const incoming = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (incoming.length > 0) {
      onCommit([...tags, ...incoming]);
    }
    setDraft('');
    if (!keepOpen) {
      setAdding(false);
      editCtx.setEditingField(false, null);
    }
  };

  return (
    <Tag
      style={style}
      className={`canvas-tag-list-row ${className}`.trim()}
      onFocusCapture={() => {
        editCtx.patchSelectedTarget({
          tagListAction: {
            label: addLabel,
            onAddTags: (incoming) => onCommit([...tags, ...incoming]),
          },
        });
      }}
    >
      {prefix}
      {wrapStart}
      {tags.map((tag, idx) => (
        <React.Fragment key={`${idx}-${tag}`}>
          {idx > 0 && <span>{separator}</span>}
          <span className="canvas-skill-token">
            <InlineEditableText
              as="span"
              value={tag}
              fieldLabel={addLabel}
              placeholder={addLabel}
              onCommit={(val) => handleRename(idx, val)}
            />
            <button
              type="button"
              data-canvas-ui="true"
              contentEditable={false}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                handleRemove(idx);
              }}
              aria-label={`Remove ${tag}`}
              title={`Remove ${tag}`}
              className="canvas-chrome-reset canvas-skill-token-del print:hidden"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </span>
        </React.Fragment>
      ))}
      {wrapEnd}
      {adding ? (
        <input
          type="text"
          data-canvas-ui="true"
          value={draft}
          autoFocus
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commitDraft(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              commitDraft(e.key === ',');
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setDraft('');
              setAdding(false);
              editCtx.setEditingField(false, null);
            }
          }}
          placeholder={`Add ${addLabel.toLowerCase()}...`}
          className="canvas-chrome-reset canvas-inline-chip-input ml-1 print:hidden"
        />
      ) : (
        <button
          type="button"
          data-canvas-ui="true"
          contentEditable={false}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            setAdding(true);
            editCtx.setEditingField(true, `Add ${addLabel}`);
          }}
          className="canvas-chrome-reset canvas-inline-chip-add print:hidden"
          title={`Add ${addLabel.toLowerCase()}`}
        >
          <Plus className="w-2.5 h-2.5" />
          <span>{addLabel}</span>
        </button>
      )}
    </Tag>
  );
};

export default InlineEditableTagList;
