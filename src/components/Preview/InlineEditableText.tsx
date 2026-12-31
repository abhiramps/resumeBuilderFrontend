import React, { useRef, useEffect } from 'react';
import { useCanvasEdit } from '../../contexts/CanvasEditContext';

type EditableTag = 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3' | 'li' | 'a';

export interface InlineEditableTextProps {
  /** Raw editable value stored in resume state */
  value: string;
  /** Optional formatted display text when not focused (e.g. formatted URL or phone) */
  displayValue?: string;
  /** Called on blur / Enter when text actually changed */
  onCommit: (newValue: string) => void;
  /** HTML element tag to render */
  as?: EditableTag;
  /** Allow line breaks (Enter inserts newline; Cmd/Ctrl+Enter commits) */
  multiline?: boolean;
  /** Placeholder when empty in edit mode */
  placeholder?: string;
  /** Inline styles passed through to the rendered tag */
  style?: React.CSSProperties;
  /** CSS class names */
  className?: string;
  /** Optional href when rendered as an anchor tag */
  href?: string;
  /** Optional target when rendered as an anchor tag */
  target?: string;
  /** Optional rel when rendered as an anchor tag */
  rel?: string;
  /** Optional title tooltip in read-only mode */
  title?: string;
  /** Optional auto-focus key matched against CanvasEditContext.pendingFocusKey */
  focusKey?: string;
  /** Human-readable field label displayed in the live toolbar pill while editing */
  fieldLabel?: string;
  /** When provided (e.g. on bullets), pressing Enter commits and creates a new bullet below */
  onEnterSplit?: (currentValue: string) => void;
  /** When provided (e.g. on bullets), pressing Backspace while empty deletes this bullet */
  onBackspaceEmpty?: () => void;
  /** Called when blurred with empty text (useful for auto-hiding temporarily revealed optional fields) */
  onBlurEmpty?: () => void;
}

const placeCaretAtEnd = (el: HTMLElement) => {
  try {
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  } catch {
    // Ignore selection errors in non-DOM test environments
  }
};

/**
 * InlineEditableText
 *
 * - In read-only contexts (SharePage, PDF export, Thumbnails, Pagination measurement):
 *   renders the exact static HTML tag with zero editing attributes or styles.
 * - In always-editable Canvas mode:
 *   enables zero-noise in-place editing with plain-text paste sanitization,
 *   auto-focus on newly added fields, Enter-to-split bullets, Backspace-on-empty,
 *   and pagination pause while focused.
 */
