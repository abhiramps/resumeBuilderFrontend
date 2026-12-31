import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Loader2,
  RefreshCw,
  X,
  Lightbulb,
  Target,
  ListChecks,
  LayoutDashboard,
} from 'lucide-react';
import type {
  ATSValidation,
  ATSCheckItem,
  ATSCheckCategory,
  Resume,
} from '../../types/resume.types';
import type { AtsSuggestion, AtsSuggestionPriority } from '../../types/ats.types';
import { useAtsAnalysis } from '../../hooks/useAtsAnalysis';
import { usePublicConfig } from '../../hooks/useTemplates';
import { extractPlaceholders } from '../../utils/atsPayload';
import { InlineAlert } from '../UI/InlineAlert';

interface ATSScorePanelProps {
  validation: ATSValidation;
  resume: Resume;
  resumeId?: string;
  dispatch: React.Dispatch<any>;
  className?: string;
  defaultExpanded?: boolean;
  onJumpToSection?: (sectionName: string, fieldName?: string) => void;
}

type PanelTab = 'overview' | 'suggestions' | 'keywords' | 'checks';

const RULE_WEIGHT = 0.4;
const AI_WEIGHT = 0.6;
const RULE_MAX_POINTS = Math.round(RULE_WEIGHT * 100);
const AI_MAX_POINTS = Math.round(AI_WEIGHT * 100);
const MAX_JD_CHARS = 8000;

interface ScoreBand {
  label: string;
  hint: string;
  badgeCls: string;
}

const getScoreBand = (score: number): ScoreBand => {
  if (score >= 85) {
    return {
      label: 'Strong',
      hint: 'Recruiter-ready across formatting and impact.',
      badgeCls: 'bg-success-soft text-success',
    };
  }
  if (score >= 70) {
    return {
      label: 'Good',
      hint: 'Competitive — a few high-impact upgrades available.',
      badgeCls: 'bg-success-soft text-success',
    };
  }
  if (score >= 55) {
    return {
      label: 'Fair',
      hint: 'Solid base — strengthen metrics and clarity to stand out.',
      badgeCls: 'bg-warning-soft text-warning',
    };
  }
  return {
    label: 'Needs work',
    hint: 'Address the priority checks and AI suggestions below.',
    badgeCls: 'bg-danger-soft text-danger',
  };
};

const CATEGORY_ORDER: ATSCheckCategory[] = [
  'contact',
  'structure',
  'formatting',
  'content',
  'completeness',
];
const CATEGORY_LABEL: Record<ATSCheckCategory, string> = {
  contact: 'Contact details',
  structure: 'Structure',
  formatting: 'Formatting',
  content: 'Content quality',
  completeness: 'Completeness',
};

const PRIORITY_STYLE: Record<AtsSuggestionPriority, string> = {
  high: 'bg-danger-soft text-danger',
  medium: 'bg-warning-soft text-warning',
  low: 'bg-accent-soft text-accent',
};

const scoreTone = (score: number): { text: string; stroke: string; bar: string } => {
  if (score >= 70) return { text: 'text-success', stroke: '#09755C', bar: 'bg-success' };
  if (score >= 55) return { text: 'text-warning', stroke: '#B9772F', bar: 'bg-[#B9772F]' };
  return { text: 'text-danger', stroke: '#A73543', bar: 'bg-danger' };
};

