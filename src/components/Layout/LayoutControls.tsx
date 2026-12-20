import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useResumeContext } from '../../contexts/ResumeContext';
import { useResumeBackend } from '../../contexts/ResumeBackendContext';
import { useTemplates } from '../../hooks/useTemplates';
import { LayoutSettings } from '../../types/resume.types';
import { frontendResumeToBackendContent } from '../../utils/resumeConverter';
import { Button } from '../UI/Button';
import { Modal } from '../UI/Modal';
import { Check, ArrowRight, ChevronUp, RotateCcw } from 'lucide-react';

type Unit = 'inches' | 'mm';

export interface LayoutControlsProps {
  /** Opens the Templates picker modal */
  onOpenTemplates?: () => void;
}

const MARGIN_PRESETS = {
  narrow: { top: 0.5, right: 0.5, bottom: 0.5, left: 0.5 },
  normal: { top: 0.75, right: 0.75, bottom: 0.75, left: 0.75 },
  wide: { top: 1.0, right: 1.0, bottom: 1.0, left: 1.0 },
};

const FONT_SIZE_PRESETS = {
  small: { name: 20, title: 11, sectionHeader: 11, body: 9.5 },
  medium: { name: 24, title: 12, sectionHeader: 12, body: 10.5 },
  large: { name: 28, title: 14, sectionHeader: 13, body: 11.5 },
};

const LINE_SPACING_PRESETS = {
  tight: 1.25,
  standard: 1.4,
  airy: 1.6,
};

const TYPEFACES = [
  'Inter',
  'Arial',
  'Helvetica',
  'Times New Roman',
  'Georgia',
  'Calibri',
];

const COLOR_PRESETS = [
  { key: 'slate', label: 'Ink', primary: '#182139', secondary: '#58657D', text: '#182139' },
  { key: 'professional', label: 'Classic Slate', primary: '#2c3e50', secondary: '#555555', text: '#333333' },
  { key: 'indigo', label: 'Accent Indigo', primary: '#5742CE', secondary: '#58657D', text: '#182139' },
  { key: 'emerald', label: 'Deep Pine', primary: '#09755C', secondary: '#4B5563', text: '#1F2937' },
];

const DEFAULT_LAYOUT: LayoutSettings = {
  pageMargins: { top: 0.75, right: 0.75, bottom: 0.75, left: 0.75 },
  sectionSpacing: 16,
  lineHeight: 1.4,
  fontSize: {
    name: 24,
    title: 12,
    sectionHeader: 12,
    body: 10.5,
  },
  fontFamily: 'Inter',
  colors: {
    primary: '#2c3e50',
    secondary: '#555555',
    text: '#333333',
  },
};

