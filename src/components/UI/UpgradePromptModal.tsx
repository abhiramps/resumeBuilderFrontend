import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, Crown, FileText, Sparkles, X } from 'lucide-react';
import { useUpgradePrompt } from '../../contexts/UpgradePromptContext';
import { usePublicConfig } from '../../hooks/useTemplates';
import { formatLimitValue, normalizePlanLimits } from '../../utils/planFormatting';
import { useModalA11y } from '../../utils/modalA11y';
import { Button } from './Button';

interface UpgradePromptModalProps {
  onNavigate?: (to: string) => void;
}

export const UpgradePromptModal: React.FC<UpgradePromptModalProps> = ({ onNavigate }) => {
  const { prompt, closeUpgradePrompt } = useUpgradePrompt();
  const { data: publicConfig } = usePublicConfig();
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalA11y(Boolean(prompt), dialogRef, {
    onClose: closeUpgradePrompt,
  });

  if (!prompt) return null;

  const billingEnabled = publicConfig?.billing?.enabled !== false;
  const paidPlans = (publicConfig?.plans || []).filter((p) => p.slug !== 'free');
  const featuredPaid =
    paidPlans.find((p) => p.limits && (p.limits as Record<string, unknown>).isHighlighted === true) ||
    paidPlans.find((p) => p.slug === 'pro') ||
    paidPlans[0];

  const paidLimits = featuredPaid ? normalizePlanLimits(featuredPaid) : null;

  const planLabel = prompt.plan
    ? prompt.plan.charAt(0).toUpperCase() + prompt.plan.slice(1)
    : 'Free';

  const headingByResource: Record<string, string> = {
    resumes: `You've reached your ${planLabel} resume limit`,
    ai_imports: 'Monthly AI import limit reached',
    ai_ats_checks: 'Monthly AI ATS check limit reached',
    premium_templates: 'Unlock Pro resume templates',
  };

  const title = prompt.title || (prompt.resource && headingByResource[prompt.resource]) || 'Upgrade your plan';

  const hasUsageBar =
    typeof prompt.used === 'number' && typeof prompt.limit === 'number' && prompt.limit > 0;
  const usagePct = hasUsageBar
    ? Math.min(100, Math.round(((prompt.used as number) / (prompt.limit as number)) * 100))
    : 0;

  const resetDateText = prompt.resetsAt
    ? (() => {
        const d = new Date(prompt.resetsAt);
        return Number.isNaN(d.getTime())
          ? null
          : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      })()
    : null;

  const highlights: string[] = paidLimits
    ? [
        `${formatLimitValue(paidLimits.maxResumes, 'resumes')} active resumes`,
        `${formatLimitValue(paidLimits.aiImports, 'AI resume imports / month')}`,
        `${formatLimitValue(paidLimits.aiAtsChecks, 'AI ATS checks / month')}`,
        paidLimits.premiumTemplates ? 'Full access to all Pro templates' : 'Priority ATS formatting',
      ]
    : [
        'Unlimited active resumes',
        '50 AI resume imports per month',
        '50 AI ATS checks per month',
        'Full access to all Pro templates',
      ];

  const handleUpgradeClick = () => {
    const target = prompt.upgradeUrl || '/pricing';
    closeUpgradePrompt();
    if (onNavigate) {
      onNavigate(target);
    } else {
      window.location.href = target;
    }
  };

  const Icon =
    prompt.resource === 'resumes'
      ? FileText
      : prompt.resource === 'ai_imports' || prompt.resource === 'ai_ats_checks'
      ? Sparkles
      : Crown;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-ink/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-prompt-title"
      onClick={closeUpgradePrompt}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-hero bg-surface border border-border-ui shadow-xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 pt-5 sm:pt-6 pb-3.5 sm:pb-4 flex items-start justify-between gap-3 flex-shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center flex-shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="upgrade-prompt-title"
                className="text-[17px] sm:text-[18px] font-bold text-ink leading-snug"
              >
                {title}
              </h2>
              {prompt.message && (
                <p className="text-[13.5px] text-ink-muted mt-1 leading-relaxed">
                  {prompt.message}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={closeUpgradePrompt}
            aria-label="Close upgrade dialog"
            className="w-9 h-9 -mr-1 -mt-1 flex-shrink-0 rounded-control flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-5 sm:pb-6 space-y-4">
          {hasUsageBar && (
            <div className="rounded-card bg-canvas border border-border-ui p-3.5">
              <div className="flex items-center justify-between text-[12.5px] font-semibold mb-1.5">
                <span className="text-ink-muted">
                  {prompt.resource === 'resumes'
                    ? 'Resumes used'
                    : prompt.resource === 'ai_imports'
                    ? 'Monthly AI imports'
                    : 'Monthly AI ATS checks'}
                </span>
                <span className="text-danger">
                  {prompt.used} / {prompt.limit}
                </span>
              </div>
              <div className="h-2 rounded-full bg-border-ui/60 overflow-hidden">
                <div
                  className="h-full rounded-full bg-danger transition-all"
                  style={{ width: `${usagePct}%` }}
                />
              </div>
              {resetDateText && (
                <p className="text-[11.5px] text-ink-subtle mt-1.5">
                  Monthly quota resets on {resetDateText}.
                </p>
              )}
            </div>
          )}

          {billingEnabled && (
            <div className="rounded-card bg-accent-soft/45 border border-accent/20 p-4">
              <p className="text-[12px] font-bold uppercase tracking-wider text-accent mb-2.5">
                {featuredPaid ? `Included in ${featuredPaid.name}` : 'Unlock with Pro'}
              </p>
              <ul className="space-y-2">
                {highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-[13px] text-ink">
                    <Check className="w-4 h-4 text-accent flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
            <Button type="button" variant="secondary" onClick={closeUpgradePrompt}>
              {billingEnabled ? 'Maybe later' : 'Got it'}
            </Button>
            {billingEnabled && (
              <Button
                type="button"
                variant="primary"
                onClick={handleUpgradeClick}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                View Plans & Upgrade
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
