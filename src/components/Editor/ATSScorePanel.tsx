import React from 'react';
import { Check, AlertCircle, ArrowRight } from 'lucide-react';
import { ATSValidation, ATSCheckItem } from '../../types/resume.types';

interface ATSScorePanelProps {
  validation: ATSValidation;
  className?: string;
  defaultExpanded?: boolean;
  onJumpToSection?: (sectionName: string, fieldName?: string) => void;
}

/**
 * Transparent ATS Check Panel matching Web-ATS & Mobile-ATS.
 * Separates contact details from formatting checks, explains each rule plainly,
 * links Fix directly to the relevant field, and never promises employer acceptance.
 */
export const ATSScorePanel: React.FC<ATSScorePanelProps> = ({
  validation,
  className = '',
  onJumpToSection,
}) => {
  const checks: ATSCheckItem[] = validation.checks ?? [];
  const totalChecks = checks.length;
  const passedChecks = checks.filter((c) => c.passed);
  const attentionChecks = checks.filter((c) => !c.passed);

  const summaryHeadline =
    totalChecks > 0
      ? `${passedChecks.length} of ${totalChecks} checks passed`
      : `${validation.score} / 100 score`;

  const summarySubtitle =
    attentionChecks.length === 0
      ? 'All formatting and basic contact checks look good.'
      : attentionChecks.length === 1
      ? 'One detail needs your attention.'
      : `${attentionChecks.length} details need your attention.`;

  const allPassed = attentionChecks.length === 0;

  // Order failed/attention items first, followed by passed checks (matches Web-ATS / Mobile-ATS)
  const orderedChecks = [...attentionChecks, ...passedChecks];

  const contactChecks = orderedChecks.filter((c) => c.category === 'contact');
  const formattingChecks = orderedChecks.filter((c) => c.category === 'formatting');

  const renderCheckCard = (check: ATSCheckItem) => {
    if (!check.passed) {
      return (
        <div
          key={check.id}
          className="rounded-[12px] bg-warning-soft border border-[#F3DFC1] px-4 py-3.5 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-ink leading-snug">
                  {check.label}
                </p>
                <p className="text-[12px] text-warning mt-0.5 leading-relaxed">
                  {check.detail}
                </p>
              </div>
            </div>

            {check.fixSection && onJumpToSection && (
              <button
                type="button"
                onClick={() => onJumpToSection(check.fixSection!, check.fixField)}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline flex-shrink-0 min-h-[36px] px-1.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>Fix</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        key={check.id}
        className="rounded-[12px] bg-surface border border-border-ui px-4 py-3.5 flex items-center gap-2.5"
      >
        <Check className="w-4 h-4 text-success stroke-[2.5] flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-success leading-snug">
            {check.label}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className={`space-y-5 ${className}`}>
      <h2 className="text-[24px] font-bold tracking-tight text-ink">ATS check</h2>

      {/* Summary Banner */}
      <div
        className={`rounded-card px-5 py-5 border ${
          allPassed
            ? 'bg-success-soft border-success/15'
            : 'bg-warning-soft border-warning/20'
        }`}
      >
        <p
          className={`text-[22px] font-bold tracking-tight ${
            allPassed ? 'text-success' : 'text-warning'
          }`}
        >
          {summaryHeadline}
        </p>
        <p
          className={`text-[14px] mt-1 ${
            allPassed ? 'text-success/90' : 'text-warning/90'
          }`}
        >
          {summarySubtitle}
        </p>
      </div>

      {/* Contact Details Group */}
      {contactChecks.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted px-0.5">
            Contact details
          </p>
          {contactChecks.map(renderCheckCard)}
        </div>
      )}

      {/* Formatting Checks Group */}
      {formattingChecks.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted px-0.5">
            Formatting checks
          </p>
          {formattingChecks.map(renderCheckCard)}
        </div>
      )}

      {/* Honest Disclaimer */}
      <p className="text-[13px] text-ink-muted leading-relaxed pt-2">
        These checks cover formatting and basic details. Employers may use different
        screening criteria.
      </p>
    </div>
  );
};
