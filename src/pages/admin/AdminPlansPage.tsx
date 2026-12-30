import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle2, CreditCard, Plus, Sliders, XCircle } from 'lucide-react';
import { adminService, AdminSubscriptionPlan } from '../../services/admin.service';
import { TEMPLATE_QUERY_KEYS } from '../../hooks/useTemplates';
import {
  GatewaySyncRequest,
  PlanEditorModal,
} from '../../components/Admin/PlanEditorModal';
import {
  formatLimitValue,
  formatMoney,
  getPlanBadgeText,
  isPlanHighlighted,
  normalizePlanLimits,
} from '../../utils/planFormatting';
import { AppApiError, normalizeError } from '../../utils/apiError';
import { presentError } from '../../utils/errorMessages';
import { InlineAlert } from '../../components/UI/InlineAlert';

export const AdminPlansPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [editingPlan, setEditingPlan] = useState<AdminSubscriptionPlan | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [syncingField, setSyncingField] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [modalError, setModalError] = useState<AppApiError | null>(null);
  const [gatewaySyncMessage, setGatewaySyncMessage] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const plansQuery = useQuery({
    queryKey: ['admin', 'plans'],
    queryFn: () => adminService.listPlans(),
  });

  const syncGatewayMutation = useMutation({
    mutationFn: async (params: GatewaySyncRequest) => {
      const fieldKey =
        params.provider === 'stripe'
          ? params.billingCycle === 'yearly'
            ? 'stripeYearly'
            : 'stripeMonthly'
          : params.billingCycle === 'yearly'
            ? 'razorpayYearly'
            : 'razorpayMonthly';

      setSyncingField(fieldKey);

      if (params.action === 'create') {
        const entry = params.draftPlan.regionalPricing?.[params.currency];
        const priceAmount = entry?.[params.billingCycle] ?? 0;
        if (priceAmount <= 0) {
          throw new Error(
            `Please enter a positive ${params.currency} ${params.billingCycle} price under the Pricing tab first.`
          );
        }
        // Persist unsaved pricing edits for both USD and INR before creating a gateway Price/Plan
        await adminService.updatePlan(params.planId, {
          priceMonthly: params.draftPlan.priceMonthly,
          priceYearly: params.draftPlan.priceYearly,
          currency: params.draftPlan.currency,
          regionalPricing: params.draftPlan.regionalPricing,
        });
      }

      return adminService.syncPlanWithGateway(params.planId, {
        provider: params.provider,
        billingCycle: params.billingCycle,
        currency: params.currency,
        action: params.action,
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'plans'] });
      queryClient.invalidateQueries({ queryKey: TEMPLATE_QUERY_KEYS.publicConfig });
      if (res.priceId && editingPlan) {
        setEditingPlan((prev) =>
          prev
            ? {
                ...prev,
                providerIds: { ...prev.providerIds, [res.field]: res.priceId },
              }
            : prev
        );
      }
      setGatewaySyncMessage({
        type: res.valid ? 'success' : 'error',
        message: res.message,
      });
    },
    onError: (err: any) => {
      setGatewaySyncMessage({
        type: 'error',
        message: err?.message || 'Gateway plan sync failed.',
      });
    },
    onSettled: () => {
      setSyncingField(null);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (plan: AdminSubscriptionPlan) => {
      const editablePayload = {
        name: plan.name,
        description: plan.description,
        priceMonthly: plan.priceMonthly,
        priceYearly: plan.priceYearly,
        currency: plan.currency,
        regionalPricing: plan.regionalPricing || {},
        features: plan.features || [],
        limits: plan.limits || {},
        providerIds: plan.providerIds || {},
        isActive: plan.isActive,
        sortOrder: plan.sortOrder,
      };
      if (isCreating) {
        return adminService.createPlan({
          slug: plan.slug,
          ...editablePayload,
        });
      }
      return adminService.updatePlan(plan.id, editablePayload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'plans'] });
      queryClient.invalidateQueries({ queryKey: TEMPLATE_QUERY_KEYS.publicConfig });
      setEditingPlan(null);
      setIsCreating(false);
      setModalError(null);
      setFeedback({ type: 'success', message: 'Subscription plan saved.' });
    },
    onError: (err: unknown) => {
      setModalError(normalizeError(err, 'Failed to save plan.'));
    },
  });

  const openNewPlan = () => {
    setIsCreating(true);
    setGatewaySyncMessage(null);
    setModalError(null);
    setEditingPlan({
      id: '',
      slug: '',
      name: '',
      description: '',
      priceMonthly: 9,
      priceYearly: 79,
      currency: 'USD',
      regionalPricing: {
        USD: { monthly: 9, yearly: 79 },
        INR: { monthly: 499, yearly: 4499 },
      },
      features: [
        'Unlimited resumes & version history',
        'All Free & Pro ATS-optimized templates',
        '50 AI resume imports / month',
        '50 AI ATS deep checks & JD match / month',
      ],
      limits: {
        maxResumes: -1,
        maxExportsPerMonth: -1,
        aiImports: 50,
        aiAtsChecks: 50,
        premiumTemplates: true,
        isHighlighted: false,
        badgeText: 'Most Popular',
      },
      providerIds: {
        stripeMonthly: '',
        stripeYearly: '',
        razorpayMonthly: '',
        razorpayYearly: '',
      },
      isActive: false,
      sortOrder: 10,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Plans &amp; Pricing</h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure subscription tiers, USD/INR regional pricing, monthly AI quotas, and Stripe /
            Razorpay Price IDs.
          </p>
        </div>

        <button
          onClick={openNewPlan}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Plan
        </button>
      </div>

      {feedback && (
        <InlineAlert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {plansQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load subscription plans"
          message={presentError(plansQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void plansQuery.refetch(),
          }}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {(plansQuery.data || []).map((plan) => {
          const allPlans = plansQuery.data || [];
          const limits = normalizePlanLimits(plan);
          const highlighted = isPlanHighlighted(plan, allPlans);
          const badgeText = getPlanBadgeText(plan);
          const usd = plan.regionalPricing?.USD ?? {
            monthly: plan.priceMonthly,
            yearly: plan.priceYearly,
          };
          const inr = plan.regionalPricing?.INR;
          const isFree = plan.slug === 'free';

          const gatewayChecks = [
            { label: 'Stripe M', linked: Boolean(plan.providerIds?.stripeMonthly) },
            { label: 'Stripe Y', linked: Boolean(plan.providerIds?.stripeYearly) },
            { label: 'Razorpay M', linked: Boolean(plan.providerIds?.razorpayMonthly) },
            { label: 'Razorpay Y', linked: Boolean(plan.providerIds?.razorpayYearly) },
          ];

          return (
            <div
              key={plan.id}
              className={`bg-white rounded-xl p-5 shadow-sm flex flex-col ${
                highlighted ? 'border-2 border-accent' : 'border border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                    {highlighted && (
                      <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-accent text-white">
                        {badgeText}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-slate-400">{plan.slug}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 text-xs font-semibold rounded-full flex-shrink-0 ${
                    plan.isActive
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {plan.isActive ? 'Active' : 'Draft'}
                </span>
              </div>

              {/* Dual Currency Price Strip */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Global (USD)
                  </p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">
                    {formatMoney(usd.monthly, 'USD')}
                    <span className="text-xs font-normal text-slate-500">/mo</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatMoney(usd.yearly, 'USD')}/yr
                  </p>
                </div>
                <div className="border-l border-slate-200 pl-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    India (INR)
                  </p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">
                    {inr ? formatMoney(inr.monthly, 'INR') : '—'}
                    {inr && <span className="text-xs font-normal text-slate-500">/mo</span>}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {inr ? `${formatMoney(inr.yearly, 'INR')}/yr` : 'Not set'}
                  </p>
                </div>
              </div>

              {plan.description && (
                <p className="text-xs text-slate-600 mt-3 leading-relaxed">{plan.description}</p>
              )}

              {/* Feature Bullets */}
              <ul className="mt-4 space-y-1.5 text-xs text-slate-600 flex-1">
                {(plan.features || []).map((f, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {/* Quotas Summary */}
              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-slate-500">
                <div className="flex items-center justify-between">
                  <span>Resumes</span>
                  <span className="font-semibold text-slate-800">
                    {formatLimitValue(limits.maxResumes)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Exports/mo</span>
                  <span className="font-semibold text-slate-800">
                    {formatLimitValue(limits.maxExportsPerMonth)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>AI Imports</span>
                  <span className="font-semibold text-slate-800">
                    {formatLimitValue(limits.aiImports, '/mo')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>AI ATS</span>
                  <span className="font-semibold text-slate-800">
                    {formatLimitValue(limits.aiAtsChecks, '/mo')}
                  </span>
                </div>
              </div>

              {/* Gateway Link Badges */}
              {!isFree && (
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                    <CreditCard className="w-3 h-3" /> Gateway IDs
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {gatewayChecks.map((gc) => (
                      <span
                        key={gc.label}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          gc.linked
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {gc.linked ? (
                          <CheckCircle2 className="w-2.5 h-2.5" />
                        ) : (
                          <XCircle className="w-2.5 h-2.5" />
                        )}
                        {gc.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  setIsCreating(false);
                  setGatewaySyncMessage(null);
                  setModalError(null);
                  setEditingPlan(plan);
                }}
                className="mt-4 w-full py-2.5 rounded-lg border border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-800 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Sliders className="w-3.5 h-3.5" />
                Configure Plan
              </button>
            </div>
          );
        })}
      </div>

      {/* Redesigned Tabbed Edit / Create Modal with Live Preview */}
      {editingPlan && (
        <PlanEditorModal
          plan={editingPlan}
          isCreating={isCreating}
          isSaving={saveMutation.isPending}
          syncingField={syncingField}
          gatewaySyncMessage={gatewaySyncMessage}
          submitError={modalError}
          onDismissSubmitError={() => setModalError(null)}
          onClose={() => {
            setEditingPlan(null);
            setIsCreating(false);
            setModalError(null);
          }}
          onSave={(updated) => {
            setModalError(null);
            saveMutation.mutate(updated);
          }}
          onSyncGateway={(req) => syncGatewayMutation.mutate(req)}
        />
      )}
    </div>
  );
};

export default AdminPlansPage;
