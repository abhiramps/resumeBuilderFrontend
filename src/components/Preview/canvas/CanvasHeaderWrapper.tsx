import React, { useRef, useState } from 'react';
import { Plus, User } from 'lucide-react';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';
import { PersonalInfo } from '../../../types/resume.types';
import { CanvasPortalPopover } from './CanvasPortalPopover';

export interface CanvasHeaderWrapperProps {
  personalInfo: PersonalInfo;
  style?: React.CSSProperties;
  className?: string;
  children: React.ReactNode;
}

const OPTIONAL_HEADER_FIELDS: Array<{ field: keyof PersonalInfo; label: string }> = [
  { field: 'title', label: 'Professional title' },
  { field: 'email', label: 'Email address' },
  { field: 'phone', label: 'Phone number' },
  { field: 'location', label: 'Location' },
  { field: 'linkedin', label: 'LinkedIn URL' },
  { field: 'github', label: 'GitHub URL' },
  { field: 'portfolio', label: 'Portfolio URL' },
  { field: 'website', label: 'Website URL' },
];

/**
 * Wraps the resume <header> in always-editable canvas mode to provide a clean
 * Canva hover frame and "+ Add contact / link" popover.
 * In read-only / PDF / measurement modes, renders a pure <header>.
 */
export const CanvasHeaderWrapper: React.FC<CanvasHeaderWrapperProps> = ({
  personalInfo,
  style,
  className = '',
  children,
}) => {
  const editCtx = useCanvasEdit();
  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  if (!editCtx?.enabled) {
    return (
      <header style={style} className={className || undefined}>
        {children}
      </header>
    );
  }

  const missingFields = OPTIONAL_HEADER_FIELDS.filter(
    ({ field }) => !personalInfo?.[field]?.trim() && !editCtx.isFieldRevealed(`header:${field}`)
  );

  const isSelected = editCtx.selectedTarget?.sectionId === 'personal-info';

  return (
    <header
      style={{ ...style, position: 'relative' }}
      className={`canvas-header-frame ${isSelected ? 'is-canvas-selected' : ''} ${className}`.trim()}
      onClick={() => editCtx.setSelectedTarget({ sectionId: 'personal-info' })}
      onFocusCapture={() => editCtx.setSelectedTarget({ sectionId: 'personal-info' })}
    >
      {/* Top-right floating Header action bar */}
      <div
        data-canvas-ui="true"
        contentEditable={false}
        className={`canvas-chrome-reset canvas-section-toolbar print:hidden ${
          menuOpen ? 'canvas-toolbar-pinned' : ''
        }`}
      >
        <span className="inline-flex items-center gap-1 px-1.5 text-[10px] font-semibold text-ink-muted select-none">
          <User className="w-2.5 h-2.5 text-accent" />
          Header
        </span>

        {missingFields.length > 0 && (
          <>
            <span className="w-px h-3.5 bg-border-ui" />
            <button
              ref={triggerRef}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
              className="canvas-tb-btn canvas-tb-btn-accent"
              title="Add contact detail or social link"
            >
              <Plus className="w-3 h-3" />
              <span>Add field</span>
            </button>
          </>
        )}
      </div>

      <CanvasPortalPopover
        anchorEl={triggerRef.current}
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        align="right"
        width={220}
        label="Add header field"
      >
        <div className="p-2 space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted px-2 py-1">
            Add to header
          </p>
          {missingFields.map(({ field, label }) => (
            <button
              key={field}
              type="button"
              onClick={() => {
                editCtx.revealField(`header:${field}`, `header:${field}`);
                setMenuOpen(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-[7px] text-left text-[13px] font-medium text-ink hover:bg-accent-soft hover:text-accent flex items-center gap-2 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-accent" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </CanvasPortalPopover>

      {children}
    </header>
  );
};

export default CanvasHeaderWrapper;
