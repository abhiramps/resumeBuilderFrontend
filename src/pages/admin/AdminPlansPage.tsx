import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Plus, Save, X } from 'lucide-react';
import { adminService, AdminSubscriptionPlan } from '../../services/admin.service';
import { TEMPLATE_QUERY_KEYS } from '../../hooks/useTemplates';

export const AdminPlansPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [editingPlan, setEditingPlan] = useState<AdminSubscriptionPlan | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const plansQuery = useQuery({
    queryKey: ['admin', 'plans'],
    queryFn: () => adminService.listPlans(),
  });

  const saveMutation = useMutation({
    mutationFn: async (plan: AdminSubscriptionPlan) => {
      if (isCreating) {
        const { id: _ignored, ...payload } = plan;
        return adminService.createPlan(payload);
      }
      const { id, slug: _slug, ...payload } = plan;
      return adminService.updatePlan(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'plans'] });
      queryClient.invalidateQueries({ queryKey: TEMPLATE_QUERY_KEYS.publicConfig });
      setEditingPlan(null);
      setIsCreating(false);
      setFeedback({ type: 'success', message: 'Subscription plan saved.' });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message || 'Failed to save plan.' });
    },
  });

  const openNewPlan = () => {
    setIsCreating(true);
    setEditingPlan({
      id: '',
      slug: '',
      name: '',
      description: '',
      priceMonthly: 0,
      priceYearly: 0,
      currency: 'USD',
      features: [],
      limits: { maxResumes: 10, maxExportsPerMonth: 50, aiImports: 3, premiumTemplates: true },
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
          <h1 className="text-2xl font-bold text-slate-900">Plans & Billing Prep</h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure subscription tiers, usage limits, and Stripe / Razorpay Price IDs ahead of
            payment gateway launch.
          </p>
        </div>

        <button
          onClick={openNewPlan}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm"
        >
          <Plus className="w-4 h-4" />
          New Plan
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {(plansQuery.data || []).map((plan) => (
          <div
            key={plan.id}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                <p className="text-xs font-mono text-slate-400">{plan.slug}</p>
              </div>
              <span
                className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                  plan.isActive
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {plan.isActive ? 'Active' : 'Draft'}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-900">
                {plan.currency} {plan.priceMonthly}
              </span>
              <span className="text-xs text-slate-500">/ month</span>
              <span className="text-xs text-slate-400 ml-auto">
                {plan.currency} {plan.priceYearly}/yr
              </span>
            </div>

            {plan.description && (
              <p className="text-xs text-slate-600 mt-2">{plan.description}</p>
            )}

            <ul className="mt-4 space-y-1 text-xs text-slate-600 flex-1">
              {(plan.features || []).map((f, i) => (
                <li key={i}>• {f}</li>
              ))}
            </ul>

            <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
              <div className="flex items-center justify-between">
                <span>Max Resumes:</span>
                <span className="font-semibold text-slate-700">
                  {plan.limits?.maxResumes === -1 ? 'Unlimited' : (plan.limits?.maxResumes ?? 'Default')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>AI Resume Imports:</span>
                <span className="font-semibold text-slate-700">
                  {plan.limits?.aiImports === -1
                    ? 'Unlimited'
                    : (plan.limits?.aiImports ?? (plan.slug === 'free' ? 3 : plan.slug === 'pro' ? 50 : 'Default'))}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-0.5">
              <div className="flex items-center gap-1 font-semibold text-slate-700">
                <CreditCard className="w-3 h-3" /> Gateway IDs
              </div>
              <p>Stripe: {plan.providerIds?.stripeMonthly || 'Not linked'}</p>
              <p>Razorpay: {plan.providerIds?.razorpayMonthly || 'Not linked'}</p>
            </div>

            <button
              onClick={() => {
                setIsCreating(false);
                setEditingPlan(plan);
              }}
              className="mt-4 w-full py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Configure Plan
            </button>
          </div>
        ))}
      </div>

      {/* Edit / Create Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate(editingPlan);
            }}
            className="bg-white rounded-xl shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                {isCreating ? 'Create Subscription Plan' : `Edit Plan: ${editingPlan.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
                  <input
                    required
                    type="text"
                    value={editingPlan.name}
                    onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Slug *</label>
                  <input
                    required
                    disabled={!isCreating}
                    type="text"
                    value={editingPlan.slug}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={editingPlan.description || ''}
                  onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Monthly Price
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editingPlan.priceMonthly}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, priceMonthly: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Yearly Price
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editingPlan.priceYearly}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, priceYearly: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Currency
                  </label>
                  <select
                    value={editingPlan.currency}
                    onChange={(e) => setEditingPlan({ ...editingPlan, currency: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  >
                    <option value="USD">USD</option>
                    <option value="INR">INR</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-bold uppercase text-slate-400">
                  Features & Usage Limits
                </h4>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Feature Bullets (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={(editingPlan.features || []).join('\n')}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        features: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Unlimited resumes&#10;All Pro templates&#10;Priority PDF export"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Max Resumes (-1 = unlimited)
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={editingPlan.limits?.maxResumes ?? 5}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          limits: {
                            ...editingPlan.limits,
                            maxResumes: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Max Exports / Month (-1 = unlimited)
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={editingPlan.limits?.maxExportsPerMonth ?? 10}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          limits: {
                            ...editingPlan.limits,
                            maxExportsPerMonth: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      AI Resume Imports (-1 = unlimited)
                    </label>
                    <input
                      type="number"
                      min={-1}
                      value={
                        editingPlan.limits?.aiImports ??
                        (editingPlan.slug === 'free'
                          ? 3
                          : editingPlan.slug === 'pro'
                            ? 50
                            : -1)
                      }
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          limits: {
                            ...editingPlan.limits,
                            aiImports: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(editingPlan.limits?.premiumTemplates)}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        limits: {
                          ...editingPlan.limits,
                          premiumTemplates: e.target.checked,
                        },
                      })
                    }
                  />
                  Unlock Pro / Premium Templates
                </label>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-2">
                  Stripe & Razorpay Provider IDs
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Stripe Monthly Price ID (price_...)"
                    value={editingPlan.providerIds?.stripeMonthly || ''}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        providerIds: { ...editingPlan.providerIds, stripeMonthly: e.target.value },
                      })
                    }
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Stripe Yearly Price ID (price_...)"
                    value={editingPlan.providerIds?.stripeYearly || ''}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        providerIds: { ...editingPlan.providerIds, stripeYearly: e.target.value },
                      })
                    }
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Razorpay Monthly Plan ID (plan_...)"
                    value={editingPlan.providerIds?.razorpayMonthly || ''}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        providerIds: {
                          ...editingPlan.providerIds,
                          razorpayMonthly: e.target.value,
                        },
                      })
                    }
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Razorpay Yearly Plan ID (plan_...)"
                    value={editingPlan.providerIds?.razorpayYearly || ''}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        providerIds: { ...editingPlan.providerIds, razorpayYearly: e.target.value },
                      })
                    }
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={editingPlan.isActive}
                  onChange={(e) => setEditingPlan({ ...editingPlan, isActive: e.target.checked })}
                />
                Plan is Active (visible in public config)
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                {saveMutation.isPending ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminPlansPage;
