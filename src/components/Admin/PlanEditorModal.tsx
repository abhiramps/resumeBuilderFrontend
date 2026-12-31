import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  FileText,
  Globe,
  IndianRupee,
  Layers,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import type { AdminSubscriptionPlan } from '../../services/admin.service';
import type { BillingCycle } from '../../services/billing.service';
import type { AppApiError } from '../../utils/apiError';
import { presentError } from '../../utils/errorMessages';
import { InlineAlert } from '../UI/InlineAlert';
import { NativeSelect } from '../UI/NativeSelect';
import { acquireBodyScrollLock } from '../../utils/modalA11y';
import {
  buildQuotaHighlights,
  calculateYearlySavingsPercent,
  formatMoney,
  generateBulletsFromLimits,
  getPlanBadgeText,
  getPlanDisplayPrice,
  isPlanHighlighted,
  NormalizedPlanLimits,
  normalizePlanLimits,
  SupportedCurrency,
} from '../../utils/planFormatting';

type EditorTab = 'basics' | 'pricing' | 'limits' | 'gateways' | 'preview';

export interface GatewaySyncRequest {
  planId: string;
  provider: 'stripe' | 'razorpay';
  billingCycle: BillingCycle;
  currency: SupportedCurrency;
  action: 'validate' | 'create';
  draftPlan: AdminSubscriptionPlan;
}

interface PlanEditorModalProps {
  plan: AdminSubscriptionPlan;
  isCreating: boolean;
  isSaving: boolean;
  syncingField: string | null;
  gatewaySyncMessage: { type: 'success' | 'error'; message: string } | null;
  submitError?: AppApiError | null;
  onDismissSubmitError?: () => void;
  onClose: () => void;
  onSave: (plan: AdminSubscriptionPlan) => void;
  onSyncGateway: (req: GatewaySyncRequest) => void;
}

const APPROX_INR_PER_USD = 85;

const QUOTA_FIELDS: Array<{
  key: 'maxResumes' | 'maxExportsPerMonth' | 'aiImports' | 'aiAtsChecks';
  label: string;
  helper: string;
  defaultFinite: number;
}> = [
  {
    key: 'maxResumes',
    label: 'Max Active Resumes',
    helper: 'Maximum resumes a user can create',
    defaultFinite: 5,
  },
  {
    key: 'maxExportsPerMonth',
    label: 'PDF Exports / Month',
    helper: 'Monthly watermark-free PDF downloads',
    defaultFinite: 10,
  },
  {
    key: 'aiImports',
    label: 'AI Resume Imports / Month',
    helper: 'Monthly AI-enhanced PDF/DOCX parses',
    defaultFinite: 50,
  },
  {
    key: 'aiAtsChecks',
    label: 'AI ATS Checks / Month',
    helper: 'Monthly deep AI ATS & JD match analyses',
    defaultFinite: 50,
  },
];

const PREVIEW_QUOTA_ICONS = {
  resumes: FileText,
  aiImports: Wand2,
  aiAtsChecks: Zap,
  templates: Layers,
} as const;

function buildInitialDraft(plan: AdminSubscriptionPlan): AdminSubscriptionPlan {
  const limits = normalizePlanLimits(plan);
  const usdMonthly = plan.regionalPricing?.USD?.monthly ?? plan.priceMonthly ?? 0;
  const usdYearly = plan.regionalPricing?.USD?.yearly ?? plan.priceYearly ?? 0;
  const inrMonthly = plan.regionalPricing?.INR?.monthly ?? 0;
  const inrYearly = plan.regionalPricing?.INR?.yearly ?? 0;

  return {
    ...plan,
    currency: (plan.currency || 'USD').toUpperCase(),
    regionalPricing: {
      ...(plan.regionalPricing || {}),
      USD: { monthly: usdMonthly, yearly: usdYearly },
      INR: { monthly: inrMonthly, yearly: inrYearly },
    },
    features: Array.isArray(plan.features) ? [...plan.features] : [],
    limits: {
      ...(plan.limits || {}),
      ...limits,
    },
    providerIds: {
      stripeMonthly: plan.providerIds?.stripeMonthly || '',
      stripeYearly: plan.providerIds?.stripeYearly || '',
      razorpayMonthly: plan.providerIds?.razorpayMonthly || '',
      razorpayYearly: plan.providerIds?.razorpayYearly || '',
    },
  };
}

