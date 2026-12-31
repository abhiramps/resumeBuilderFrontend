import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  IndianRupee,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Webhook,
  X,
  XCircle,
} from 'lucide-react';
import {
  adminService,
  AdminPaymentItem,
  AdminSubscriptionItem,
  GatewayConnectionTestResult,
} from '../../services/admin.service';
import { API_CONFIG } from '../../config/api.config';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { Modal } from '../../components/UI/Modal';
import { Button } from '../../components/UI/Button';
import { NativeSelect } from '../../components/UI/NativeSelect';
import { presentError } from '../../utils/errorMessages';
import { TEMPLATE_QUERY_KEYS } from '../../hooks/useTemplates';

type BillingTab = 'gateways' | 'subscriptions' | 'payments' | 'webhooks';

function formatCurrencyMap(map?: Record<string, number>): string {
  if (!map || Object.keys(map).length === 0) return '$0.00';
  return Object.entries(map)
    .map(([cur, val]) => `${cur} ${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
    .join(' · ');
}

export const AdminBillingPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<BillingTab>('gateways');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [testResults, setTestResults] = useState<
    Partial<Record<'stripe' | 'razorpay', GatewayConnectionTestResult>>
  >({});

  // Subscriptions filter state
  const [subSearch, setSubSearch] = useState('');
  const [debouncedSubSearch, setDebouncedSubSearch] = useState('');
  const [subStatus, setSubStatus] = useState('');
  const [subProvider, setSubProvider] = useState('');
  const [subPage, setSubPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<AdminSubscriptionItem | null>(null);
  const [cancelImmediate, setCancelImmediate] = useState(false);

  // Payments filter & refund modal state
  const [paySearch, setPaySearch] = useState('');
  const [debouncedPaySearch, setDebouncedPaySearch] = useState('');
  const [payStatus, setPayStatus] = useState('');
  const [payProvider, setPayProvider] = useState('');
  const [payPage, setPayPage] = useState(1);
  const [refundTarget, setRefundTarget] = useState<AdminPaymentItem | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [cancelModalError, setCancelModalError] = useState<string | null>(null);
  const [refundModalError, setRefundModalError] = useState<string | null>(null);

  // Confirmation modal for high-risk live gateway changes & webhook retries
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [trialDaysDraft, setTrialDaysDraft] = useState<string>('0');

  // Webhooks filter state
  const [whProvider, setWhProvider] = useState('');
  const [whStatus, setWhStatus] = useState('');
  const [whPage, setWhPage] = useState(1);
  const [expandedWebhookId, setExpandedWebhookId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSubSearch(subSearch.trim()), 300);
    return () => window.clearTimeout(t);
  }, [subSearch]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedPaySearch(paySearch.trim()), 300);
    return () => window.clearTimeout(t);
  }, [paySearch]);

  const overviewQuery = useQuery({
    queryKey: ['admin', 'billing', 'overview'],
    queryFn: () => adminService.getBillingOverview(),
  });

  const gatewayStatusQuery = useQuery({
    queryKey: ['admin', 'billing', 'gateways'],
    queryFn: () => adminService.getGatewayStatus(),
  });

  useEffect(() => {
    if (gatewayStatusQuery.data) {
      setTrialDaysDraft(String(gatewayStatusQuery.data.settings.trialDays ?? 0));
    }
  }, [gatewayStatusQuery.data]);

  const subscriptionsQuery = useQuery({
    queryKey: ['admin', 'billing', 'subscriptions', subPage, subStatus, subProvider, debouncedSubSearch],
    queryFn: () =>
      adminService.listSubscriptions({
        page: subPage,
        limit: 15,
        status: subStatus || undefined,
        provider: subProvider || undefined,
        search: debouncedSubSearch || undefined,
      }),
    enabled: activeTab === 'subscriptions',
  });

  const paymentsQuery = useQuery({
    queryKey: ['admin', 'billing', 'payments', payPage, payStatus, payProvider, debouncedPaySearch],
    queryFn: () =>
      adminService.listPayments({
        page: payPage,
        limit: 15,
        status: payStatus || undefined,
        provider: payProvider || undefined,
        search: debouncedPaySearch || undefined,
      }),
    enabled: activeTab === 'payments',
  });

  const webhooksQuery = useQuery({
    queryKey: ['admin', 'billing', 'webhooks', whPage, whProvider, whStatus],
    queryFn: () =>
      adminService.listWebhookEvents({
        page: whPage,
        limit: 20,
        provider: whProvider || undefined,
        status: whStatus || undefined,
      }),
    enabled: activeTab === 'webhooks',
  });

  const updateGatewayMutation = useMutation({
    mutationFn: (payload: Parameters<typeof adminService.updateGatewayControls>[0]) =>
      adminService.updateGatewayControls(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'gateways'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
      queryClient.invalidateQueries({ queryKey: TEMPLATE_QUERY_KEYS.publicConfig });
      setFeedback({ type: 'success', message: 'Payment gateway settings updated.' });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err?.message || 'Failed to update gateway controls.' });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: (provider: 'stripe' | 'razorpay') => adminService.testGatewayConnection(provider),
    onSuccess: (res) => {
      setTestResults((prev) => ({ ...prev, [res.provider]: res }));
    },
    onError: (err: any, provider) => {
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          provider,
          mode: gatewayStatusQuery.data?.settings.paymentMode || 'test',
          ok: false,
          latencyMs: 0,
          message: err?.message || 'Connection test failed.',
        },
      }));
    },
  });

  const syncSubMutation = useMutation({
    mutationFn: (id: string) => adminService.syncSubscription(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing'] });
      setFeedback({ type: 'success', message: 'Subscription reconciled with payment gateway.' });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err?.message || 'Failed to sync subscription.' });
    },
  });

  const cancelSubMutation = useMutation({
    mutationFn: ({ id, immediate }: { id: string; immediate: boolean }) =>
      adminService.cancelSubscription(id, immediate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing'] });
      setCancelTarget(null);
      setCancelModalError(null);
      setFeedback({ type: 'success', message: 'Subscription cancelled.' });
    },
    onError: (err: unknown) => {
      setCancelModalError(
        presentError(err, { fallbackMessage: 'Failed to cancel subscription.' }).message
      );
    },
  });

  const refundMutation = useMutation({
    mutationFn: ({ id, amount, reason }: { id: string; amount?: number; reason?: string }) =>
      adminService.refundPayment(id, { amount, reason }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing'] });
      setRefundTarget(null);
      setRefundModalError(null);
      setRefundAmount('');
      setRefundReason('');
      setFeedback({
        type: 'success',
        message: `Refund ${data.refund.refundId} issued successfully.`,
      });
    },
    onError: (err: unknown) => {
      setRefundModalError(
        presentError(err, { fallbackMessage: 'Failed to issue refund.' }).message
      );
    },
  });

  const retryWebhookMutation = useMutation({
    mutationFn: (id: string) => adminService.retryWebhookEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'webhooks'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'overview'] });
      setFeedback({ type: 'success', message: 'Webhook event reprocessed successfully.' });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err?.message || 'Webhook retry failed.' });
    },
  });

  const gw = gatewayStatusQuery.data;
  const ov = overviewQuery.data;
  const apiBaseUrl = API_CONFIG.BASE_URL.replace(/\/$/, '');

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setFeedback({ type: 'success', message: `Copied ${text}` });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payment Gateways &amp; Billing</h1>
          <p className="text-sm text-slate-500 mt-1">
            Turn Stripe &amp; Razorpay ON/OFF, manage Test/Live mode, inspect subscriptions, issue
            refunds, and debug webhooks.
          </p>
        </div>
        <button
          onClick={() => {
            overviewQuery.refetch();
            gatewayStatusQuery.refetch();
            if (activeTab === 'subscriptions') subscriptionsQuery.refetch();
            if (activeTab === 'payments') paymentsQuery.refetch();
            if (activeTab === 'webhooks') webhooksQuery.refetch();
          }}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Estimated MRR
          </p>
          <p className="text-xl font-bold text-slate-900 mt-1.5">
            {formatCurrencyMap(ov?.revenue.mrrByCurrency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {ov?.subscriptions.active ?? 0} active · {ov?.subscriptions.trialing ?? 0} trialing
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Net Revenue (30d)
          </p>
          <p className="text-xl font-bold text-slate-900 mt-1.5">
            {formatCurrencyMap(ov?.revenue.last30dByCurrency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            All-time: {formatCurrencyMap(ov?.revenue.totalByCurrency)}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active Gateways
          </p>
          <p className="text-xl font-bold text-slate-900 mt-1.5 capitalize">
            {gw?.activePaymentProvider === 'none'
              ? 'Disabled'
              : gw?.activePaymentProvider || '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1 uppercase">
            Mode: <span className="font-semibold">{gw?.settings.paymentMode || 'test'}</span>
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Billing Health
          </p>
          <p className="text-xl font-bold text-slate-900 mt-1.5">
            {(ov?.health.failedPayments30d ?? 0) + (ov?.health.webhookFailures24h ?? 0) === 0
              ? 'Healthy'
              : `${ov?.health.failedPayments30d ?? 0} failed / ${ov?.health.webhookFailures24h ?? 0} WH err`}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {ov?.subscriptions.pastDue ?? 0} past due · {ov?.subscriptions.cancelled ?? 0} cancelled
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg text-sm border flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)} className="p-1 opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: 'gateways', label: 'Gateways & Controls', icon: Power },
            { id: 'subscriptions', label: 'Subscriptions', icon: Activity },
            { id: 'payments', label: 'Payments & Refunds', icon: CreditCard },
            { id: 'webhooks', label: 'Webhook Events', icon: Webhook },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {(overviewQuery.isError || gatewayStatusQuery.isError) && (
        <InlineAlert
          variant="error"
          title="Could not load billing status"
          message={presentError(overviewQuery.error || gatewayStatusQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => {
              void overviewQuery.refetch();
              void gatewayStatusQuery.refetch();
            },
          }}
        />
      )}

      {activeTab === 'subscriptions' && subscriptionsQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load subscriptions"
          message={presentError(subscriptionsQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void subscriptionsQuery.refetch(),
          }}
        />
      )}

      {activeTab === 'payments' && paymentsQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load payments"
          message={presentError(paymentsQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void paymentsQuery.refetch(),
          }}
        />
      )}

      {activeTab === 'webhooks' && webhooksQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load webhook events"
          message={presentError(webhooksQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void webhooksQuery.refetch(),
          }}
        />
      )}

      {/* ==================== TAB 1: GATEWAYS & CONTROLS ==================== */}
      {activeTab === 'gateways' && gw && (
        <div className="space-y-6">
          {/* Master Kill Switch */}
          <div
            className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
              gw.settings.billingEnabled
                ? 'bg-emerald-50/50 border-emerald-200'
                : 'bg-slate-100/80 border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <Power
                  className={`w-5 h-5 ${
                    gw.settings.billingEnabled ? 'text-emerald-600' : 'text-slate-500'
                  }`}
                />
                <h2 className="text-base font-bold text-slate-900">
                  Master Billing Switch ({gw.settings.billingEnabled ? 'ON' : 'OFF'})
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Turning this OFF hides <code className="font-mono">/pricing</code> checkout and blocks new checkouts across all
                gateways. Existing webhooks, cancellations, and refunds remain active.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={gw.settings.billingEnabled}
              aria-label="Master Billing Switch"
              disabled={updateGatewayMutation.isPending}
              onClick={() => {
                const nextEnabled = !gw.settings.billingEnabled;
                setConfirmAction({
                  title: nextEnabled ? 'Enable billing globally?' : 'Turn OFF master billing?',
                  description: nextEnabled
                    ? 'Paid checkout will become visible and active on /pricing across all enabled gateways.'
                    : 'Turning billing OFF immediately hides checkout on /pricing and blocks new checkouts across all gateways.',
                  confirmLabel: nextEnabled ? 'Enable billing' : 'Turn OFF billing',
                  danger: !nextEnabled,
                  onConfirm: () => {
                    setConfirmAction(null);
                    updateGatewayMutation.mutate({ billingEnabled: nextEnabled });
                  },
                });
              }}
              className={`relative inline-flex h-7 w-14 flex-shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                gw.settings.billingEnabled ? 'bg-emerald-600' : 'bg-slate-400'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  gw.settings.billingEnabled ? 'translate-x-8' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Stripe & Razorpay Independent Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(['stripe', 'razorpay'] as const).map((provider) => {
              const info = gw.gateways[provider];
              const isStripe = provider === 'stripe';
              const testRes = testResults[provider];
              const webhookUrl = `${apiBaseUrl}${info.webhookPath}`;

              return (
                <div
                  key={provider}
                  className="min-w-0 bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4"
                >
                  <div className="min-w-0 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            isStripe
                              ? 'bg-indigo-50 text-indigo-600'
                              : 'bg-sky-50 text-sky-600'
                          }`}
                        >
                          {isStripe ? (
                            <Globe className="w-5 h-5" />
                          ) : (
                            <IndianRupee className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {isStripe ? 'Stripe' : 'Razorpay'}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {isStripe
                              ? 'Global USD / International Cards & Customer Portal'
                              : 'India INR / UPI, Cards & NetBanking Subscriptions'}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={info.enabled}
                        aria-label={`Toggle ${isStripe ? 'Stripe' : 'Razorpay'} gateway`}
                        disabled={updateGatewayMutation.isPending}
                        onClick={() => {
                          const nextState = !info.enabled;
                          const label = isStripe ? 'Stripe' : 'Razorpay';
                          setConfirmAction({
                            title: nextState ? `Enable ${label}?` : `Disable ${label}?`,
                            description: nextState
                              ? `Enable ${label} checkout for customers.`
                              : `Disabling ${label} immediately stops new checkouts through ${label}.`,
                            confirmLabel: nextState ? `Enable ${label}` : `Disable ${label}`,
                            danger: !nextState,
                            onConfirm: () => {
                              setConfirmAction(null);
                              updateGatewayMutation.mutate(
                                isStripe ? { stripeEnabled: nextState } : { razorpayEnabled: nextState }
                              );
                            },
                          });
                        }}
                        className={`relative inline-flex h-6 w-12 flex-shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                          info.enabled ? 'bg-accent' : 'bg-slate-300'
                        }`}
                        title={`Toggle ${provider} ON/OFF`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            info.enabled ? 'translate-x-7' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Readiness badges */}
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                          info.available
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {info.available ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {info.available ? 'Live at Checkout' : 'Hidden at Checkout'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-medium ${
                          info.configured
                            ? 'bg-sky-100 text-sky-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {info.configured
                          ? `Key: ${info.keyPrefix || 'Configured'}`
                          : info.modeMismatch
                            ? 'Mode Mismatch'
                            : 'API Key Missing'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-medium ${
                          info.webhookConfigured
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {info.webhookConfigured ? 'Webhook Secret Set' : 'Webhook Secret Missing'}
                      </span>
                    </div>

                    {info.issues.length > 0 && (
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                        {info.issues.map((issue, idx) => (
                          <div key={idx} className="flex items-start gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                            <span>{issue}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Copyable Webhook URL */}
                    <div className="min-w-0 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase">
                        Webhook Endpoint URL
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2 min-w-0">
                        <code className="text-xs text-slate-800 truncate min-w-0 flex-1">{webhookUrl}</code>
                        <button
                          type="button"
                          onClick={() => copyText(webhookUrl)}
                          className="p-1.5 rounded hover:bg-slate-200 text-slate-600 flex-shrink-0"
                          title="Copy webhook URL"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {testRes && (
                      <div
                        className={`p-3 rounded-lg text-xs border ${
                          testRes.ok
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                        }`}
                      >
                        <strong>{testRes.ok ? 'Connection OK' : 'Connection Failed'}</strong> (
                        {testRes.latencyMs}ms): {testRes.message}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Mode: <strong className="uppercase">{info.mode}</strong>
                    </span>
                    <button
                      type="button"
                      disabled={testConnectionMutation.isPending}
                      onClick={() => testConnectionMutation.mutate(provider)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      Test Connection
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Routing, Mode & Policy Settings */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Mode, Routing &amp; Subscription Policies
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <NativeSelect
                label="Environment Mode"
                selectSize="sm"
                value={gw.settings.paymentMode}
                onChange={(e) => {
                  const nextMode = e.target.value as 'test' | 'live';
                  if (nextMode === gw.settings.paymentMode) return;
                  setConfirmAction({
                    title:
                      nextMode === 'live'
                        ? 'Switch billing to LIVE production mode?'
                        : 'Switch billing to Test / Sandbox mode?',
                    description:
                      nextMode === 'live'
                        ? 'Live mode charges real customer payment methods using live gateway keys.'
                        : 'Sandbox mode routes checkouts to test gateway keys.',
                    confirmLabel: nextMode === 'live' ? 'Switch to Live' : 'Switch to Test',
                    danger: nextMode === 'live',
                    onConfirm: () => {
                      setConfirmAction(null);
                      updateGatewayMutation.mutate({ paymentMode: nextMode });
                    },
                  });
                }}
              >
                <option value="test">Test / Sandbox Mode</option>
                <option value="live">Live Production Mode</option>
              </NativeSelect>

              <NativeSelect
                label="Default Gateway"
                selectSize="sm"
                value={gw.settings.defaultPaymentProvider}
                onChange={(e) =>
                  updateGatewayMutation.mutate({
                    defaultPaymentProvider: e.target.value as 'stripe' | 'razorpay',
                  })
                }
              >
                <option value="stripe">Stripe (USD)</option>
                <option value="razorpay">Razorpay (INR)</option>
              </NativeSelect>

              <NativeSelect
                label="Default Currency"
                selectSize="sm"
                value={gw.settings.defaultCurrency}
                onChange={(e) =>
                  updateGatewayMutation.mutate({ defaultCurrency: e.target.value })
                }
              >
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </NativeSelect>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-billing-trial-days"
                  className="block text-[13px] font-semibold text-ink"
                >
                  Free Trial Days (0 = off)
                </label>
                <input
                  id="admin-billing-trial-days"
                  type="number"
                  min={0}
                  max={90}
                  value={trialDaysDraft}
                  onChange={(e) => setTrialDaysDraft(e.target.value)}
                  onBlur={() => {
                    const val = Math.max(0, Math.min(90, Number(trialDaysDraft) || 0));
                    setTrialDaysDraft(String(val));
                    if (val !== gw.settings.trialDays) {
                      updateGatewayMutation.mutate({ trialDays: val });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 border border-border-ui rounded-control bg-surface text-[16px] sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 border-t border-slate-100 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={gw.settings.cancelAtPeriodEnd}
                  onChange={(e) =>
                    updateGatewayMutation.mutate({ cancelAtPeriodEnd: e.target.checked })
                  }
                />
                Cancel subscriptions at period end (keep access until expiry)
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={gw.settings.allowPlanSwitch}
                  onChange={(e) =>
                    updateGatewayMutation.mutate({ allowPlanSwitch: e.target.checked })
                  }
                />
                Allow self-service plan switching
              </label>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Secret Key Safety:</strong> API secret keys and webhook signing secrets are
              read strictly from AWS Lambda environment variables / Secrets Manager and are never
              stored in PostgreSQL or transmitted to browsers.
            </span>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: SUBSCRIPTIONS ==================== */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Search subscriptions"
                value={subSearch}
                onChange={(e) => {
                  setSubSearch(e.target.value);
                  setSubPage(1);
                }}
                placeholder="Search by user email, plan, or gateway sub ID..."
                className="w-full min-h-[38px] pl-9 pr-3 py-1.5 bg-surface border border-border-ui rounded-control text-[16px] sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
              />
            </div>
            <NativeSelect
              selectSize="sm"
              aria-label="Filter subscriptions by gateway"
              containerClassName="w-full sm:w-44"
              value={subProvider}
              onChange={(e) => {
                setSubProvider(e.target.value);
                setSubPage(1);
              }}
            >
              <option value="">All Gateways</option>
              <option value="stripe">Stripe</option>
              <option value="razorpay">Razorpay</option>
            </NativeSelect>
            <NativeSelect
              selectSize="sm"
              aria-label="Filter subscriptions by status"
              containerClassName="w-full sm:w-44"
              value={subStatus}
              onChange={(e) => {
                setSubStatus(e.target.value);
                setSubPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="trialing">Trialing</option>
              <option value="past_due">Past Due</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
              <option value="pending">Pending</option>
            </NativeSelect>
          </div>

          <div className="bg-surface rounded-card border border-border-ui shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-[680px] w-full text-left text-sm">
                <thead className="bg-canvas border-b border-border-ui text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Gateway</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Period End</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-ui/60">
                  {(subscriptionsQuery.data?.subscriptions || []).map((sub) => (
                    <tr key={sub.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-3">
                        <Link
                          to={`/admin/users/${sub.user.id}`}
                          className="font-medium text-ink hover:text-accent"
                        >
                          {sub.user.fullName || sub.user.email}
                        </Link>
                        <p className="text-xs text-ink-muted">{sub.user.email}</p>
                      </td>
                      <td className="px-4 py-3 capitalize">
                        <span className="font-semibold text-ink">{sub.planId}</span>
                        {sub.billingCycle && (
                          <span className="text-xs text-ink-muted block">{sub.billingCycle}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="capitalize font-medium text-ink-subtle">{sub.provider}</span>
                        {sub.providerSubscriptionId && (
                          <p className="text-[11px] font-mono text-ink-muted truncate max-w-[160px]">
                            {sub.providerSubscriptionId}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            sub.cancelAtPeriodEnd && !['cancelled', 'expired'].includes(sub.status)
                              ? 'bg-warning-soft text-warning'
                              : sub.status === 'active' || sub.status === 'trialing'
                                ? 'bg-success-soft text-success'
                                : sub.status === 'past_due'
                                  ? 'bg-warning-soft text-warning'
                                  : 'bg-canvas text-ink-muted'
                          }`}
                        >
                          {sub.cancelAtPeriodEnd && !['cancelled', 'expired'].includes(sub.status)
                            ? 'Cancels at period end'
                            : sub.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap tabular-nums">
                        {new Date(sub.currentPeriodEnd).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        {sub.providerSubscriptionId && (
                          <button
                            type="button"
                            onClick={() => syncSubMutation.mutate(sub.id)}
                            disabled={syncSubMutation.isPending}
                            className="px-2.5 py-1 rounded-control border border-border-ui text-xs font-medium text-ink hover:bg-canvas"
                          >
                            Sync
                          </button>
                        )}
                        {['active', 'trialing', 'past_due'].includes(sub.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelModalError(null);
                              setCancelImmediate(Boolean(sub.cancelAtPeriodEnd));
                              setCancelTarget(sub);
                            }}
                            className="px-2.5 py-1 rounded-control border border-danger/30 bg-danger-soft text-xs font-medium text-danger hover:bg-danger/15"
                          >
                            {sub.cancelAtPeriodEnd ? 'Cancel Now' : 'Cancel'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!subscriptionsQuery.isLoading &&
                    (subscriptionsQuery.data?.subscriptions.length || 0) === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                          No subscriptions found.
                        </td>
                      </tr>
                    )}
                </tbody>
              </table>
            </div>

            {subscriptionsQuery.data?.pagination &&
              subscriptionsQuery.data.pagination.totalPages > 1 && (
                <div className="px-4 py-3 border-t border-border-ui flex items-center justify-between text-xs text-ink-muted">
                  <span className="tabular-nums">
                    Page {subscriptionsQuery.data.pagination.page} of{' '}
                    {subscriptionsQuery.data.pagination.totalPages} (
                    {subscriptionsQuery.data.pagination.total} subscriptions)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous subscriptions page"
                      disabled={subPage <= 1}
                      onClick={() => setSubPage((p) => p - 1)}
                      className="w-8 h-8 rounded-control border border-border-ui flex items-center justify-center disabled:opacity-40 hover:bg-canvas"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next subscriptions page"
                      disabled={subPage >= subscriptionsQuery.data.pagination.totalPages}
                      onClick={() => setSubPage((p) => p + 1)}
                      className="w-8 h-8 rounded-control border border-border-ui flex items-center justify-center disabled:opacity-40 hover:bg-canvas"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: PAYMENTS & REFUNDS ==================== */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Search payments"
                value={paySearch}
                onChange={(e) => {
                  setPaySearch(e.target.value);
                  setPayPage(1);
                }}
                placeholder="Search by user email or gateway payment ID..."
                className="w-full min-h-[38px] pl-9 pr-3 py-1.5 bg-surface border border-border-ui rounded-control text-[16px] sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
              />
            </div>
            <NativeSelect
              selectSize="sm"
              aria-label="Filter payments by gateway"
              containerClassName="w-full sm:w-44"
              value={payProvider}
              onChange={(e) => {
                setPayProvider(e.target.value);
                setPayPage(1);
              }}
            >
              <option value="">All Gateways</option>
              <option value="stripe">Stripe</option>
              <option value="razorpay">Razorpay</option>
            </NativeSelect>
            <NativeSelect
              selectSize="sm"
              aria-label="Filter payments by status"
              containerClassName="w-full sm:w-48"
              value={payStatus}
              onChange={(e) => {
                setPayStatus(e.target.value);
                setPayPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="succeeded">Succeeded</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
              <option value="partially_refunded">Partially Refunded</option>
            </NativeSelect>
          </div>

          <div className="bg-surface rounded-card border border-border-ui shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-[680px] w-full text-left text-sm">
                <thead className="bg-canvas border-b border-border-ui text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Gateway</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-ui/60">
                  {(paymentsQuery.data?.payments || []).map((p) => {
                    const remainingRefundable = Number(
                      Math.max(0, p.amount - (p.refundedAmount || 0)).toFixed(2)
                    );
                    return (
                      <tr key={p.id} className="hover:bg-canvas/60">
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/users/${p.user.id}`}
                            className="font-medium text-ink hover:text-accent"
                          >
                            {p.user.fullName || p.user.email}
                          </Link>
                          <p className="text-xs text-ink-muted">{p.user.email}</p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                          <span className="font-semibold text-ink">
                            {p.currency} {p.amount.toFixed(2)}
                          </span>
                          {p.refundedAmount ? (
                            <span className="block text-xs text-danger">
                              Refunded: {p.currency} {p.refundedAmount.toFixed(2)}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <span className="capitalize font-medium text-ink-subtle">{p.provider}</span>
                          {p.providerPaymentId && (
                            <p className="text-[11px] font-mono text-ink-muted truncate max-w-[160px]">
                              {p.providerPaymentId}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                              p.status === 'succeeded'
                                ? 'bg-success-soft text-success'
                                : p.status === 'failed'
                                  ? 'bg-danger-soft text-danger'
                                  : 'bg-warning-soft text-warning'
                            }`}
                          >
                            {p.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap tabular-nums">
                          {new Date(p.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          {p.invoiceUrl && (
                            <a
                              href={p.invoiceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-control border border-border-ui text-xs font-medium text-ink hover:bg-canvas"
                            >
                              Receipt
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {(p.status === 'succeeded' || p.status === 'partially_refunded') &&
                            remainingRefundable > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRefundModalError(null);
                                  setRefundAmount(String(remainingRefundable));
                                  setRefundReason('');
                                  setRefundTarget(p);
                                }}
                                className="px-2.5 py-1 rounded-control border border-warning/35 bg-warning-soft text-xs font-medium text-warning hover:bg-warning/15"
                              >
                                Refund
                              </button>
                            )}
                        </td>
                      </tr>
                    );
                  })}
                  {!paymentsQuery.isLoading && (paymentsQuery.data?.payments.length || 0) === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                        No payments recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {paymentsQuery.data?.pagination && paymentsQuery.data.pagination.totalPages > 1 && (
              <div className="px-4 py-3 border-t border-border-ui flex items-center justify-between text-xs text-ink-muted">
                <span className="tabular-nums">
                  Page {paymentsQuery.data.pagination.page} of{' '}
                  {paymentsQuery.data.pagination.totalPages} ({paymentsQuery.data.pagination.total}{' '}
                  payments)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous payments page"
                    disabled={payPage <= 1}
                    onClick={() => setPayPage((p) => p - 1)}
                    className="w-8 h-8 rounded-control border border-border-ui flex items-center justify-center disabled:opacity-40 hover:bg-canvas"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next payments page"
                    disabled={payPage >= paymentsQuery.data.pagination.totalPages}
                    onClick={() => setPayPage((p) => p + 1)}
                    className="w-8 h-8 rounded-control border border-border-ui flex items-center justify-center disabled:opacity-40 hover:bg-canvas"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: WEBHOOK EVENTS ==================== */}
      {activeTab === 'webhooks' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <NativeSelect
              selectSize="sm"
              aria-label="Filter webhooks by gateway"
              containerClassName="w-full sm:w-44"
              value={whProvider}
              onChange={(e) => {
                setWhProvider(e.target.value);
                setWhPage(1);
              }}
            >
              <option value="">All Gateways</option>
              <option value="stripe">Stripe</option>
              <option value="razorpay">Razorpay</option>
            </NativeSelect>
            <NativeSelect
              selectSize="sm"
              aria-label="Filter webhooks by status"
              containerClassName="w-full sm:w-44"
              value={whStatus}
              onChange={(e) => {
                setWhStatus(e.target.value);
                setWhPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="processed">Processed</option>
              <option value="failed">Failed</option>
              <option value="received">Received</option>
              <option value="ignored">Ignored</option>
            </NativeSelect>
          </div>

          <div className="bg-surface rounded-card border border-border-ui shadow-xs overflow-hidden">
            <div className="divide-y divide-border-ui/60">
              {(webhooksQuery.data?.events || []).map((ev) => {
                const isExpanded = expandedWebhookId === ev.id;
                return (
                  <div key={ev.id} className="p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-canvas text-xs font-semibold uppercase text-ink-subtle">
                            {ev.provider}
                          </span>
                          <span className="font-mono font-semibold text-ink break-all">
                            {ev.eventType}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                              ev.status === 'processed'
                                ? 'bg-success-soft text-success'
                                : ev.status === 'failed'
                                  ? 'bg-danger-soft text-danger'
                                  : 'bg-canvas text-ink-muted'
                            }`}
                          >
                            {ev.status}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-ink-muted mt-1 break-all">
                          {ev.eventId} · {new Date(ev.createdAt).toLocaleString()}
                        </p>
                        {ev.errorMessage && (
                          <p className="text-xs text-danger mt-1">{ev.errorMessage}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedWebhookId(isExpanded ? null : ev.id)}
                          className="px-2.5 py-1 rounded-control border border-border-ui text-xs font-medium text-ink hover:bg-canvas"
                        >
                          {isExpanded ? 'Hide JSON' : 'Inspect'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (ev.status === 'processed') {
                              setConfirmAction({
                                title: 'Re-run processed webhook?',
                                description: `Event ${ev.eventType} (${ev.eventId}) was already processed. Re-running it may re-apply state transitions.`,
                                confirmLabel: 'Re-run event',
                                danger: true,
                                onConfirm: () => {
                                  setConfirmAction(null);
                                  retryWebhookMutation.mutate(ev.id);
                                },
                              });
                            } else {
                              retryWebhookMutation.mutate(ev.id);
                            }
                          }}
                          disabled={retryWebhookMutation.isPending}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-control border border-accent/30 bg-accent-soft text-xs font-medium text-accent hover:bg-[#E2DCFF]"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Retry
                        </button>
                      </div>
                    </div>
                    {isExpanded && (
                      <pre className="mt-3 p-3 rounded-control bg-ink text-white/90 text-[11px] overflow-x-auto max-h-72">
                        {JSON.stringify(ev.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })}
              {!webhooksQuery.isLoading && (webhooksQuery.data?.events.length || 0) === 0 && (
                <div className="p-8 text-center text-sm text-ink-muted">
                  No webhook events received yet.
                </div>
              )}
            </div>

            {webhooksQuery.data?.pagination && webhooksQuery.data.pagination.totalPages > 1 && (
              <div className="px-4 py-3 border-t border-border-ui flex items-center justify-between text-xs text-ink-muted">
                <span className="tabular-nums">
                  Page {webhooksQuery.data.pagination.page} of{' '}
                  {webhooksQuery.data.pagination.totalPages} ({webhooksQuery.data.pagination.total}{' '}
                  events)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous webhooks page"
                    disabled={whPage <= 1}
                    onClick={() => setWhPage((p) => p - 1)}
                    className="w-8 h-8 rounded-control border border-border-ui flex items-center justify-center disabled:opacity-40 hover:bg-canvas"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next webhooks page"
                    disabled={whPage >= webhooksQuery.data.pagination.totalPages}
                    onClick={() => setWhPage((p) => p + 1)}
                    className="w-8 h-8 rounded-control border border-border-ui flex items-center justify-center disabled:opacity-40 hover:bg-canvas"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* High-risk action confirmation modal */}
      <Modal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.title || 'Confirm action'}
        size="sm"
      >
        {confirmAction && (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted leading-relaxed">{confirmAction.description}</p>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="secondary" onClick={() => setConfirmAction(null)}>
                Cancel
              </Button>
              <Button
                variant={confirmAction.danger ? 'danger' : 'primary'}
                onClick={confirmAction.onConfirm}
              >
                {confirmAction.confirmLabel}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Subscription Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelSubMutation.isPending) {
            setCancelTarget(null);
            setCancelModalError(null);
          }
        }}
        disableClose={cancelSubMutation.isPending}
        title="Cancel Subscription"
        size="sm"
      >
        {cancelTarget && (
          <div className="space-y-4">
            {cancelModalError && (
              <InlineAlert
                variant="error"
                message={cancelModalError}
                onDismiss={() => setCancelModalError(null)}
              />
            )}
            <p className="text-sm text-ink-muted leading-relaxed">
              Cancel <strong className="text-ink">{cancelTarget.user.email}</strong>&apos;s{' '}
              <span className="capitalize">{cancelTarget.planId}</span> subscription (
              {cancelTarget.provider})?
            </p>
            <label className="flex items-start gap-2.5 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={cancelImmediate}
                onChange={(e) => setCancelImmediate(e.target.checked)}
                className="mt-0.5"
              />
              <span>Cancel immediately (revokes Pro access right now instead of at period end)</span>
            </label>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                disabled={cancelSubMutation.isPending}
                onClick={() => {
                  setCancelTarget(null);
                  setCancelModalError(null);
                }}
              >
                Close
              </Button>
              <Button
                variant="danger"
                loading={cancelSubMutation.isPending}
                onClick={() => {
                  setCancelModalError(null);
                  cancelSubMutation.mutate({ id: cancelTarget.id, immediate: cancelImmediate });
                }}
              >
                Confirm Cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Refund Modal */}
      <Modal
        isOpen={Boolean(refundTarget)}
        onClose={() => {
          if (!refundMutation.isPending) {
            setRefundTarget(null);
            setRefundModalError(null);
          }
        }}
        disableClose={refundMutation.isPending}
        title="Issue Refund"
        size="sm"
      >
        {refundTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setRefundModalError(null);
              refundMutation.mutate({
                id: refundTarget.id,
                amount: refundAmount ? Number(refundAmount) : undefined,
                reason: refundReason || undefined,
              });
            }}
            className="space-y-4"
          >
            {refundModalError && (
              <InlineAlert
                variant="error"
                message={refundModalError}
                onDismiss={() => setRefundModalError(null)}
              />
            )}
            <p className="text-sm text-ink-muted leading-relaxed">
              Payment of{' '}
              <strong className="text-ink">
                {refundTarget.currency} {refundTarget.amount.toFixed(2)}
              </strong>{' '}
              via <span className="capitalize">{refundTarget.provider}</span> (
              {refundTarget.user.email}). Gateway refunds are irreversible once submitted.
            </p>
            <div>
              <label
                htmlFor="admin-refund-amount"
                className="block text-xs font-semibold text-ink mb-1"
              >
                Refund Amount ({refundTarget.currency}) — max{' '}
                {Number(Math.max(0, refundTarget.amount - (refundTarget.refundedAmount || 0)).toFixed(2))}
              </label>
              <input
                id="admin-refund-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={Number(Math.max(0, refundTarget.amount - (refundTarget.refundedAmount || 0)).toFixed(2))}
                required
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className="w-full px-3 py-2 border border-border-ui rounded-control text-[16px] sm:text-sm bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
              />
            </div>
            <div>
              <label
                htmlFor="admin-refund-reason"
                className="block text-xs font-semibold text-ink mb-1"
              >
                Reason (optional)
              </label>
              <input
                id="admin-refund-reason"
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Requested by customer"
                className="w-full px-3 py-2 border border-border-ui rounded-control text-[16px] sm:text-sm bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={refundMutation.isPending}
                onClick={() => {
                  setRefundTarget(null);
                  setRefundModalError(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={refundMutation.isPending}>
                Issue Refund
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default AdminBillingPage;