export const LayoutControls: React.FC<LayoutControlsProps> = ({ onOpenTemplates }) => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();
  const { templates } = useTemplates();

  const { pageMargins, sectionSpacing, lineHeight, fontSize, fontFamily, colors } = resume.layout;

  const marginsEqual =
    Math.abs(pageMargins.top - pageMargins.right) < 0.01 &&
    Math.abs(pageMargins.top - pageMargins.bottom) < 0.01 &&
    Math.abs(pageMargins.top - pageMargins.left) < 0.01;

  const [linkedMargins, setLinkedMargins] = useState(marginsEqual);
  const [unit, setUnit] = useState<Unit>('inches');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<(() => void) | null>(null);
  const lastLayoutRef = useRef(resume.layout);

  const debouncedSave = useCallback(
    (updatedLayout: LayoutSettings) => {
      if (!currentResume) return;
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      const commit = () => {
        pendingSaveRef.current = null;
        debounceTimerRef.current = null;
        const content = frontendResumeToBackendContent({
          ...resume,
          layout: updatedLayout,
        });
        Promise.resolve(updateResume({ content })).catch(() => {});
      };
      pendingSaveRef.current = commit;
      debounceTimerRef.current = setTimeout(commit, 900);
    },
    [currentResume, resume, updateResume]
  );

  useEffect(() => {
    if (JSON.stringify(lastLayoutRef.current) !== JSON.stringify(resume.layout)) {
      const isSyncedWithBackend =
        currentResume?.content?.layout &&
        JSON.stringify(resume.layout) === JSON.stringify(currentResume.content.layout);
      if (!isSyncedWithBackend) {
        debouncedSave(resume.layout);
      }
      lastLayoutRef.current = resume.layout;
    }
  }, [resume.layout, debouncedSave, currentResume]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        pendingSaveRef.current?.();
      }
    };
  }, []);

  const currentTemplateName =
    templates.find((t) => t.slug === resume.template)?.name ||
    (resume.template === 'professional-sample-1'
      ? 'Technical'
      : (resume.template || 'Professional').replace(/^./, (c) => c.toUpperCase()));

  // Resolve active presets
  const activeTextSize: 'small' | 'medium' | 'large' | null =
    fontSize.body <= 9.8 ? 'small' : fontSize.body >= 11.2 ? 'large' : 'medium';

  const activeMarginPreset: 'narrow' | 'normal' | 'wide' | null =
    marginsEqual
      ? Math.abs(pageMargins.top - 0.5) < 0.05
        ? 'narrow'
        : Math.abs(pageMargins.top - 0.75) < 0.05
        ? 'normal'
        : Math.abs(pageMargins.top - 1.0) < 0.05
        ? 'wide'
        : null
      : null;

  const activeLineSpacing: 'tight' | 'standard' | 'airy' =
    lineHeight <= 1.3 ? 'tight' : lineHeight >= 1.5 ? 'airy' : 'standard';

  const primaryTypeface =
    TYPEFACES.find((f) => (fontFamily || '').toLowerCase().includes(f.toLowerCase())) || 'Inter';

  const formatCombinedMargin = (inches: number) => {
    const mm = Math.round(inches * 25.4);
    return `${Number(inches.toFixed(2))} in / ${mm} mm`;
  };

  const getMinMax = () => {
    if (unit === 'inches') {
      return { min: 0.1, max: 2.0, step: 0.05 };
    }
    return { min: 2.54, max: 50.8, step: 1.27 };
  };

  const marginLimits = getMinMax();

  const toUnitDisplay = (inches: number) =>
    unit === 'inches' ? inches : inches * 25.4;

  const fromUnitDisplay = (val: number) =>
    unit === 'inches'
      ? Math.max(0.1, Math.min(2.0, val))
      : Math.max(0.1, Math.min(2.0, val / 25.4));

  const handleToggleLinked = () => {
    const next = !linkedMargins;
    setLinkedMargins(next);
    if (next) {
      dispatch({
        type: 'UPDATE_MARGINS',
        payload: {
          top: pageMargins.top,
          right: pageMargins.top,
          bottom: pageMargins.top,
          left: pageMargins.top,
        },
      });
    }
  };

  const handleSingleMarginChange = (side: keyof typeof pageMargins, rawVal: number) => {
    if (Number.isNaN(rawVal)) return;
    const inches = fromUnitDisplay(rawVal);
    if (linkedMargins) {
      dispatch({
        type: 'UPDATE_MARGINS',
        payload: { top: inches, right: inches, bottom: inches, left: inches },
      });
    } else {
      dispatch({
        type: 'UPDATE_MARGINS',
        payload: { [side]: inches },
      });
    }
  };

  const handleConfirmResetAll = () => {
    dispatch({ type: 'UPDATE_LAYOUT', payload: DEFAULT_LAYOUT });
    setLinkedMargins(true);
    setShowResetConfirm(false);
  };

  const segmentedBtnClass = (isActive: boolean) =>
    `min-h-[44px] rounded-control text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
      isActive
        ? 'bg-accent-soft text-accent border border-transparent'
        : 'bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas'
    }`;

  return (
    <div className="h-full overflow-y-auto px-5 py-5 custom-scrollbar pb-24 lg:pb-8 bg-surface">
      <div className="space-y-6">
        <h2 className="text-[24px] font-bold tracking-tight text-ink">Design</h2>

        {/* Current Template Row */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] text-ink-muted">Current template</p>
            <p className="text-[18px] font-bold text-ink mt-0.5">{currentTemplateName}</p>
          </div>
          {onOpenTemplates && (
            <Button variant="soft" size="sm" onClick={onOpenTemplates} className="px-5">
              Templates
            </Button>
          )}
        </div>

        {/* Typeface */}
        <div className="space-y-1.5">
          <label
            htmlFor="design-typeface"
            className="block text-[13px] font-semibold text-ink"
          >
            Typeface
          </label>
          <select
            id="design-typeface"
            value={primaryTypeface}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_FONT_FAMILY', payload: e.target.value })
            }
            className="w-full min-h-[46px] px-3.5 bg-surface border border-border-ui-strong rounded-control text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent cursor-pointer"
          >
            {TYPEFACES.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
        </div>

        {/* Text Size */}
        <div className="space-y-2">
          <span className="block text-[13px] font-semibold text-ink">Text size</span>
          <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Text size">
            {(['small', 'medium', 'large'] as const).map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={activeTextSize === size}
                onClick={() =>
                  dispatch({
                    type: 'UPDATE_FONT_SIZES',
                    payload: FONT_SIZE_PRESETS[size],
                  })
                }
                className={segmentedBtnClass(activeTextSize === size)}
              >
                {size.charAt(0).toUpperCase() + size.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Page Margins */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="block text-[13px] font-semibold text-ink">Page margins</span>
            <div className="inline-flex rounded-control border border-border-ui bg-canvas p-0.5">
              {(['inches', 'mm'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-2.5 py-0.5 rounded-[7px] text-[12px] font-semibold transition-colors ${
                    unit === u
                      ? 'bg-surface text-accent shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {u === 'inches' ? 'in' : 'mm'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Page margins">
            {(['narrow', 'normal', 'wide'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={activeMarginPreset === preset}
                onClick={() => {
                  setLinkedMargins(true);
                  dispatch({
                    type: 'UPDATE_MARGINS',
                    payload: MARGIN_PRESETS[preset],
                  });
                }}
                className={segmentedBtnClass(activeMarginPreset === preset)}
              >
                {preset.charAt(0).toUpperCase() + preset.slice(1)}
              </button>
            ))}
          </div>

          {/* Range Adjuster(s) below Narrow / Normal / Wide */}
          <div className="p-3.5 rounded-card bg-canvas border border-border-ui space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleToggleLinked}
                aria-pressed={linkedMargins}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline min-h-[32px] rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {linkedMargins && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span>{linkedMargins ? 'Link all margins' : 'Unlinked margins'}</span>
              </button>

              {linkedMargins && (
                <span className="text-[12px] font-semibold text-ink-muted">
                  {formatCombinedMargin(pageMargins.top)}
                </span>
              )}
            </div>

            {linkedMargins ? (
              <div className="space-y-1">
                <input
                  type="range"
                  aria-label="All page margins"
                  min={marginLimits.min}
                  max={marginLimits.max}
                  step={marginLimits.step}
                  value={toUnitDisplay(pageMargins.top)}
                  onChange={(e) =>
                    handleSingleMarginChange('top', parseFloat(e.target.value))
                  }
                  className="w-full h-2 bg-border-ui rounded-lg appearance-none cursor-pointer accent-accent"
                />
                <div className="flex justify-between text-[11px] text-ink-muted">
                  <span>{unit === 'inches' ? '0.10"' : '2.5 mm'}</span>
                  <span>{unit === 'inches' ? '2.00"' : '50.8 mm'}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
                  <div key={side} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`margin-${side}`}
                        className="text-[12px] font-semibold text-ink capitalize"
                      >
                        {side}
                      </label>
                      <span className="text-[12px] font-medium text-ink-muted">
                        {toUnitDisplay(pageMargins[side]).toFixed(unit === 'inches' ? 2 : 1)}
                        {unit === 'inches' ? '"' : ' mm'}
                      </span>
                    </div>
                    <input
                      id={`margin-${side}`}
                      type="range"
                      min={marginLimits.min}
                      max={marginLimits.max}
                      step={marginLimits.step}
                      value={toUnitDisplay(pageMargins[side])}
                      onChange={(e) =>
                        handleSingleMarginChange(side, parseFloat(e.target.value))
                      }
                      className="w-full h-2 bg-border-ui rounded-lg appearance-none cursor-pointer accent-accent"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Line Spacing */}
        <div className="space-y-2">
          <span className="block text-[13px] font-semibold text-ink">Line spacing</span>
          <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Line spacing">
            {(['tight', 'standard', 'airy'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={activeLineSpacing === preset}
                onClick={() =>
                  dispatch({
                    type: 'UPDATE_SPACING',
                    payload: { lineHeight: LINE_SPACING_PRESETS[preset] },
                  })
                }
                className={segmentedBtnClass(activeLineSpacing === preset)}
              >
                {preset.charAt(0).toUpperCase() + preset.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Advanced Typography and Spacing Toggle */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
            className="w-full min-h-[46px] px-4 rounded-control bg-surface border border-border-ui hover:border-border-ui-strong text-[14px] font-semibold text-ink flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>Advanced typography and spacing</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4 text-ink-muted" />
            ) : (
              <ArrowRight className="w-4 h-4 text-ink-muted" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-4 p-4 rounded-card bg-canvas border border-border-ui space-y-5">
              {/* Individual Type Scales */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                    Type scale (pt)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_FONT_SIZES',
                        payload: DEFAULT_LAYOUT.fontSize,
                      })
                    }
                    className="text-[12px] font-semibold text-accent hover:underline"
                  >
                    Reset sizes
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ['name', 'Name', 16, 36],
                      ['title', 'Title', 10, 20],
                      ['sectionHeader', 'Headings', 10, 18],
                      ['body', 'Body', 8.5, 14],
                    ] as const
                  ).map(([key, label, min, max]) => (
                    <label key={key} className="block space-y-1">
                      <span className="text-[12px] font-medium text-ink-muted">
                        {label} ({fontSize[key]} pt)
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min={min}
                        max={max}
                        value={fontSize[key]}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v)) {
                            dispatch({
                              type: 'UPDATE_FONT_SIZES',
                              payload: { [key]: v },
                            });
                          }
                        }}
                        className="w-full min-h-[40px] px-3 bg-surface border border-border-ui-strong rounded-control text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Section Spacing */}
              <div className="space-y-2 pt-2 border-t border-border-ui">
                <div className="flex items-center justify-between">
                  <label htmlFor="section-spacing" className="text-[13px] font-semibold text-ink">
                    Section spacing
                  </label>
                  <span className="text-[13px] text-ink-muted">{sectionSpacing} px</span>
                </div>
                <input
                  id="section-spacing"
                  type="range"
                  min={8}
                  max={32}
                  step={2}
                  value={sectionSpacing}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_SPACING',
                      payload: { sectionSpacing: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-accent cursor-pointer"
                />
              </div>

              {/* Accent Color Palette */}
              <div className="space-y-2.5 pt-2 border-t border-border-ui">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-ink">Accent color</span>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_COLORS',
                        payload: DEFAULT_LAYOUT.colors,
                      })
                    }
                    className="text-[12px] font-semibold text-accent hover:underline"
                  >
                    Reset colors
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_PRESETS.map((preset) => {
                    const active = colors.primary.toLowerCase() === preset.primary.toLowerCase();
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() =>
                          dispatch({
                            type: 'UPDATE_COLORS',
                            payload: {
                              primary: preset.primary,
                              secondary: preset.secondary,
                              text: preset.text,
                            },
                          })
                        }
                        className={`inline-flex items-center gap-2 px-3 min-h-[38px] rounded-control text-[13px] font-medium border transition-colors ${
                          active
                            ? 'bg-accent-soft border-accent-border text-accent'
                            : 'bg-surface border-border-ui text-ink hover:border-border-ui-strong'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/10"
                          style={{ backgroundColor: preset.primary }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}

                  <label className="inline-flex items-center gap-1.5 px-2.5 min-h-[38px] rounded-control bg-surface border border-border-ui text-[13px] font-medium text-ink cursor-pointer">
                    <input
                      type="color"
                      value={colors.primary}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_COLORS',
                          payload: { primary: e.target.value },
                        })
                      }
                      aria-label="Custom accent color"
                      className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                    />
                    <span>Custom</span>
                  </label>
                </div>
              </div>

              {/* Scoped Reset All Button (confirmed via modal) */}
              <div className="pt-2 border-t border-border-ui">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-danger hover:underline min-h-[36px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset all design settings…</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirm Reset All Modal */}
      <Modal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        title="Reset design settings"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-[14px] text-ink-muted leading-relaxed">
            This restores typeface, text sizes, page margins, spacing, and accent colors
            back to defaults. Your resume text and sections will not be affected.
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setShowResetConfirm(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmResetAll}>
              Reset design
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
