import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCanvasEdit } from '../../../contexts/CanvasEditContext';

export interface CanvasPortalPopoverProps {
  /** Optional anchor element (required on desktop anchored mode; null always opens as a Bottom Sheet) */
  anchorEl: HTMLElement | null;
  isOpen: boolean;
  onClose: () => void;
  align?: 'left' | 'center' | 'right';
  preferredSide?: 'bottom' | 'top';
  width?: number;
  label?: string;
  children: React.ReactNode;
}

const useIsSheetViewport = (): boolean => {
  const [isSheet, setIsSheet] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  useEffect(() => {
    const check = () => setIsSheet(window.innerWidth < 1024);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  return isSheet;
};

/**
 * Responsive zoom-invariant floating surface rendered into document.body via React Portal:
 * - Desktop (>= 1024px with anchorEl): Anchored floating popover beside triggerEl.
 * - Mobile & Tablet (< 1024px, or when anchorEl is null): Native-feeling Bottom Sheet
 *   with backdrop, scroll lock, and safe-area padding.
 */
export const CanvasPortalPopover: React.FC<CanvasPortalPopoverProps> = ({
  anchorEl,
  isOpen,
  onClose,
  align = 'center',
  preferredSide = 'bottom',
  width = 288,
  label,
  children,
}) => {
  const editCtx = useCanvasEdit();
  const isSheetViewport = useIsSheetViewport();
  const useSheet = isSheetViewport || !anchorEl;
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: 0,
    left: 0,
    ready: false,
  });

  // Pause pagination while popover / sheet is open
  useEffect(() => {
    if (!isOpen) return;
    editCtx?.setEditingField(true, label || null);
    return () => {
      editCtx?.setEditingField(false, null);
    };
  }, [isOpen, label, editCtx]);

  // Prevent background page rubber-band scrolling while mobile/tablet bottom sheet is open
  useEffect(() => {
    if (!isOpen || !useSheet || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, useSheet]);

  const updatePosition = () => {
    if (!anchorEl || useSheet) return;
    const rect = anchorEl.getBoundingClientRect();
    const popRect = popoverRef.current?.getBoundingClientRect();
    const popWidth = popRect?.width || width;
    const popHeight = popRect?.height || 220;
    const margin = 12;
    const gap = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = rect.left;
    if (align === 'center') {
      left = rect.left + rect.width / 2 - popWidth / 2;
    } else if (align === 'right') {
      left = rect.right - popWidth;
    }
    left = Math.max(margin, Math.min(vw - popWidth - margin, left));

    let top =
      preferredSide === 'bottom' ? rect.bottom + gap : rect.top - popHeight - gap;
    if (preferredSide === 'bottom' && top + popHeight > vh - margin) {
      top = Math.max(margin, rect.top - popHeight - gap);
    } else if (preferredSide === 'top' && top < margin) {
      top = Math.min(vh - popHeight - margin, rect.bottom + gap);
    }

    setCoords({ top, left, ready: true });
  };

  useLayoutEffect(() => {
    if (!isOpen || useSheet || !anchorEl) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, useSheet, anchorEl, align, preferredSide, width]);

  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target)) return;
      if (!useSheet && anchorEl?.contains(target)) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, useSheet, anchorEl, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  // Mobile & Tablet Bottom Sheet presentation (< 1024px or anchorless trigger)
  if (useSheet) {
    return createPortal(
      <div
        data-canvas-ui="true"
        className="canvas-chrome-reset fixed inset-0 z-[95] flex items-end justify-center print:hidden"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-[1.5px] animate-fade-in" />
        <div
          ref={popoverRef}
          role="dialog"
          aria-modal="true"
          aria-label={label || 'Edit'}
          className="relative z-10 w-full max-w-lg bg-surface border-t border-border-ui rounded-t-[20px] shadow-[0_-12px_40px_rgba(24,33,57,0.22)] text-ink max-h-[85dvh] overflow-y-auto pb-[max(env(safe-area-inset-bottom),16px)] animate-slide-up"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-center pt-2.5 pb-1">
            <span className="w-10 h-1 rounded-full bg-border-ui-strong" />
          </div>
          {children}
        </div>
      </div>,
      document.body
    );
  }

  // Desktop anchored floating popover
  return createPortal(
    <div
      ref={popoverRef}
      data-canvas-ui="true"
      className="canvas-chrome-reset fixed z-[90] bg-surface border border-border-ui rounded-[12px] shadow-[0_14px_36px_rgba(24,33,57,0.18)] text-ink print:hidden"
      style={{
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        width: `${width}px`,
        opacity: coords.ready ? 1 : 0,
        transition: 'opacity 100ms ease-out',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body
  );
};

export default CanvasPortalPopover;