const ScoreRing: React.FC<{
  score: number;
  size?: number;
  mode?: 'full' | 'preliminary';
}> = ({ score, size = 104, mode = 'full' }) => {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  const tone = scoreTone(clamped);

  if (mode === 'preliminary') {
    const earnedPoints = Math.round(clamped * RULE_WEIGHT);
    const maxFormatArc = c * RULE_WEIGHT;
    const earnedArc = (earnedPoints / 100) * c;

    return (
      <div
        className="relative flex-shrink-0"
        style={{ width: size, height: size }}
        role="img"
        aria-label={`Format and structure score: ${earnedPoints} out of ${RULE_MAX_POINTS} points. Run AI analysis to evaluate the remaining ${AI_MAX_POINTS} points.`}
      >
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          {/* Full circle dashed track represents the un-evaluated AI portion (60%) */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#D6DCE8"
            strokeWidth={9}
            strokeDasharray="4 4"
          />
          {/* Solid base track for the 40% format & structure segment */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#EEF0F6"
            strokeWidth={10}
            strokeDasharray={`${maxFormatArc} ${c}`}
          />
          {/* Earned format & structure progress within the 40% segment */}
          {earnedArc > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={tone.stroke}
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={`${earnedArc} ${c}`}
              style={{ transition: 'stroke-dasharray 400ms ease' }}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-[26px] font-bold leading-none ${tone.text}`}>{earnedPoints}</span>
          <span className="text-[11px] font-medium text-ink-muted mt-0.5">/ {RULE_MAX_POINTS} pts</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex-shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Score: ${clamped} out of 100`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF0F6" strokeWidth={10} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone.stroke}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-[28px] font-bold leading-none ${tone.text}`}>{clamped}</span>
        <span className="text-[11px] text-ink-muted mt-0.5">/ 100</span>
      </div>
    </div>
  );
};

const ScoreBar: React.FC<{ label: string; score: number; hint?: string }> = ({ label, score, hint }) => (
  <div>
    <div className="flex items-center justify-between text-[13px]">
      <span className="font-medium text-ink">{label}</span>
      <span className={`font-semibold ${scoreTone(score).text}`}>{score}</span>
    </div>
    <div
      className="mt-1 h-1.5 rounded-full bg-canvas overflow-hidden"
      role="progressbar"
      aria-valuenow={score}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={`h-full rounded-full ${scoreTone(score).bar}`} style={{ width: `${score}%` }} />
    </div>
    {hint && <p className="text-[12px] text-ink-muted mt-1 leading-snug">{hint}</p>}
  </div>
);

const SuggestionCard: React.FC<{
  suggestion: AtsSuggestion;
  applied: boolean;
  canApply: boolean;
  onApply: (text: string) => void;
  onDismiss: () => void;
}> = ({ suggestion: s, applied, canApply, onApply, onDismiss }) => {
  const placeholders = useMemo(() => (s.rewrite ? extractPlaceholders(s.rewrite) : []), [s.rewrite]);
  const [fills, setFills] = useState<Record<string, string>>({});
  const filled = placeholders.every((p) => (fills[p] || '').trim());
  const finalText = useMemo(() => {
    let text = s.rewrite || '';
    placeholders.forEach((p) => {
      text = text.split(p).join((fills[p] || '').trim());
    });
    return text;
  }, [s.rewrite, placeholders, fills]);

  return (
    <div className="rounded-[12px] border border-border-ui bg-surface px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span
            className={`inline-block text-[11px] font-semibold uppercase tracking-wide rounded-full px-2 py-0.5 ${PRIORITY_STYLE[s.priority]}`}
          >
            {s.priority}
          </span>
          <p className="text-[14px] font-semibold text-ink leading-snug mt-1.5">{s.title}</p>
        </div>
        {!applied && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={`Dismiss suggestion: ${s.title}`}
            className="w-8 h-8 -mr-1.5 -mt-1 flex items-center justify-center rounded-control text-ink-muted hover:text-ink hover:bg-canvas flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <p className="text-[13px] text-ink-muted mt-1 leading-relaxed">{s.detail}</p>

      {s.applicable && s.original && s.rewrite && (
        <div className="mt-3 space-y-2">
          <div className="rounded-control bg-danger-soft px-3 py-2">
            <p className="text-[11px] font-semibold text-danger uppercase tracking-wide">Current</p>
            <p className="text-[13px] text-ink mt-0.5 leading-snug">{s.original}</p>
          </div>
          <div className="rounded-control bg-success-soft px-3 py-2">
            <p className="text-[11px] font-semibold text-success uppercase tracking-wide">Suggested</p>
            <p className="text-[13px] text-ink mt-0.5 leading-snug">{s.rewrite}</p>
          </div>

          {placeholders.length > 0 && !applied && (
            <div className="space-y-1.5">
              <p className="text-[12px] text-ink-muted">
                Fill in your real numbers (we never invent metrics):
              </p>
              {placeholders.map((p) => (
                <label key={p} className="flex items-center gap-2 text-[12px] text-ink">
                  <span className="w-16 font-mono text-ink-muted flex-shrink-0">{p}</span>
                  <input
                    type="text"
                    value={fills[p] || ''}
                    onChange={(e) => setFills((prev) => ({ ...prev, [p]: e.target.value }))}
                    placeholder="Your value"
                    className="flex-1 min-w-0 rounded-control border border-border-ui px-2.5 py-1.5 text-[16px] sm:text-[13px] focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </label>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {applied ? (
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-success">
                <Check className="w-4 h-4" /> Applied. Use Undo to revert.
              </span>
            ) : canApply ? (
              <button
                type="button"
                disabled={!filled}
                onClick={() => onApply(finalText)}
                className="inline-flex items-center gap-1.5 rounded-control bg-accent text-white text-[13px] font-semibold px-3.5 min-h-[36px] hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <Check className="w-4 h-4" /> Apply
              </button>
            ) : (
              <span className="text-[12px] text-ink-muted">
                This text changed since the analysis, so it can&apos;t be applied automatically.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * ATS check panel.
 * - Rule-based checks run instantly on every edit (free, deterministic).
 * - AI analysis is on demand: score blend, categorised suggestions with one-click rewrites,
 *   and optional job-description keyword matching. Never promises employer acceptance.
 */
export const ATSScorePanel: React.FC<ATSScorePanelProps> = ({
  validation,
  resume,
  resumeId,
  dispatch,
  className = '',
  onJumpToSection,
}) => {
  const navigate = useNavigate();
  const { data: publicConfig } = usePublicConfig();
  const billingEnabled = publicConfig?.billing?.enabled !== false;
  const [tab, setTab] = useState<PanelTab>('overview');
  const [errorDismissed, setErrorDismissed] = useState(false);
  const ai = useAtsAnalysis({ resume, resumeId, ruleScore: validation.score, dispatch });
  const { result } = ai;

  React.useEffect(() => {
    if (ai.error) {
      setErrorDismissed(false);
    }
  }, [ai.error]);

  const checks: ATSCheckItem[] = validation.checks ?? [];
  const failedChecks = checks.filter((c) => !c.passed);
  const passedChecks = checks.filter((c) => c.passed);

  const formatPoints = Math.round(validation.score * RULE_WEIGHT);
  const overall = result
    ? Math.round(RULE_WEIGHT * validation.score + AI_WEIGHT * result.aiScore)
    : validation.score;
  const overallBand = result ? getScoreBand(overall) : null;

  const visibleSuggestions = (result?.suggestions ?? []).filter((s) => !ai.dismissedIds.has(s.id));
  const pendingCount = visibleSuggestions.filter((s) => !ai.appliedIds.has(s.id)).length;

  const quotaExhausted = Boolean(ai.quota && ai.quota.limit !== -1 && ai.quota.remaining <= 0);
  const quotaText = ai.quota
    ? ai.quota.limit === -1
      ? 'Unlimited AI analyses'
      : `${Math.max(0, ai.quota.remaining)} of ${ai.quota.limit} AI analyses left this period`
    : null;

  const jdChanged = Boolean(result && ai.jobDescription.trim() !== ai.ranJobDescription);

  const badge = result
    ? ai.isStale
      ? { text: 'AI result out of date', cls: 'bg-warning-soft text-warning' }
      : { text: `AI-verified · ${overallBand!.label}`, cls: overallBand!.badgeCls }
    : { text: `Preliminary · ${RULE_MAX_POINTS}% checked`, cls: 'bg-accent-soft text-accent' };

  const renderRunButton = (label?: string) => (
    <button
      type="button"
      onClick={ai.run}
      disabled={ai.isRunning || quotaExhausted}
      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-control bg-accent text-white text-[14px] font-semibold px-4 min-h-[44px] hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
    >
      {ai.isRunning ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" /> Analyzing with AI…
        </>
      ) : result ? (
        <>
          <RefreshCw className="w-4 h-4" /> {label || 'Re-run AI analysis'}
        </>
      ) : (
        <>
          <Sparkles className="w-4 h-4" /> {label || 'Run AI analysis'}
        </>
      )}
    </button>
  );

  const renderCheck = (check: ATSCheckItem) =>
    !check.passed ? (
      <div key={check.id} className="rounded-[12px] bg-warning-soft border border-[#F3DFC1] px-3.5 sm:px-4 py-3.5 min-w-0">
        <div className="flex items-start justify-between gap-2.5 sm:gap-3 min-w-0">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <AlertCircle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-ink leading-snug break-words">{check.label}</p>
              <p className="text-[12px] text-warning mt-0.5 leading-relaxed break-words">{check.detail}</p>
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
    ) : (
      <div
        key={check.id}
        className="rounded-[12px] bg-surface border border-border-ui px-3.5 sm:px-4 py-3 flex items-center gap-2.5 min-w-0"
      >
        <Check className="w-4 h-4 text-success stroke-[2.5] flex-shrink-0" />
        <p className="text-[14px] font-semibold text-success leading-snug break-words min-w-0">{check.label}</p>
      </div>
    );

  const tabs: Array<{ id: PanelTab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-3.5 h-3.5 flex-shrink-0" /> },
    { id: 'suggestions', label: 'Suggestions', icon: <Lightbulb className="w-3.5 h-3.5 flex-shrink-0" />, count: result ? pendingCount : undefined },
    { id: 'keywords', label: 'Keywords', icon: <Target className="w-3.5 h-3.5 flex-shrink-0" /> },
    { id: 'checks', label: 'Checks', icon: <ListChecks className="w-3.5 h-3.5 flex-shrink-0" />, count: failedChecks.length || undefined },
  ];

  return (
    <div className={`space-y-5 min-w-0 ${className}`}>
      <h2 className="text-[24px] font-bold tracking-tight text-ink">ATS check</h2>

      <div
        role="tablist"
        aria-label="ATS check sections"
        className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1 rounded-control bg-canvas p-1"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-w-0 inline-flex items-center justify-center gap-1.5 rounded-[8px] px-2.5 min-h-[38px] text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              tab === t.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t.icon}
            <span className="truncate">{t.label}</span>
            {t.count !== undefined && t.count > 0 && (
              <span className="rounded-full bg-accent-soft text-accent text-[11px] px-1.5 flex-shrink-0">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {ai.error && !errorDismissed && (
        <InlineAlert
          variant={ai.error.code === 'AI_QUOTA_EXCEEDED' ? 'warning' : 'error'}
          title={
            ai.error.code === 'AI_QUOTA_EXCEEDED'
              ? 'Monthly AI limit reached'
              : ai.error.code === 'AI_TIMEOUT'
              ? 'AI analysis timed out'
              : ai.error.code === 'NETWORK_ERROR'
              ? 'Connection issue'
              : 'AI analysis unavailable'
          }
          message={ai.error.message}
          action={
            ai.error.code === 'AI_QUOTA_EXCEEDED' && billingEnabled
              ? {
                  label: 'Upgrade Plan',
                  onClick: () => navigate('/pricing'),
                }
              : ai.error.code !== 'AI_QUOTA_EXCEEDED'
              ? {
                  label: 'Try again',
                  icon: 'retry',
                  onClick: () => void ai.run(),
                }
              : undefined
          }
          onDismiss={() => setErrorDismissed(true)}
        />
      )}

      {/* ---------------- Overview ---------------- */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="rounded-card border border-border-ui bg-surface px-4 sm:px-5 py-5">
            {!result ? (
              <>
                <div className="flex flex-col min-[360px]:flex-row items-center gap-3.5 sm:gap-5 text-center min-[360px]:text-left">
                  <ScoreRing score={validation.score} mode="preliminary" />
                  <div className="min-w-0 flex-1">
                    <span className={`inline-block text-[11px] font-semibold rounded-full px-2 py-0.5 ${badge.cls}`}>
                      {badge.text}
                    </span>
                    <p className="text-[17px] sm:text-[18px] font-bold text-ink mt-1.5 leading-tight">
                      {failedChecks.length === 0 ? 'Format & structure ready' : 'Format checks need attention'}
                    </p>
                    {failedChecks.length > 0 ? (
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px]">
                        <span className="text-warning font-medium">
                          {failedChecks.length} of {checks.length} checks need attention
                        </span>
                        <button
                          type="button"
                          onClick={() => setTab('checks')}
                          className="inline-flex items-center gap-0.5 font-semibold text-accent hover:underline"
                        >
                          <span>View</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-[12px] text-success mt-1 font-medium">
                        All {checks.length} instant format checks passed
                      </p>
                    )}
                  </div>
                </div>

                {/* Two-pillar breakdown showing 40% verified + 60% pending AI review */}
                <div className="mt-4 pt-3.5 border-t border-border-ui grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('checks')}
                    className="text-left rounded-[10px] bg-canvas px-3 py-2.5 hover:bg-[#ECEFF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-ink-muted font-medium">
                      <span>Format &amp; structure</span>
                      <span>{RULE_MAX_POINTS}%</span>
                    </div>
                    <p className={`text-[15px] font-bold mt-0.5 ${scoreTone(validation.score).text}`}>
                      {formatPoints} / {RULE_MAX_POINTS} pts
                    </p>
                    <p className="text-[11.5px] text-ink-muted mt-0.5">
                      {passedChecks.length}/{checks.length} checks passed
                    </p>
                  </button>

                  <div className="rounded-[10px] border border-dashed border-border-ui-strong bg-canvas/50 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-ink-muted font-medium">
                      <span>AI impact &amp; keywords</span>
                      <span>{AI_MAX_POINTS}%</span>
                    </div>
                    <p className="text-[14px] font-semibold text-ink-muted mt-0.5">Not checked yet</p>
                    <p className="text-[11.5px] text-ink-muted mt-0.5">
                      Run AI below to unlock full score
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col min-[360px]:flex-row items-center gap-3.5 sm:gap-5 text-center min-[360px]:text-left">
                  <ScoreRing score={overall} />
                  <div className="min-w-0 flex-1">
                    <span className={`inline-block text-[11px] font-semibold rounded-full px-2 py-0.5 ${badge.cls}`}>
                      {badge.text}
                    </span>
                    <p className="text-[17px] sm:text-[18px] font-bold text-ink mt-1.5 leading-tight">
                      Overall ATS score
                    </p>
                    <p className="text-[12px] text-ink-muted mt-1 leading-snug">
                      {overallBand!.hint}
                    </p>
                  </div>
                </div>

                {/* Side-by-side verified pillars */}
                <div className="mt-4 pt-3.5 border-t border-border-ui grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('checks')}
                    className="text-left rounded-[10px] bg-canvas px-3 py-2.5 hover:bg-[#ECEFF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] text-ink-muted font-medium">
                      <span className="truncate">Format &amp; structure</span>
                      <span className="flex-shrink-0">{RULE_MAX_POINTS}%</span>
                    </div>
                    <p className="text-[15px] font-bold mt-0.5 text-ink">
                      <span className={scoreTone(validation.score).text}>{validation.score}</span>
                      <span className="text-[11.5px] font-normal text-ink-muted"> / 100</span>
                    </p>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      {passedChecks.length}/{checks.length} checks
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('suggestions')}
                    className="text-left rounded-[10px] bg-canvas px-3 py-2.5 hover:bg-[#ECEFF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] text-ink-muted font-medium">
                      <span className="truncate">AI content &amp; impact</span>
                      <span className="flex-shrink-0">{AI_MAX_POINTS}%</span>
                    </div>
                    <p className="text-[15px] font-bold mt-0.5 text-ink">
                      <span className={scoreTone(result.aiScore).text}>{result.aiScore}</span>
                      <span className="text-[11.5px] font-normal text-ink-muted"> / 100</span>
                    </p>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      {pendingCount > 0
                        ? `${pendingCount} suggestion${pendingCount === 1 ? '' : 's'}`
                        : 'All suggestions reviewed'}
                    </p>
                  </button>
                </div>

                {result.verdict && (
                  <p className="text-[13px] text-ink mt-3.5 leading-relaxed">{result.verdict}</p>
                )}

                {(pendingCount > 0 || !result.keywords) && (
                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    {pendingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setTab('suggestions')}
                        className="inline-flex items-center gap-1 rounded-control bg-accent-soft text-accent text-[12px] font-semibold px-3 py-1.5 hover:bg-accent/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <span>
                          Review {pendingCount} AI suggestion{pendingCount === 1 ? '' : 's'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!result.keywords && (
                      <button
                        type="button"
                        onClick={() => setTab('keywords')}
                        className="inline-flex items-center gap-1 rounded-control bg-canvas text-ink text-[12px] font-semibold px-3 py-1.5 hover:bg-[#ECEFF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <span>Match a job description</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="rounded-card border border-border-ui bg-surface px-4 sm:px-5 py-4 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent flex-shrink-0" />
              <p className="text-[14px] font-semibold text-ink">
                {result ? 'AI review' : `Unlock your full ATS score (${AI_MAX_POINTS}%)`}
              </p>
            </div>
            {!result && (
              <p className="text-[13px] text-ink-muted leading-relaxed">
                Format checks only verify parsing, layout, and basic completeness ({RULE_MAX_POINTS}% of your score).
                Run AI analysis to score real bullet impact, clarity, and job keyword fit ({AI_MAX_POINTS}%) — with
                one-click rewrites.
              </p>
            )}
            {result && ai.isStale && (
              <p className="text-[12.5px] text-warning leading-snug">
                You edited your resume since this AI review. Re-run to refresh your AI score and suggestions.
              </p>
            )}
            {renderRunButton()}
            {quotaText && <p className="text-[12px] text-ink-muted">{quotaText}</p>}
            {quotaExhausted && (
              <div className="rounded-control bg-warning-soft border border-warning/30 p-3 space-y-2">
                <p className="text-[12.5px] text-ink leading-snug">
                  You&apos;ve reached your monthly AI ATS check limit. Format &amp; structure checks still update live
                  {billingEnabled ? ', or upgrade your plan for more monthly AI checks.' : '.'}
                </p>
                {billingEnabled && (
                  <button
                    type="button"
                    onClick={() => navigate('/pricing')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-accent text-white text-[12px] font-semibold hover:bg-accent-hover transition-colors"
                  >
                    <span>Upgrade Plan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
            <p className="text-[11px] text-ink-muted leading-relaxed">
              Running AI analysis sends your resume text (and job description, if added) to our AI provider.
              It is not stored by us beyond your score.
            </p>
          </div>

          {result && result.categories.length > 0 && (
            <div className="space-y-3">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted px-0.5">
                AI content &amp; impact breakdown ({AI_MAX_POINTS}%)
              </p>
              {result.categories.map((c) => (
                <ScoreBar key={c.id} label={c.label} score={c.score} hint={c.summary} />
              ))}
            </div>
          )}

          {result && result.strengths.length > 0 && (
            <div className="space-y-2">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted px-0.5">
                What&apos;s working
              </p>
              <ul className="space-y-1.5">
                {result.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-[13px] text-ink">
                    <Check className="w-4 h-4 text-success mt-0.5 flex-shrink-0" /> <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {validation.categoryScores && (
            <div className="space-y-3">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted px-0.5">
                Format &amp; structure checks ({RULE_MAX_POINTS}%)
              </p>
              {validation.categoryScores.map((c) => (
                <ScoreBar key={c.id} label={`${c.label} (${c.passed}/${c.total})`} score={c.score} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------- Suggestions ---------------- */}
      {tab === 'suggestions' && (
        <div className="space-y-3">
          {!result ? (
            <div className="rounded-card border border-border-ui bg-surface px-5 py-5 space-y-3">
              <p className="text-[14px] font-semibold text-ink">No AI suggestions yet</p>
              <p className="text-[13px] text-ink-muted">
                Run the AI analysis to get prioritised suggestions and ready-to-apply rewrites.
              </p>
              {renderRunButton()}
              {quotaText && <p className="text-[12px] text-ink-muted">{quotaText}</p>}
            </div>
          ) : (
            <>
              {ai.isStale && (
                <p className="text-[12px] text-warning bg-warning-soft rounded-control px-3 py-2">
                  You edited your resume after this analysis. Suggestions may no longer match; re-run for fresh ones.
                </p>
              )}
              {visibleSuggestions.length === 0 && (
                <p className="text-[13px] text-ink-muted">No open suggestions. Nice work.</p>
              )}
              {visibleSuggestions.map((s) => (
                <SuggestionCard
                  key={s.id}
                  suggestion={s}
                  applied={ai.appliedIds.has(s.id)}
                  canApply={ai.canApply(s)}
                  onApply={(text) => ai.apply(s, text)}
                  onDismiss={() => ai.dismiss(s)}
                />
              ))}
              {result.meta.truncated && (
                <p className="text-[12px] text-ink-muted">
                  Your resume was long, so the AI reviewed only the first part of it.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* ---------------- Keywords ---------------- */}
      {tab === 'keywords' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="ats-jd" className="text-[14px] font-semibold text-ink">
              Job description <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <textarea
              id="ats-jd"
              value={ai.jobDescription}
              onChange={(e) => ai.setJobDescription(e.target.value.slice(0, MAX_JD_CHARS))}
              rows={7}
              placeholder="Paste the job posting here to see which keywords your resume is missing."
              className="w-full rounded-control border border-border-ui px-3 py-2.5 text-[16px] sm:text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-accent resize-y"
            />
            <div className="flex items-center justify-between text-[11px] text-ink-muted">
              <span>
                {ai.jobDescription.length}/{MAX_JD_CHARS}
              </span>
              {quotaText && <span>{quotaText}</span>}
            </div>
            {renderRunButton(result ? 'Re-run with this job description' : 'Analyze with job description')}
            {jdChanged && (
              <p className="text-[12px] text-warning">
                The job description changed since the last run. Re-run to update the match.
              </p>
            )}
          </div>

          {result?.keywords ? (
            <div className="space-y-4">
              <div className="rounded-card border border-border-ui bg-surface px-5 py-4 flex items-center gap-4">
                <ScoreRing score={result.keywords.matchScore} size={80} />
                <div>
                  <p className="text-[15px] font-bold text-ink">Keyword match</p>
                  <p className="text-[12px] text-ink-muted mt-0.5">
                    {result.keywords.matched.length} of{' '}
                    {result.keywords.matched.length + result.keywords.missing.length} job keywords found
                  </p>
                </div>
              </div>

              {result.keywords.missing.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                    Missing keywords
                  </p>
                  <ul className="space-y-2">
                    {result.keywords.missing.map((k) => (
                      <li key={k.keyword} className="rounded-[12px] border border-border-ui bg-surface px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-ink">{k.keyword}</span>
                          <span
                            className={`text-[10px] font-semibold uppercase rounded-full px-1.5 py-0.5 ${PRIORITY_STYLE[k.importance]}`}
                          >
                            {k.importance}
                          </span>
                        </div>
                        {k.hint && <p className="text-[12px] text-ink-muted mt-0.5">{k.hint}</p>}
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-ink-muted">
                    Only add keywords for skills you genuinely have.
                  </p>
                </div>
              )}

              {result.keywords.matched.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                    Found in your resume
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.keywords.matched.map((k) => (
                      <span key={k} className="rounded-full bg-success-soft text-success text-[12px] font-medium px-2.5 py-1">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            result && (
              <p className="text-[13px] text-ink-muted">
                {result.meta.jobDescriptionUsed
                  ? 'The AI could not extract keywords from that job description. Try pasting more of the posting.'
                  : 'Add a job description and re-run to see your keyword match.'}
              </p>
            )
          )}
        </div>
      )}

      {/* ---------------- Checks ---------------- */}
      {tab === 'checks' && (
        <div className="space-y-5">
          {CATEGORY_ORDER.map((cat) => {
            const inCat = [
              ...failedChecks.filter((c) => c.category === cat),
              ...passedChecks.filter((c) => c.category === cat),
            ];
            if (inCat.length === 0) return null;
            return (
              <div key={cat} className="space-y-2.5">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted px-0.5">
                  {CATEGORY_LABEL[cat]}
                </p>
                {inCat.map(renderCheck)}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[13px] text-ink-muted leading-relaxed pt-2">
        These checks cover formatting, content quality and basic details. Employers may use different
        screening criteria, so treat the score as guidance rather than a guarantee.
      </p>
    </div>
  );
};