export const PlanEditorModal: React.FC<PlanEditorModalProps> = ({
  plan,
  isCreating,
  isSaving,
  syncingField,
  gatewaySyncMessage,
  submitError,
  onDismissSubmitError,
  onClose,
  onSave,
  onSyncGateway,
}) => {
  const [draft, setDraft] = useState<AdminSubscriptionPlan>(() => buildInitialDraft(plan));
  const [activeTab, setActiveTab] = useState<EditorTab>('basics');
  const [slugTouched, setSlugTouched] = useState(!isCreating);
  const [newBullet, setNewBullet] = useState('');
  const [previewCycle, setPreviewCycle] = useState<BillingCycle>('monthly');
  const [previewCurrency, setPreviewCurrency] = useState<SupportedCurrency>('USD');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Keep providerIds synced if parent updated them after a gateway auto-create
  useEffect(() => {
    setDraft((prev) => ({
      ...prev,
      providerIds: {
        ...prev.providerIds,
        ...(plan.providerIds || {}),
      },
    }));
  }, [
    plan.providerIds?.stripeMonthly,
    plan.providerIds?.stripeYearly,
    plan.providerIds?.razorpayMonthly,
    plan.providerIds?.razorpayYearly,
  ]);

  // Close on Escape + lock body scroll cleanly
  useEffect(() => {
    const release = acquireBodyScrollLock();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      release();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isSaving, onClose]);

  const usdPricing = draft.regionalPricing?.USD ?? { monthly: draft.priceMonthly, yearly: draft.priceYearly };
  const inrPricing = draft.regionalPricing?.INR ?? { monthly: 0, yearly: 0 };

  const usdSavings = calculateYearlySavingsPercent(usdPricing.monthly, usdPricing.yearly);
  const inrSavings = calculateYearlySavingsPercent(inrPricing.monthly, inrPricing.yearly);

  const normalizedLimits = useMemo(() => normalizePlanLimits(draft), [draft]);

  const pppSummary = useMemo(() => {
    if (usdPricing.monthly <= 0 || inrPricing.monthly <= 0) return null;
    const inrInUsd = inrPricing.monthly / APPROX_INR_PER_USD;
    const ratioPct = Math.round((inrInUsd / usdPricing.monthly) * 100);
    const discountPct = Math.max(0, 100 - ratioPct);
    return {
      inrInUsd: inrInUsd.toFixed(2),
      ratioPct,
      discountPct,
    };
  }, [usdPricing.monthly, inrPricing.monthly]);

  const priceChangedWithLinkedIds = useMemo(() => {
    if (isCreating || draft.slug === 'free') return false;
    const origUsd = plan.regionalPricing?.USD ?? { monthly: plan.priceMonthly, yearly: plan.priceYearly };
    const origInr = plan.regionalPricing?.INR ?? { monthly: 0, yearly: 0 };

    const stripeChanged =
      Boolean(draft.providerIds?.stripeMonthly || draft.providerIds?.stripeYearly) &&
      (origUsd.monthly !== usdPricing.monthly || origUsd.yearly !== usdPricing.yearly);
    const razorpayChanged =
      Boolean(draft.providerIds?.razorpayMonthly || draft.providerIds?.razorpayYearly) &&
      (origInr.monthly !== inrPricing.monthly || origInr.yearly !== inrPricing.yearly);

    return stripeChanged || razorpayChanged;
  }, [isCreating, draft.slug, draft.providerIds, plan, usdPricing, inrPricing]);

  const linkedGatewayCount = useMemo(() => {
    const ids = draft.providerIds || {};
    return [ids.stripeMonthly, ids.stripeYearly, ids.razorpayMonthly, ids.razorpayYearly].filter(
      (v) => Boolean(v && v.trim())
    ).length;
  }, [draft.providerIds]);

  const updateRegionalPrice = (
    currency: SupportedCurrency,
    cycle: BillingCycle,
    value: number
  ) => {
    const safeVal = Number.isFinite(value) && value >= 0 ? value : 0;
    setDraft((prev) => {
      const currentEntry = prev.regionalPricing?.[currency] ?? { monthly: 0, yearly: 0 };
      const nextEntry = { ...currentEntry, [cycle]: safeVal };
      const nextRegional = {
        ...(prev.regionalPricing || {}),
        [currency]: nextEntry,
      };
      const baseCurrency = (prev.currency || 'USD').toUpperCase();
      return {
        ...prev,
        regionalPricing: nextRegional,
        ...(baseCurrency === currency
          ? {
              priceMonthly: nextEntry.monthly,
              priceYearly: nextEntry.yearly,
            }
          : {}),
      };
    });
  };

  const updateLimit = <K extends keyof NormalizedPlanLimits>(
    key: K,
    value: NormalizedPlanLimits[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      limits: {
        ...(prev.limits || {}),
        ...normalizePlanLimits(prev),
        [key]: value,
      },
    }));
  };

  const addBullet = () => {
    const trimmed = newBullet.trim();
    if (!trimmed) return;
    setDraft((prev) => ({
      ...prev,
      features: [...(prev.features || []), trimmed],
    }));
    setNewBullet('');
  };

  const updateBullet = (index: number, value: string) => {
    setDraft((prev) => {
      const next = [...(prev.features || [])];
      next[index] = value;
      return { ...prev, features: next };
    });
  };

  const removeBullet = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      features: (prev.features || []).filter((_, i) => i !== index),
    }));
  };

  const moveBullet = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      const list = [...(prev.features || [])];
      const target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...prev, features: list };
    });
  };

  const handleGenerateBullets = () => {
    const generated = generateBulletsFromLimits(normalizedLimits, draft.slug);
    setDraft((prev) => ({ ...prev, features: generated }));
  };

  const handleCopyId = (key: string, value: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1500);
  };

  const isFreePlan = draft.slug === 'free';
  const isFeaturedDraft = isPlanHighlighted(draft);
  const draftBadgeText = getPlanBadgeText(draft);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedFeatures = (draft.features || []).map((s) => s.trim()).filter(Boolean);
    const nextLimits: Record<string, unknown> = {
      ...(draft.limits || {}),
      ...normalizedLimits,
      isHighlighted: isFeaturedDraft,
      badgeText: draftBadgeText,
    };
    onSave({
      ...draft,
      features: cleanedFeatures,
      limits: nextLimits,
    });
  };

  // Live preview values
  const previewPrice = getPlanDisplayPrice(draft, previewCycle, previewCurrency);
  const previewQuotas = buildQuotaHighlights(draft);
  const previewHeadline =
    !isFreePlan && previewCycle === 'yearly' && previewPrice.monthlyEquivalent
      ? formatMoney(previewPrice.monthlyEquivalent, previewPrice.currency)
      : formatMoney(previewPrice.amount, previewPrice.currency);

  const tabs: Array<{
    id: EditorTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    mobileOnly?: boolean;
  }> = [
    { id: 'basics', label: 'Basics', icon: FileText },
    { id: 'pricing', label: 'Pricing', icon: IndianRupee },
    {
      id: 'limits',
      label: 'Limits & Features',
      icon: Sliders,
      badge: String((draft.features || []).filter((f) => f.trim()).length),
    },
    {
      id: 'gateways',
      label: 'Gateways',
      icon: CreditCard,
      badge: isFreePlan ? undefined : `${linkedGatewayCount}/4`,
    },
    { id: 'preview', label: 'Preview', icon: Eye, mobileOnly: true },
  ];

  const livePreviewContent = (
    <>
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Live /pricing Preview
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPreviewCurrency(previewCurrency === 'USD' ? 'INR' : 'USD')}
            className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            {previewCurrency === 'INR' ? '₹ INR' : '$ USD'}
          </button>
          <button
            type="button"
            onClick={() =>
              setPreviewCycle(previewCycle === 'monthly' ? 'yearly' : 'monthly')
            }
            className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 capitalize"
          >
            {previewCycle}
          </button>
        </div>
      </div>

      {/* Simulated Plan Card */}
      <div
        className={`relative bg-surface rounded-card p-5 flex flex-col ${
          isFeaturedDraft
            ? 'border-2 border-accent shadow-[0_10px_28px_rgba(87,66,206,0.12)]'
            : 'border border-border-ui'
        }`}
      >
        {isFeaturedDraft && (
          <span className="self-start mb-2 px-2.5 py-0.5 rounded-full bg-accent text-white text-[10px] font-semibold">
            {draftBadgeText}
          </span>
        )}

        <h4 className="text-lg font-bold text-ink">{draft.name || 'Untitled Plan'}</h4>
        <p className="text-xs text-ink-muted mt-0.5 line-clamp-2">
          {draft.description || 'Add a concise plan description...'}
        </p>

        <div className="mt-4 pb-4 border-b border-border-ui">
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold text-ink">{previewHeadline}</span>
            <span className="text-xs text-ink-muted">
              {isFreePlan ? 'forever' : '/ month'}
            </span>
          </div>
          {!isFreePlan && previewCycle === 'yearly' && (
            <p className="text-[11px] text-emerald-700 font-medium mt-1">
              Billed {formatMoney(previewPrice.amount, previewPrice.currency)}/yr
              {previewPrice.savingsPercent > 0
                ? ` · Save ${previewPrice.savingsPercent}%`
                : ''}
            </p>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 p-2.5 rounded-control bg-canvas border border-border-ui/80">
          {previewQuotas.map((q) => {
            const Icon = PREVIEW_QUOTA_ICONS[q.key];
            return (
              <div key={q.key} className="flex items-start gap-1.5">
                <Icon className="w-3 h-3 mt-0.5 text-accent flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-ink-muted leading-tight">{q.label}</p>
                  <p className="text-[11px] font-bold text-ink truncate">{q.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        <ul className="mt-4 space-y-1.5 text-xs text-ink">
          {(draft.features || []).filter((f) => f.trim()).length === 0 ? (
            <li className="text-ink-muted italic">No feature bullets yet.</li>
          ) : (
            (draft.features || [])
              .filter((f) => f.trim())
              .map((feat, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))
          )}
        </ul>

        <div className="mt-5">
          <div
            className={`w-full py-2 rounded-control text-center text-xs font-semibold ${
              isFeaturedDraft
                ? 'bg-accent text-white'
                : 'bg-canvas border border-border-ui text-ink'
            }`}
          >
            {isFreePlan ? 'Get Started Free' : `Upgrade to ${draft.name || 'Plan'}`}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-900/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-editor-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* Sticky Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white flex-shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 id="plan-editor-title" className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {isCreating ? 'Create Subscription Plan' : `Configure Plan: ${draft.name || plan.name}`}
              </h3>
              {draft.slug && (
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-mono">
                  {draft.slug}
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  draft.isActive
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {draft.isActive ? 'Active' : 'Draft'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes to pricing, quotas, and bullets preview live before saving.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
            className="p-2 flex-shrink-0 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-3 border-b border-slate-200 bg-slate-50/70 flex items-center gap-1 overflow-x-auto no-scrollbar flex-shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`${
                  tab.mobileOnly ? 'inline-flex lg:hidden' : 'inline-flex'
                } items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap -mb-px ${
                  active
                    ? 'border-accent text-accent bg-white rounded-t-lg'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      active ? 'bg-accent-soft text-accent' : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Two-Column Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Column: Active Tab Form */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm">
            {submitError && (() => {
              const presented = presentError(submitError, {
                fallbackMessage: 'Failed to save plan. Please check your entries and try again.',
              });
              return (
                <InlineAlert
                  variant="error"
                  title={presented.title}
                  message={presented.message}
                  fieldErrors={presented.fieldErrors}
                  onDismiss={onDismissSubmitError}
                />
              );
            })()}
            {/* ==================== TAB 1: BASICS ==================== */}
            {activeTab === 'basics' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Plan Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. Pro"
                      value={draft.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          name: val,
                          ...(isCreating && !slugTouched
                            ? {
                                slug: val
                                  .toLowerCase()
                                  .trim()
                                  .replace(/[^a-z0-9]+/g, '-')
                                  .replace(/^-+|-+$/g, ''),
                              }
                            : {}),
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Slug <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        required
                        disabled={!isCreating}
                        type="text"
                        placeholder="e.g. pro"
                        value={draft.slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          setDraft((prev) => ({
                            ...prev,
                            slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                          }));
                        }}
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg font-mono text-[16px] sm:text-xs disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                      />
                      {!isCreating && (
                        <Lock
                          className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {isCreating
                        ? 'Used in entitlements and API lookups (cannot be changed later).'
                        : 'Plan slug is locked after creation to preserve existing subscriptions.'}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tagline / Short Description
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Unlimited resumes, all Pro templates, and 50 monthly AI checks."
                    value={draft.description || ''}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draft.sortOrder}
                      onChange={(e) =>
                        setDraft({ ...draft, sortOrder: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Lower numbers appear first on /pricing (e.g. Free = 1, Pro = 2).
                    </p>
                  </div>

                  <NativeSelect
                    label="Primary Base Currency"
                    value={draft.currency}
                    onChange={(e) => {
                      const nextCur = e.target.value.toUpperCase();
                      const reg = draft.regionalPricing?.[nextCur];
                      setDraft({
                        ...draft,
                        currency: nextCur,
                        ...(reg ? { priceMonthly: reg.monthly, priceYearly: reg.yearly } : {}),
                      });
                    }}
                  >
                    <option value="USD">USD ($) — Global default</option>
                    <option value="INR">INR (₹) — India default</option>
                  </NativeSelect>
                </div>

                {/* Visibility Toggle Card */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Publish plan on /pricing
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Active plans are returned in public config and shown to users on the Pricing
                      page.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.isActive}
                    onClick={() => setDraft({ ...draft, isActive: !draft.isActive })}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                      draft.isActive ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        draft.isActive ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Featured / Highlighted Badge Controls */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Highlight as Featured Plan
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Adds the accent border, badge pill, and highlighted column on /pricing.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isFeaturedDraft}
                      onClick={() => updateLimit('isHighlighted', !isFeaturedDraft)}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                        isFeaturedDraft ? 'bg-accent' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          isFeaturedDraft ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {isFeaturedDraft && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        Badge Label
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        placeholder="Most Popular"
                        value={
                          typeof draft.limits?.badgeText === 'string'
                            ? draft.limits.badgeText
                            : 'Most Popular'
                        }
                        onChange={(e) => updateLimit('badgeText', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-[16px] sm:text-xs font-medium focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {['Most Popular', 'Best Value', 'Recommended'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => updateLimit('badgeText', preset)}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                              draftBadgeText === preset
                                ? 'bg-accent-soft border-accent/30 text-accent'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 2: PRICING ==================== */}
            {activeTab === 'pricing' && (
              <div className="space-y-5">
                {priceChangedWithLinkedIds && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
                    <div>
                      <p className="font-semibold">
                        Price changed on a plan with linked Gateway IDs
                      </p>
                      <p className="mt-0.5 text-amber-800">
                        Existing Stripe Prices and Razorpay Plans keep their original billing
                        amount. Save your changes, then open the <strong>Gateways</strong> tab and
                        click <strong>Auto-Create</strong> to generate fresh IDs for the new price.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* USD / Stripe Card */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900">Global · USD</h4>
                          <p className="text-[11px] text-slate-500">Charged via Stripe</p>
                        </div>
                      </div>
                      {usdSavings > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-semibold flex-shrink-0">
                          Yearly saves {usdSavings}%
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Monthly (USD)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-semibold">
                            $
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={usdPricing.monthly}
                            onChange={(e) =>
                              updateRegionalPrice('USD', 'monthly', Number(e.target.value))
                            }
                            className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-[16px] sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Yearly (USD)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-semibold">
                            $
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={usdPricing.yearly}
                            onChange={(e) =>
                              updateRegionalPrice('USD', 'yearly', Number(e.target.value))
                            }
                            className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-[16px] sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                          />
                        </div>
                      </div>
                    </div>

                    {usdPricing.yearly > 0 && (
                      <p className="text-xs text-slate-500">
                        Effective yearly rate:{' '}
                        <strong className="text-slate-700">
                          {formatMoney(Number((usdPricing.yearly / 12).toFixed(2)), 'USD')}/mo
                        </strong>
                      </p>
                    )}
                  </div>

                  {/* INR / Razorpay Card */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                          <IndianRupee className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900">India · INR</h4>
                          <p className="text-[11px] text-slate-500">Charged via Razorpay</p>
                        </div>
                      </div>
                      {inrSavings > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-semibold flex-shrink-0">
                          Yearly saves {inrSavings}%
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Monthly (INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-semibold">
                            ₹
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={inrPricing.monthly}
                            onChange={(e) =>
                              updateRegionalPrice('INR', 'monthly', Number(e.target.value))
                            }
                            className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-[16px] sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Yearly (INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-semibold">
                            ₹
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={inrPricing.yearly}
                            onChange={(e) =>
                              updateRegionalPrice('INR', 'yearly', Number(e.target.value))
                            }
                            className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-[16px] sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                          />
                        </div>
                      </div>
                    </div>

                    {inrPricing.yearly > 0 && (
                      <p className="text-xs text-slate-500">
                        Effective yearly rate:{' '}
                        <strong className="text-slate-700">
                          {formatMoney(Math.round(inrPricing.yearly / 12), 'INR')}/mo
                        </strong>
                      </p>
                    )}
                  </div>
                </div>

                {/* PPP Comparison Helper */}
                {pppSummary && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      <strong>PPP Reference (~₹{APPROX_INR_PER_USD}/$):</strong>{' '}
                      {formatMoney(inrPricing.monthly, 'INR')}/mo ≈ ${pppSummary.inrInUsd}/mo (
                      {pppSummary.discountPct > 0
                        ? `${pppSummary.discountPct}% India PPP discount vs ${formatMoney(usdPricing.monthly, 'USD')}`
                        : `${pppSummary.ratioPct}% of USD price`}
                      ).
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        updateRegionalPrice('USD', 'monthly', 9);
                        updateRegionalPrice('USD', 'yearly', 79);
                        updateRegionalPrice('INR', 'monthly', 499);
                        updateRegionalPrice('INR', 'yearly', 4499);
                      }}
                      className="text-accent font-semibold hover:underline"
                    >
                      Apply Recommended PPP ($9/$79 · ₹499/₹4,499)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 3: LIMITS & FEATURES ==================== */}
            {activeTab === 'limits' && (
              <div className="space-y-6">
                {/* Quota Controls */}
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Enforced Usage Quotas
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      These limits are enforced by the backend and automatically displayed on
                      /pricing cards &amp; the comparison table.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {QUOTA_FIELDS.map((field) => {
                      const val = normalizedLimits[field.key];
                      const isUnlimited = val === -1;

                      return (
                        <div
                          key={field.key}
                          className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-slate-800">{field.label}</p>
                              <p className="text-[11px] text-slate-500">{field.helper}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateLimit(
                                  field.key,
                                  isUnlimited ? field.defaultFinite : -1
                                )
                              }
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors flex-shrink-0 ${
                                isUnlimited
                                  ? 'bg-accent text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {isUnlimited ? '∞ Unlimited' : 'Set Unlimited'}
                            </button>
                          </div>

                          {isUnlimited ? (
                            <div className="px-3 py-2 rounded-lg bg-accent-soft/50 border border-accent/20 text-xs font-semibold text-accent">
                              Unlimited access enabled
                            </div>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              value={val}
                              onChange={(e) =>
                                updateLimit(
                                  field.key,
                                  Math.max(0, parseInt(e.target.value, 10) || 0)
                                )
                              }
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-[16px] sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Pro Templates Toggle */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Unlock Pro / Premium Templates
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Grants access to templates whose required tier is set to Pro.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={normalizedLimits.premiumTemplates}
                      onClick={() =>
                        updateLimit('premiumTemplates', !normalizedLimits.premiumTemplates)
                      }
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                        normalizedLimits.premiumTemplates ? 'bg-accent' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          normalizedLimits.premiumTemplates ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Feature Bullets Builder */}
                <div className="space-y-3 pt-4 border-t border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Feature Bullets (Displayed on Plan Card)
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Customize marketing highlights or auto-generate them from the limits above.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateBullets}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-soft text-accent text-xs font-semibold hover:bg-accent/15 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Generate from Limits
                    </button>
                  </div>

                  {/* Bullet rows */}
                  <div className="space-y-2">
                    {(draft.features || []).map((bullet, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-accent flex-shrink-0" />
                        <input
                          type="text"
                          value={bullet}
                          onChange={(e) => updateBullet(idx, e.target.value)}
                          placeholder="Feature highlight..."
                          className="flex-1 min-w-0 px-3 py-1.5 border border-slate-200 rounded-lg text-[16px] sm:text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                        />
                        <button
                          type="button"
                          onClick={() => moveBullet(idx, -1)}
                          disabled={idx === 0}
                          title="Move up"
                          className="p-1.5 flex-shrink-0 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBullet(idx, 1)}
                          disabled={idx === (draft.features || []).length - 1}
                          title="Move down"
                          className="p-1.5 flex-shrink-0 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBullet(idx)}
                          title="Remove bullet"
                          className="p-1.5 flex-shrink-0 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Quick-add input */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newBullet}
                      onChange={(e) => setNewBullet(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addBullet();
                        }
                      }}
                      placeholder="Add a feature bullet and press Enter..."
                      className="flex-1 min-w-0 px-3 py-2 border border-dashed border-slate-300 rounded-lg text-[16px] sm:text-xs focus:outline-none focus:border-accent focus:border-solid"
                    />
                    <button
                      type="button"
                      onClick={addBullet}
                      disabled={!newBullet.trim()}
                      className="inline-flex items-center gap-1 flex-shrink-0 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 4: GATEWAYS ==================== */}
            {activeTab === 'gateways' && (
              <div className="space-y-4">
                {isFreePlan ? (
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-600">
                    The <strong>Free</strong> tier does not use payment gateways or external Price /
                    Plan IDs.
                  </div>
                ) : (
                  <>
                    {isCreating && (
                      <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs">
                        Save this new plan first to enable one-click <strong>Validate</strong> and{' '}
                        <strong>Auto-Create</strong> against Stripe and Razorpay. You can still
                        paste existing IDs below now.
                      </div>
                    )}

                    {gatewaySyncMessage && (
                      <div
                        className={`p-3 rounded-xl text-xs border ${
                          gatewaySyncMessage.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                        }`}
                      >
                        {gatewaySyncMessage.message}
                      </div>
                    )}

                    {(
                      [
                        {
                          provider: 'stripe' as const,
                          title: 'Stripe · USD',
                          subtitle: 'Global card & wallet subscriptions',
                          currency: 'USD' as const,
                          icon: Globe,
                          iconBg: 'bg-indigo-50 text-indigo-600',
                          rows: [
                            {
                              field: 'stripeMonthly' as const,
                              label: 'Monthly Price ID',
                              placeholder: 'price_...',
                              cycle: 'monthly' as const,
                              priceText: formatMoney(usdPricing.monthly, 'USD') + '/mo',
                            },
                            {
                              field: 'stripeYearly' as const,
                              label: 'Yearly Price ID',
                              placeholder: 'price_...',
                              cycle: 'yearly' as const,
                              priceText: formatMoney(usdPricing.yearly, 'USD') + '/yr',
                            },
                          ],
                        },
                        {
                          provider: 'razorpay' as const,
                          title: 'Razorpay · INR',
                          subtitle: 'India UPI, RuPay, card & NetBanking subscriptions',
                          currency: 'INR' as const,
                          icon: IndianRupee,
                          iconBg: 'bg-sky-50 text-sky-600',
                          rows: [
                            {
                              field: 'razorpayMonthly' as const,
                              label: 'Monthly Plan ID',
                              placeholder: 'plan_...',
                              cycle: 'monthly' as const,
                              priceText: formatMoney(inrPricing.monthly, 'INR') + '/mo',
                            },
                            {
                              field: 'razorpayYearly' as const,
                              label: 'Yearly Plan ID',
                              placeholder: 'plan_...',
                              cycle: 'yearly' as const,
                              priceText: formatMoney(inrPricing.yearly, 'INR') + '/yr',
                            },
                          ],
                        },
                      ] as const
                    ).map((group) => {
                      const GroupIcon = group.icon;
                      return (
                        <div
                          key={group.provider}
                          className="p-4 rounded-xl border border-slate-200 bg-white space-y-4"
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center ${group.iconBg}`}
                            >
                              <GroupIcon className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-slate-900">{group.title}</h4>
                              <p className="text-[11px] text-slate-500">{group.subtitle}</p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {group.rows.map((row) => {
                              const currentVal = draft.providerIds?.[row.field] || '';
                              const isLinked = Boolean(currentVal.trim());
                              const isSyncingThis = syncingField === row.field;

                              return (
                                <div
                                  key={row.field}
                                  className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <label className="text-xs font-semibold text-slate-700">
                                      {row.label}{' '}
                                      <span className="text-slate-400 font-normal">
                                        ({row.priceText})
                                      </span>
                                    </label>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                        isLinked
                                          ? 'bg-emerald-100 text-emerald-700'
                                          : 'bg-slate-200 text-slate-600'
                                      }`}
                                    >
                                      {isLinked ? 'Linked' : 'Not linked'}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      placeholder={row.placeholder}
                                      value={currentVal}
                                      onChange={(e) =>
                                        setDraft((prev) => ({
                                          ...prev,
                                          providerIds: {
                                            ...prev.providerIds,
                                            [row.field]: e.target.value,
                                          },
                                        }))
                                      }
                                      className="flex-1 min-w-0 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[16px] sm:text-xs font-mono focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                                    />
                                    {isLinked && (
                                      <button
                                        type="button"
                                        onClick={() => handleCopyId(row.field, currentVal)}
                                        title="Copy ID"
                                        className="p-1.5 flex-shrink-0 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800"
                                      >
                                        {copiedKey === row.field ? (
                                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                                        ) : (
                                          <Copy className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    )}
                                  </div>

                                  {!isCreating && draft.id && (
                                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                      <button
                                        type="button"
                                        disabled={Boolean(syncingField) || !isLinked}
                                        onClick={() =>
                                          onSyncGateway({
                                            planId: draft.id,
                                            provider: group.provider,
                                            billingCycle: row.cycle,
                                            currency: group.currency,
                                            action: 'validate',
                                            draftPlan: draft,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45"
                                      >
                                        {isSyncingThis ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <CheckCircle2 className="w-3 h-3" />
                                        )}
                                        Validate
                                      </button>
                                      <button
                                        type="button"
                                        disabled={Boolean(syncingField)}
                                        onClick={() =>
                                          onSyncGateway({
                                            planId: draft.id,
                                            provider: group.provider,
                                            billingCycle: row.cycle,
                                            currency: group.currency,
                                            action: 'create',
                                            draftPlan: draft,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-accent/25 bg-accent-soft text-[11px] font-semibold text-accent hover:bg-accent/15 disabled:opacity-45"
                                      >
                                        {isSyncingThis ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <Sparkles className="w-3 h-3" />
                                        )}
                                        Auto-Create ({row.priceText})
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}
            {/* ==================== TAB 5: MOBILE/TABLET PREVIEW ==================== */}
            {activeTab === 'preview' && (
              <div className="lg:hidden max-w-sm mx-auto">{livePreviewContent}</div>
            )}
          </div>

          {/* Right Column: Live Customer Pricing Card Preview */}
          <aside className="hidden lg:flex lg:w-[340px] flex-shrink-0 border-l border-slate-200 bg-canvas p-5 flex-col overflow-y-auto">
            {livePreviewContent}
          </aside>
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 flex-shrink-0">
          <p className="text-xs text-slate-500 hidden sm:block">
            Saving immediately updates <code className="font-mono">/config/public</code> and{' '}
            <code className="font-mono">/pricing</code>.
          </p>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50 transition-colors"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {isSaving ? 'Saving...' : isCreating ? 'Create Plan' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
