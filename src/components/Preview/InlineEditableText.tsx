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
}

/**
 * InlineEditableText
 *
 * - In read-only contexts (SharePage, PDF export, Thumbnails, Pagination measurement, or Direct Edit OFF):
 *   renders the exact static HTML tag with zero editing attributes or styles.
 * - In Direct Edit mode:
 *   enables in-place contentEditable editing with plain-text paste sanitization,
 *   Escape-to-cancel, Enter-to-commit (single-line), and pagination pause while focused.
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
}) => {
    const editCtx = useCanvasEdit();
    const elRef = useRef<HTMLElement | null>(null);
    const isFocusedRef = useRef(false);
    const originalValueRef = useRef(value);

    const isEditable = Boolean(editCtx?.enabled);
    const renderedText = displayValue !== undefined ? displayValue : value;

    // Keep DOM text synced when updated externally (sidebar edit or Undo/Redo) while not focused
    useEffect(() => {
        if (!isEditable || isFocusedRef.current || !elRef.current) return;
        const targetText = renderedText || '';
        if (elRef.current.textContent !== targetText) {
            elRef.current.textContent = targetText;
        }
    }, [renderedText, isEditable]);

    // Static read-only rendering (zero overhead / zero print risk)
    if (!isEditable) {
        const Tag = as as any;
        const linkProps = as === 'a' ? { href, target, rel } : {};
        return (
            <Tag style={style} className={className || undefined} title={title} {...linkProps}>
                {renderedText}
            </Tag>
        );
    }

    const handleFocus = (e: React.FocusEvent<HTMLElement>) => {
        isFocusedRef.current = true;
        originalValueRef.current = value;
        editCtx?.setEditingField(true);

        // If displayValue differs from raw value (e.g. formatted URL or phone), show raw value while editing
        if (displayValue !== undefined && elRef.current && elRef.current.textContent !== value) {
            elRef.current.textContent = value;
        }
        e.stopPropagation();
    };

    const handleBlur = () => {
        isFocusedRef.current = false;
        const rawText = (elRef.current?.innerText ?? elRef.current?.textContent ?? '').replace(/\r\n/g, '\n');
        const cleaned = multiline ? rawText.trimEnd() : rawText.replace(/\n+/g, ' ').trim();

        if (cleaned !== originalValueRef.current) {
            onCommit(cleaned);
        } else if (displayValue !== undefined && elRef.current) {
            // Restore formatted display value if unchanged
            elRef.current.textContent = displayValue;
        }

        editCtx?.setEditingField(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            if (elRef.current) {
                elRef.current.textContent = renderedText;
            }
            originalValueRef.current = value;
            elRef.current?.blur();
            return;
        }

        if (e.key === 'Enter') {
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
                range.insertNode(document.createTextNode(sanitized));
                range.collapse(false);
            }
        }
    };

    const handleClick = (e: React.MouseEvent<HTMLElement>) => {
        // Prevent anchor navigation while in Direct Edit mode
        if (as === 'a') {
            e.preventDefault();
        }
        e.stopPropagation();
    };

    const Tag = as as any;
    const linkProps = as === 'a' ? { href, target, rel } : {};

    return (
        <Tag
            ref={elRef}
            contentEditable
            suppressContentEditableWarning
            spellCheck={true}
            data-placeholder={placeholder}
            style={style}
            className={`canvas-editable ${className}`.trim()}
            title="Click to edit"
            onFocus={handleFocus}
            onBlur={handleBlur}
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