export const InlineEditableText: React.FC<InlineEditableTextProps> = ({
  value,
  displayValue,
  onCommit,
  as = 'span',
  multiline = false,
  placeholder,
  style,
  className = '',
  href,
  target,
  rel,
  title,
  focusKey,
  fieldLabel,
  onEnterSplit,
  onBackspaceEmpty,
  onBlurEmpty,
}) => {
  const editCtx = useCanvasEdit();
  const elRef = useRef<HTMLElement | null>(null);
  const isFocusedRef = useRef(false);
  const originalValueRef = useRef(value);
  const skipNextBlurCommitRef = useRef(false);
  const editCtxRef = useRef(editCtx);
  const focusKeyRef = useRef(focusKey);
  editCtxRef.current = editCtx;
  focusKeyRef.current = focusKey;

  const isEditable = Boolean(editCtx?.enabled);
  // In edit mode, when raw value is empty and a placeholder is provided, show true empty text
  // so CSS :empty::before renders the subtle placeholder and the user doesn't have to delete "Job Title".
  const renderedText =
    isEditable && !value && placeholder
      ? ''
      : displayValue !== undefined
      ? displayValue
      : value;

  // Keep DOM text synced when updated externally (sidebar edit or Undo/Redo) while not focused
  useEffect(() => {
    if (!isEditable || isFocusedRef.current || !elRef.current) return;
    const targetText = renderedText || '';
    if (elRef.current.textContent !== targetText) {
      elRef.current.textContent = targetText;
    }
  }, [renderedText, isEditable]);

  // Auto-focus when this field's focusKey was requested (e.g. after clicking + Add bullet / + Add item)
  // or when the field remounted on a new page after a cross-page pagination reflow.
  useEffect(() => {
    if (!isEditable || !focusKey || !editCtx || !elRef.current) return;
    if (editCtx.consumeFocus(focusKey)) {
      const node = elRef.current;
      requestAnimationFrame(() => {
        node.focus();
        placeCaretAtEnd(node);
      });
    }
  }, [isEditable, focusKey, editCtx?.pendingFocusKey, editCtx]);

  // If this element unmounts while focused (e.g. pagination moved its item to the next page,
  // or the item was deleted), clear the active editing indicator and record its focusKey
  // so a remounted instance on the next page can immediately re-acquire focus.
  useEffect(() => {
    return () => {
      if (isFocusedRef.current && editCtxRef.current) {
        isFocusedRef.current = false;
        editCtxRef.current.setEditingField(false, null);
        if (focusKeyRef.current) {
          editCtxRef.current.preserveFocusOnUnmount(focusKeyRef.current);
        }
      }
    };
  }, []);

  // Static read-only rendering (zero overhead / zero print risk)
  if (!isEditable) {
    const Tag = as as any;
    const linkProps = as === 'a' ? { href, target, rel } : {};
    return (
      <Tag style={style} className={className || undefined} title={title} {...linkProps}>
        {displayValue !== undefined ? displayValue : value}
      </Tag>
    );
  }

  const readCleanedText = (): string => {
    const rawText = (elRef.current?.innerText ?? elRef.current?.textContent ?? '').replace(
      /\r\n/g,
      '\n'
    );
    return multiline ? rawText.trimEnd() : rawText.replace(/\n+/g, ' ').trim();
  };

  const handleFocus = (e: React.FocusEvent<HTMLElement>) => {
    isFocusedRef.current = true;
    originalValueRef.current = value;
    skipNextBlurCommitRef.current = false;
    editCtx?.setEditingField(true, fieldLabel || placeholder || null);

    // If displayValue differs from raw value (e.g. formatted URL or phone), show raw value while editing
    if (elRef.current && elRef.current.textContent !== value) {
      elRef.current.textContent = value;
    }

    // On mobile/tablet (< 1024px), scroll focused text gently above the soft keyboard
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && elRef.current) {
      const node = elRef.current;
      setTimeout(() => {
        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 180);
    }

    e.stopPropagation();
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    editCtx?.setEditingField(false, null);

    if (skipNextBlurCommitRef.current) {
      skipNextBlurCommitRef.current = false;
      return;
    }

    const cleaned = readCleanedText();

    if (cleaned !== originalValueRef.current) {
      onCommit(cleaned);
    } else if (elRef.current) {
      const targetText = renderedText || '';
      if (elRef.current.textContent !== targetText) {
        elRef.current.textContent = targetText;
      }
    }

    if (!cleaned) {
      onBlurEmpty?.();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      skipNextBlurCommitRef.current = true;
      if (elRef.current) {
        elRef.current.textContent = renderedText;
      }
      originalValueRef.current = value;
      elRef.current?.blur();
      if (!value) {
        onBlurEmpty?.();
      }
      return;
    }

    if (e.key === 'Backspace' && onBackspaceEmpty) {
      const currentText = readCleanedText();
      if (currentText === '') {
        e.preventDefault();
        skipNextBlurCommitRef.current = true;
        onBackspaceEmpty();
        return;
      }
    }

    if (e.key === 'Enter') {
      if (onEnterSplit && !e.shiftKey) {
        e.preventDefault();
        const cleaned = readCleanedText();
        skipNextBlurCommitRef.current = true;
        if (cleaned !== originalValueRef.current) {
          onCommit(cleaned);
        }
        onEnterSplit(cleaned);
        return;
      }

      if (!multiline || e.metaKey || e.ctrlKey) {
        e.preventDefault();
        elRef.current?.blur();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLElement>) => {
    e.preventDefault();
    const plain = e.clipboardData.getData('text/plain');
    const sanitized = multiline ? plain : plain.replace(/[\r\n]+/g, ' ');
    if (document.queryCommandSupported?.('insertText')) {
      document.execCommand('insertText', false, sanitized);
    } else {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        const textNode = document.createTextNode(sanitized);
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
  };

  // Safari leaves a stray <br> node after deleting all text inside contentEditable,
  // which breaks :empty::before placeholders. Clear it whenever text is empty.
  const handleInput = () => {
    const el = elRef.current;
    if (!el) return;
    if ((el.textContent ?? '').trim() === '' && el.innerHTML !== '') {
      el.innerHTML = '';
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    // Prevent anchor navigation while editing directly on canvas
    if (as === 'a') {
      e.preventDefault();
    }
    e.stopPropagation();
  };

  const Tag = as as any;
  const linkProps = as === 'a' ? { href, target, rel } : {};
  const isInlineEmpty = (as === 'span' || as === 'a') && !renderedText;

  return (
    <Tag
      ref={elRef}
      contentEditable
      suppressContentEditableWarning
      spellCheck={true}
      role="textbox"
      aria-multiline={multiline || undefined}
      aria-label={fieldLabel || placeholder}
      data-canvas-editable="true"
      data-placeholder={placeholder}
      style={isInlineEmpty ? { minWidth: '1ch', display: 'inline-block', ...style } : style}
      className={`canvas-editable ${className}`.trim()}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onInput={handleInput}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onClick={handleClick}
      {...linkProps}
    >
      {renderedText}
    </Tag>
  );
};

export default InlineEditableText;
