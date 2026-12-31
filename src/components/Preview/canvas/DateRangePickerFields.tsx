import React, { useMemo } from 'react';
import { Calendar, Check, Trash2, X } from 'lucide-react';
import { NativeSelect } from '../../UI/NativeSelect';

export const DATE_MONTHS = [
  { value: '', label: 'Month' },
  { value: '01', label: 'Jan' },
  { value: '02', label: 'Feb' },
  { value: '03', label: 'Mar' },
  { value: '04', label: 'Apr' },
  { value: '05', label: 'May' },
  { value: '06', label: 'Jun' },
  { value: '07', label: 'Jul' },
  { value: '08', label: 'Aug' },
  { value: '09', label: 'Sep' },
  { value: '10', label: 'Oct' },
  { value: '11', label: 'Nov' },
  { value: '12', label: 'Dec' },
];

const MONTH_NAME_MAP: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

/**
 * Robustly parses YYYY-MM, YYYY, "Jan 2023", "January 2023", and "01/2023"
 * without Date() UTC timezone shifts.
 */
export const parseMonthYear = (raw?: string): { month: string; year: string } => {
  if (!raw) return { month: '', year: '' };
  const trimmed = raw.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})/);
  if (isoMatch) {
    return { year: isoMatch[1], month: isoMatch[2].padStart(2, '0') };
  }
  const yearOnly = trimmed.match(/^(\d{4})$/);
  if (yearOnly) {
    return { year: yearOnly[1], month: '' };
  }
  const textMatch = trimmed.match(/^([a-zA-Z]+)\.?\s+(\d{4})$/);
  if (textMatch) {
    const m = MONTH_NAME_MAP[textMatch[1].toLowerCase()] || '';
    return { month: m, year: textMatch[2] };
  }
  const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    return { month: slashMatch[1].padStart(2, '0'), year: slashMatch[2] };
  }
  return { month: '', year: '' };
};

export const composeMonthYear = (month: string, year: string): string => {
  if (!year) return '';
  return month ? `${year}-${month}` : year;
};

export interface DateRangePickerFieldsProps {
  startDate?: string;
  endDate?: string;
  current?: boolean;
  showCurrentToggle?: boolean;
  currentLabel?: string;
  startLabel?: string;
  endLabel?: string;
  onCommit: (next: { startDate: string; endDate: string; current: boolean }) => void;
  onClose: () => void;
}

/**
 * Shared responsive Date Range Picker content used by both InlineEditableDateRange
 * (direct canvas tap) and CanvasMobileActionBar (mobile dock "Dates" button).
 * Uses 44px touch targets and 16px selects on mobile/tablet (< 1024px) to prevent
 * iOS Safari auto-zoom, and compact controls on desktop (>= 1024px).
 */
export const DateRangePickerFields: React.FC<DateRangePickerFieldsProps> = ({
  startDate = '',
  endDate = '',
  current = false,
  showCurrentToggle = false,
  currentLabel = 'Currently here (Present)',
  startLabel = 'Start date',
  endLabel = 'End date',
  onCommit,
  onClose,
}) => {
  const years = useMemo(() => {
    const currentYear = new Date().getFullYear() + 6;
    const list: string[] = [];
    for (let y = currentYear; y >= 1970; y--) {
      list.push(String(y));
    }
    return list;
  }, []);

  const parsedStart = parseMonthYear(startDate);
  const parsedEnd = parseMonthYear(endDate);

  const handleStartChange = (nextMonth: string, nextYear: string) => {
    const yearToUse = nextYear || (nextMonth ? String(new Date().getFullYear()) : '');
    onCommit({
      startDate: composeMonthYear(nextMonth, yearToUse),
      endDate,
      current,
    });
  };

  const handleEndChange = (nextMonth: string, nextYear: string) => {
    const yearToUse = nextYear || (nextMonth ? String(new Date().getFullYear()) : '');
    onCommit({
      startDate,
      endDate: composeMonthYear(nextMonth, yearToUse),
      current: false,
    });
  };

  const handleCurrentToggle = (checked: boolean) => {
    onCommit({
      startDate,
      endDate: checked ? '' : endDate,
      current: checked,
    });
  };

  const handleClear = () => {
    onCommit({ startDate: '', endDate: '', current: false });
    onClose();
  };

  const selectCls =
    'min-h-[44px] lg:min-h-[34px] bg-canvas focus:bg-surface lg:text-[12.5px]';

  return (
    <div className="p-4 lg:p-3.5 space-y-3.5 lg:space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[13px] lg:text-[12px] font-bold uppercase tracking-[0.06em] text-ink-muted flex items-center gap-1.5">
          <Calendar className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-accent" />
          Edit dates
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-8 h-8 lg:w-6 lg:h-6 rounded-[8px] lg:rounded-[6px] flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
        >
          <X className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
        </button>
      </div>

      {/* Start Date */}
      <div className="space-y-1.5 lg:space-y-1">
        <span className="block text-[13px] lg:text-[11.5px] font-semibold text-ink-subtle">
          {startLabel}
        </span>
        <div className="grid grid-cols-2 gap-2.5 lg:gap-2">
          <NativeSelect
            selectSize="xs"
            aria-label={`${startLabel} month`}
            value={parsedStart.month}
            onChange={(e) => handleStartChange(e.target.value, parsedStart.year)}
            className={selectCls}
          >
            {DATE_MONTHS.map((m) => (
              <option key={m.value || 'none'} value={m.value}>
                {m.label}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            selectSize="xs"
            aria-label={`${startLabel} year`}
            value={parsedStart.year}
            onChange={(e) => handleStartChange(parsedStart.month, e.target.value)}
            className={selectCls}
          >
            <option value="">Year</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {/* End Date */}
      <div className="space-y-1.5 lg:space-y-1">
        <span className="block text-[13px] lg:text-[11.5px] font-semibold text-ink-subtle">
          {endLabel}
        </span>
        <div className="grid grid-cols-2 gap-2.5 lg:gap-2">
          <NativeSelect
            selectSize="xs"
            aria-label={`${endLabel} month`}
            value={current ? '' : parsedEnd.month}
            disabled={current}
            onChange={(e) => handleEndChange(e.target.value, parsedEnd.year)}
            className={selectCls}
          >
            {DATE_MONTHS.map((m) => (
              <option key={m.value || 'none'} value={m.value}>
                {m.label}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            selectSize="xs"
            aria-label={`${endLabel} year`}
            value={current ? '' : parsedEnd.year}
            disabled={current}
            onChange={(e) => handleEndChange(parsedEnd.month, e.target.value)}
            className={selectCls}
          >
            <option value="">Year</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {showCurrentToggle && (
        <label className="flex items-center gap-2.5 min-h-[40px] lg:min-h-0 text-[14px] lg:text-[12.5px] font-medium text-ink cursor-pointer select-none pt-0.5">
          <input
            type="checkbox"
            checked={current}
            onChange={(e) => handleCurrentToggle(e.target.checked)}
            className="w-5 h-5 lg:w-4 lg:h-4 rounded border-border-ui-strong text-accent focus:ring-accent"
          />
          <span>{currentLabel}</span>
        </label>
      )}

      {/* Footer actions */}
      <div className="flex items-center justify-between pt-3 lg:pt-2 border-t border-border-ui">
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 min-h-[42px] lg:min-h-0 px-3 lg:px-2 py-2 lg:py-1 rounded-[10px] lg:rounded-[7px] text-[14px] lg:text-[12px] font-medium text-danger hover:bg-danger-soft transition-colors"
        >
          <Trash2 className="w-4 h-4 lg:w-3 lg:h-3" />
          <span>Clear</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 min-h-[42px] lg:min-h-0 px-5 lg:px-3 py-2 lg:py-1 rounded-[10px] lg:rounded-[7px] text-[14px] lg:text-[12px] font-semibold bg-accent text-white hover:bg-accent-hover transition-colors"
        >
          <Check className="w-4 h-4 lg:w-3 lg:h-3" />
          <span>Done</span>
        </button>
      </div>
    </div>
  );
};

export default DateRangePickerFields;
