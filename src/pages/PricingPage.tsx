import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CreditCard,
  Crown,
  FileText,
  Globe,
  IndianRupee,
  Layers,
  Loader2,
  Minus,
  ShieldCheck,
  Sparkles,
  Wand2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePublicConfig } from '../hooks/useTemplates';
import { useUserSubscription, BILLING_QUERY_KEYS } from '../hooks/useBilling';
import { presentError } from '../utils/errorMessages';
import { InlineAlert } from '../components/UI/InlineAlert';
import {
  billingService,
  BillingCycle,
  loadRazorpayCheckoutScript,
} from '../services/billing.service';
import { queryClient } from '../lib/queryClient';
import { AppShell } from '../components/Layout/AppShell';
import { BrandMark } from '../components/UI/BrandMark';
import { Button } from '../components/UI/Button';
import { OG_IMAGES, SEO } from '../components/common/SEO';
import type { PublicSubscriptionPlan } from '../types/template.types';
import {
  buildComparisonSections,
  buildQuotaHighlights,
  detectDefaultCurrency,
  formatMoney,
  getMaxYearlySavingsPercent,
  getPlanBadgeText,
  getPlanDisplayPrice,
  isPlanHighlighted,
  resolveProviderForCurrency,
  SupportedCurrency,
} from '../utils/planFormatting';

const QUOTA_ICONS = {
  resumes: FileText,
  aiImports: Wand2,
  aiAtsChecks: Zap,
  templates: Layers,
} as const;

export const PricingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, isInitializing, refreshAuth } = useAuth();
  const {
    data: publicConfig,
    isLoading: configLoading,
    isError: configError,
    error: configErrObj,
    refetch: refetchConfig,
  } = usePublicConfig();
  const { data: subSummary } = useUserSubscription(isAuthenticated);

  const billing = publicConfig?.billing;
  const stripeAvailable = Boolean(billing?.gateways?.stripe?.available);
  const razorpayAvailable = Boolean(billing?.gateways?.razorpay?.available);
  const bothAvailable = stripeAvailable && razorpayAvailable;
  const billingEnabled = Boolean(billing?.enabled && (stripeAvailable || razorpayAvailable));

  const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly');
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>('USD');
  const userChoseCurrencyRef = useRef(false);
  const [checkingOutSlug, setCheckingOutSlug] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error' | 'info' | 'warning';
    title?: string;
    message: string;
    action?: { label: string; to: string };
  } | null>(null);

  // Sync default region/currency once billing config loads (respecting manual switches)
  useEffect(() => {
    if (!billing) return;
    if (userChoseCurrencyRef.current) {
      // Ensure manual choice is still supported if a gateway was toggled off
      if (selectedCurrency === 'INR' && !razorpayAvailable && stripeAvailable) {
        setSelectedCurrency('USD');
      } else if (selectedCurrency === 'USD' && !stripeAvailable && razorpayAvailable) {
        setSelectedCurrency('INR');
      }
      return;
    }
    setSelectedCurrency(detectDefaultCurrency(billing));
  }, [billing, razorpayAvailable, stripeAvailable, selectedCurrency]);

  const selectedProvider = resolveProviderForCurrency(selectedCurrency, billing);

  // Handle Stripe checkout redirect return (?checkout=success&session_id=...)
  useEffect(() => {
    const status = searchParams.get('checkout');
    const sessionId = searchParams.get('session_id');

    if (!status) return;

    if (status === 'cancelled') {
      setBanner({
        type: 'info',
        message: 'Checkout was cancelled. Your account was not charged.',
      });
      const next = new URLSearchParams(searchParams);
      next.delete('checkout');
      next.delete('session_id');
      next.delete('provider');
      setSearchParams(next, { replace: true });
      return;
    }

    if (status === 'success' && sessionId && !isAuthenticated) {
      if (isInitializing) return;
      const returnPath = `/pricing?${searchParams.toString()}`;
      setBanner({
        type: 'info',
        title: 'Sign in to finish activation',
        message: 'Sign in to your account so we can confirm and display your upgraded subscription.',
        action: { label: 'Sign In', to: `/login?redirect=${encodeURIComponent(returnPath)}` },
      });
      return;
    }

    if (status === 'success' && sessionId && isAuthenticated) {
      let active = true;
      setBanner({
        type: 'info',
        message: 'Confirming your subscription...',
      });

      billingService
        .confirmStripeSession(sessionId)
        .then(async () => {
          await queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.subscription });
          await refreshAuth().catch(() => {});
          if (active) {
            setBanner({
              type: 'success',
              message: 'Payment confirmed! Your upgraded plan is now active.',
            });
          }
        })
        .catch((err: unknown) => {
          if (active) {
            setBanner({
              type: 'error',
              message: presentError(err, {
                fallbackMessage:
                  'Payment received, but confirmation is still syncing. Refresh your Account page shortly.',
              }).message,
            });
          }
        })
        .finally(() => {
          if (active) {
            const next = new URLSearchParams(searchParams);
            next.delete('checkout');
            next.delete('session_id');
            next.delete('provider');
            setSearchParams(next, { replace: true });
          }
        });

      return () => {
        active = false;
      };
    }
  }, [searchParams, setSearchParams, isAuthenticated, isInitializing, refreshAuth]);

  const plans = useMemo(() => {
    return (publicConfig?.plans || []).slice().sort((a, b) => a.sortOrder - b.sortOrder);
  }, [publicConfig?.plans]);

  const maxYearlySavings = useMemo(
    () => getMaxYearlySavingsPercent(plans, selectedCurrency),
    [plans, selectedCurrency]
  );

  const comparisonSections = useMemo(() => buildComparisonSections(plans), [plans]);

  const activeTier = subSummary?.effectiveTier || user?.subscriptionTier || 'free';

  const handleCurrencyChange = (currency: SupportedCurrency) => {
    userChoseCurrencyRef.current = true;
    setSelectedCurrency(currency);
  };

  const handleSelectPlan = async (plan: PublicSubscriptionPlan) => {
    if (plan.slug === 'free') {
      navigate(isAuthenticated ? '/dashboard' : '/signup');
      return;
    }

    if (!isAuthenticated) {
      navigate('/login?redirect=%2Fpricing');
      return;
    }

    if (!billingEnabled) {
      setBanner({
        type: 'info',
        message: 'Paid checkout is currently disabled by the administrator.',
      });
      return;
    }

    setBanner(null);
    setCheckingOutSlug(plan.slug);

    try {
      const currency = selectedProvider === 'razorpay' ? 'INR' : 'USD';
      const result = await billingService.createCheckout({
        planSlug: plan.slug,
        billingCycle,
        provider: selectedProvider,
        currency,
      });

      if (result.provider === 'stripe') {
        window.location.href = result.checkoutUrl;
        return;
      }

      // Razorpay Checkout.js modal flow
      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        throw new Error(
          'Unable to load Razorpay Checkout. Please check your network and try again.'
        );
      }

      const rzp = new window.Razorpay({
        key: result.keyId,
        subscription_id: result.subscriptionId,
        name: 'ResumeBuildr',
        description: `${result.planName} (${result.billingCycle})`,
        prefill: {
          name: result.prefill.name || undefined,
          email: result.prefill.email,
        },
        theme: { color: '#5742CE' },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_subscription_id: string;
          razorpay_signature: string;
        }) => {
          try {
            setBanner({ type: 'info', message: 'Verifying your payment...' });
            await billingService.verifyRazorpay(response);
            await queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.subscription });
            await refreshAuth().catch(() => {});
            setBanner({
              type: 'success',
              message: `Welcome to ${result.planName}! Your subscription is now active.`,
            });
          } catch (verifyErr: unknown) {
            setBanner({
              type: 'error',
              message: presentError(verifyErr, {
                fallbackMessage:
                  'Payment succeeded, but verification is pending. Please refresh in a moment.',
              }).message,
            });
          } finally {
            setCheckingOutSlug(null);
          }
        },
        modal: {
          ondismiss: () => {
            setCheckingOutSlug(null);
          },
        },
      });

      rzp.on('payment.failed', (resp: any) => {
        const msg = resp?.error?.description || 'Payment failed. Please check your payment details and try again.';
        setBanner({
          type: 'error',
          title: 'Payment failed',
          message: msg,
        });
        setCheckingOutSlug(null);
      });

      rzp.open();
    } catch (err: unknown) {
      const presented = presentError(err, {
        fallbackMessage: 'Unable to initiate checkout. Please try again.',
      });
      setBanner({
        type: presented.severity,
        title: presented.title,
        message: presented.message,
        action:
          presented.action?.to
            ? { label: presented.action.label, to: presented.action.to }
            : undefined,
      });
      setCheckingOutSlug(null);
    }
  };

  const gridClass =
    plans.length <= 2
      ? 'max-w-3xl mx-auto grid-cols-1 md:grid-cols-2'
      : 'max-w-6xl mx-auto grid-cols-1 md:grid-cols-3';

  const paymentMethodNote =
    selectedProvider === 'razorpay'
      ? 'UPI, Cards & NetBanking · Razorpay'
      : 'Cards & Wallets · Stripe';

  const content = (
    <div className="max-w-6xl mx-auto py-4 sm:py-8">
      <SEO
        title="Pricing & Plans"
        description="Compare Free, Plus, and Pro plans on ResumeBuildr. Unlock unlimited resumes, Pro ATS templates, AI resume imports, and deep AI ATS checks."
        path="/pricing"
        image={OG_IMAGES.pricing}
        imageAlt="ResumeBuildr Pricing & Plans"
      />

      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent text-xs font-semibold mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          Simple, transparent pricing
        </div>
        <h1 className="text-[30px] sm:text-[40px] font-bold tracking-tight text-ink leading-tight">
          Upgrade when you need more power
        </h1>
        <p className="text-[15px] sm:text-[16px] text-ink-muted mt-3">
          Start free and unlock unlimited resumes, Pro templates, 50 monthly AI resume imports, and
          50 monthly AI ATS checks anytime.
        </p>
      </div>

      {/* Test Mode indicator */}
      {billing?.enabled && billing.mode === 'test' && (
        <div className="mt-6 max-w-xl mx-auto flex items-center justify-center gap-2 px-4 py-2 rounded-control bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>Payment gateways are currently running in Test / Sandbox mode.</span>
        </div>
      )}

      {/* Status Banner */}
      {banner && (
        <div className="mt-6 max-w-2xl mx-auto">
          <InlineAlert
            variant={banner.type}
            title={banner.title}
            message={banner.message}
            action={
              banner.action
                ? { label: banner.action.label, onClick: () => navigate(banner.action!.to) }
                : undefined
            }
            onDismiss={() => setBanner(null)}
          />
        </div>
      )}

      {/* Controls: Centered Billing Cycle Toggle + Subtle Currency Switcher */}
      {billingEnabled && (
        <div className="mt-8 flex flex-col items-center gap-3.5">
          {/* Primary Control: Monthly / Yearly */}
          <div
            role="tablist"
            aria-label="Billing cycle"
            className="inline-flex items-center p-1 bg-surface border border-border-ui rounded-control shadow-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={billingCycle === 'monthly'}
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-2 rounded-[8px] text-sm font-semibold transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={billingCycle === 'yearly'}
              onClick={() => setBillingCycle('yearly')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-sm font-semibold transition-colors ${
                billingCycle === 'yearly'
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Yearly
              {maxYearlySavings > 0 && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full font-semibold ${
                    billingCycle === 'yearly'
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  Save {maxYearlySavings}%
                </span>
              )}
            </button>
          </div>

          {/* Secondary Control: Compact Currency / Region Selector */}
          {bothAvailable && (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 text-xs text-ink-muted">
              <span className="font-medium">Currency:</span>
              <div
                role="radiogroup"
                aria-label="Billing currency"
                className="inline-flex items-center rounded-full bg-canvas border border-border-ui p-0.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedCurrency === 'INR'}
                  onClick={() => handleCurrencyChange('INR')}
                  className={`inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCurrency === 'INR'
                      ? 'bg-surface text-ink shadow-sm ring-1 ring-border-ui'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <IndianRupee className="w-3.5 h-3.5" />
                  INR · India
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedCurrency === 'USD'}
                  onClick={() => handleCurrencyChange('USD')}
                  className={`inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCurrency === 'USD'
                      ? 'bg-surface text-ink shadow-sm ring-1 ring-border-ui'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  USD · Global
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Config load failure state (never falsely claim billing is paused on network/5xx error) */}
      {!configLoading && configError && (
        <div className="mt-8 max-w-xl mx-auto">
          {(() => {
            const presented = presentError(configErrObj, {
              fallbackMessage: 'Unable to load pricing plans right now. Please try again.',
            });
            return (
              <InlineAlert
                variant="error"
                title={presented.title}
                message={presented.message}
                action={{
                  label: 'Try again',
                  icon: 'retry',
                  onClick: () => void refetchConfig(),
                }}
              />
            );
          })()}
        </div>
      )}

      {/* Disabled billing state */}
      {!configLoading && !configError && !billingEnabled && (
        <div className="mt-8 max-w-xl mx-auto bg-surface border border-border-ui rounded-card p-6 text-center">
          <Crown className="w-8 h-8 text-accent mx-auto mb-3" />
          <h2 className="text-lg font-bold text-ink">Paid billing is currently paused</h2>
          <p className="text-sm text-ink-muted mt-1.5">
            All active features are available without checkout right now. Check back soon for Pro
            subscriptions.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/signup')}
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}
            </Button>
          </div>
        </div>
      )}

      {/* Plans Grid */}
      {configLoading ? (
        <div className="mt-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-accent" />
        </div>
      ) : (
        <div className={`mt-10 grid items-stretch gap-6 ${gridClass}`}>
          {plans.map((plan) => {
            const isFree = plan.slug === 'free';
            const hasActiveSubForPlan =
              Boolean(
                subSummary?.subscription &&
                  ['active', 'trialing'].includes(subSummary.subscription.status)
              ) && subSummary?.subscription?.planId === plan.slug;
            const isCurrentPlan =
              isAuthenticated && (activeTier === plan.slug || hasActiveSubForPlan);
            const isHighlighted = isPlanHighlighted(plan, plans);
            const badgeText = getPlanBadgeText(plan);
            const pricing = getPlanDisplayPrice(plan, billingCycle, selectedCurrency);
            const quotaHighlights = buildQuotaHighlights(plan);
            const isLoadingThis = checkingOutSlug === plan.slug;

            const headlineAmount =
              !isFree && billingCycle === 'yearly' && pricing.monthlyEquivalent
                ? formatMoney(pricing.monthlyEquivalent, pricing.currency)
                : formatMoney(pricing.amount, pricing.currency);

            return (
              <div
                key={plan.id}
                className={`relative bg-surface rounded-card p-6 flex flex-col h-full transition-shadow ${
                  isHighlighted
                    ? 'border-2 border-accent shadow-[0_12px_36px_rgba(87,66,206,0.12)]'
                    : 'border border-border-ui'
                }`}
              >
                {isHighlighted && (
                  <span className="absolute -top-3 left-6 px-3 py-0.5 rounded-full bg-accent text-white text-xs font-semibold shadow-sm whitespace-nowrap">
                    {badgeText}
                  </span>
                )}

                {/* Band 1: Header (consistent min-height so price rows align across cards) */}
                <div className="md:min-h-[72px]">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-bold text-ink truncate">{plan.name}</h2>
                    {isCurrentPlan && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 flex-shrink-0">
                        Current
                      </span>
                    )}
                  </div>
                  {plan.description && (
                    <p className="text-xs sm:text-[13px] text-ink-muted mt-1.5 leading-relaxed line-clamp-2">
                      {plan.description}
                    </p>
                  )}
                </div>

                {/* Band 2: Price Block (consistent min-height so dividers align across cards) */}
                <div className="mt-4 pb-5 border-b border-border-ui md:min-h-[96px] flex flex-col justify-between">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-4xl font-extrabold tracking-tight text-ink whitespace-nowrap">
                      {headlineAmount}
                    </span>
                    {!isFree ? (
                      <span className="text-sm text-ink-muted font-medium whitespace-nowrap">
                        / month
                      </span>
                    ) : (
                      <span className="text-sm text-ink-muted font-medium whitespace-nowrap">
                        forever
                      </span>
                    )}
                  </div>

                  <div className="mt-2 space-y-1">
                    {!isFree && billingCycle === 'yearly' ? (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="text-ink-muted">
                          Billed {formatMoney(pricing.amount, pricing.currency)}/yr
                        </span>
                        {pricing.savingsPercent > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold whitespace-nowrap">
                            Save {pricing.savingsPercent}%
                          </span>
                        )}
                      </div>
                    ) : !isFree && pricing.yearlyPrice > 0 && pricing.savingsPercent > 0 ? (
                      <p className="text-xs text-ink-muted">
                        Or {formatMoney(pricing.yearlyPrice, pricing.currency)}/yr (save{' '}
                        {pricing.savingsPercent}%)
                      </p>
                    ) : (
                      <p className="text-xs text-ink-muted">No credit card required</p>
                    )}

                    {!isFree && billing?.trialDays ? (
                      <p className="text-xs text-accent font-semibold">
                        Includes {billing.trialDays}-day free trial
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Band 3: Structured Quota Highlights (derived directly from plan.limits) */}
                <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-2.5 p-3 rounded-control bg-canvas border border-border-ui/80">
                  {quotaHighlights.map((item) => {
                    const Icon = QUOTA_ICONS[item.key];
                    return (
                      <div key={item.key} className="flex items-start gap-2 min-w-0">
                        <Icon
                          className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${
                            item.emphasized ? 'text-accent' : 'text-ink-muted'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] text-ink-muted leading-tight truncate">
                            {item.label}
                          </p>
                          <p
                            className={`text-xs font-bold leading-snug truncate ${
                              item.emphasized ? 'text-ink' : 'text-ink-subtle'
                            }`}
                          >
                            {item.value}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Band 4: Feature Bullets */}
                <ul className="mt-5 space-y-2.5 text-sm text-ink flex-1">
                  {(plan.features || []).map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {/* Band 5: Uniform CTA Footer (keeps all card buttons aligned on the same baseline) */}
                <div className="mt-6 pt-4 border-t border-border-ui/60">
                  {isCurrentPlan ? (
                    <Button
                      variant="secondary"
                      fullWidth
                      className="whitespace-nowrap"
                      onClick={() => navigate('/profile')}
                    >
                      Manage in Account
                    </Button>
                  ) : isFree ? (
                    <Button
                      variant="secondary"
                      fullWidth
                      className="whitespace-nowrap"
                      onClick={() => handleSelectPlan(plan)}
                    >
                      {isAuthenticated ? 'Included in your account' : 'Get Started Free'}
                    </Button>
                  ) : (
                    <Button
                      variant={isHighlighted ? 'primary' : 'secondary'}
                      fullWidth
                      className="whitespace-nowrap"
                      disabled={!billingEnabled || Boolean(checkingOutSlug)}
                      loading={isLoadingThis}
                      rightIcon={!isLoadingThis ? <ArrowRight className="w-4 h-4" /> : undefined}
                      onClick={() => handleSelectPlan(plan)}
                    >
                      {isAuthenticated ? `Upgrade to ${plan.name}` : 'Sign in to Upgrade'}
                    </Button>
                  )}

                  <p className="mt-2.5 min-h-[18px] text-center text-[11px] text-ink-muted truncate">
                    {isCurrentPlan
                      ? 'Active on your account'
                      : isFree
                        ? 'Free forever · No credit card needed'
                        : billingEnabled
                          ? paymentMethodNote
                          : 'Checkout currently paused'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Feature Comparison Table */}
      {!configLoading && plans.length >= 2 && (
        <section className="mt-16" aria-labelledby="compare-plans-heading">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 id="compare-plans-heading" className="text-2xl font-bold tracking-tight text-ink">
              Compare every feature
            </h2>
            <p className="text-sm text-ink-muted mt-1.5">
              See exact monthly quotas and capabilities included in each tier.
            </p>
          </div>

          <div className="bg-surface border border-border-ui rounded-card overflow-hidden shadow-sm">
            <p className="sm:hidden px-4 py-2 text-[11px] font-medium text-ink-muted bg-canvas/60 border-b border-border-ui">
              Swipe horizontally to compare plans →
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-border-ui bg-canvas/70">
                    <th className="sticky left-0 z-10 bg-canvas py-3.5 px-4 sm:px-5 text-xs font-bold uppercase tracking-wider text-ink-muted w-[44%] border-r border-border-ui/60 sm:border-r-0">
                      Feature
                    </th>
                    {plans.map((plan) => {
                      const highlighted = isPlanHighlighted(plan, plans);
                      return (
                        <th
                          key={plan.id}
                          className={`py-3.5 px-4 text-center text-sm font-bold ${
                            highlighted ? 'text-accent bg-accent-soft/45' : 'text-ink'
                          }`}
                        >
                          <span>{plan.name}</span>
                          {highlighted && (
                            <span className="ml-1.5 inline-block px-2 py-0.5 rounded-full bg-accent text-white text-[10px] font-semibold align-middle">
                              {getPlanBadgeText(plan)}
                            </span>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {comparisonSections.map((section) => (
                    <React.Fragment key={section.title}>
                      <tr className="border-t border-border-ui bg-canvas/40">
                        <td
                          colSpan={plans.length + 1}
                          className="py-2.5 px-5 text-[11px] font-bold uppercase tracking-wider text-ink-muted"
                        >
                          {section.title}
                        </td>
                      </tr>
                      {section.rows.map((row) => (
                        <tr
                          key={row.label}
                          className="border-t border-border-ui/70 hover:bg-canvas/30 transition-colors"
                        >
                          <td className="sticky left-0 z-10 bg-surface py-3.5 px-4 sm:px-5 border-r border-border-ui/60 sm:border-r-0">
                            <p className="text-sm font-medium text-ink">{row.label}</p>
                            {row.hint && (
                              <p className="text-xs text-ink-muted mt-0.5">{row.hint}</p>
                            )}
                          </td>
                          {plans.map((plan) => {
                            const val = row.values[plan.slug];
                            const isFeaturedCol = isPlanHighlighted(plan, plans);
                            return (
                              <td
                                key={plan.id}
                                className={`py-3.5 px-4 text-center text-sm ${
                                  isFeaturedCol ? 'bg-accent-soft/20' : ''
                                }`}
                              >
                                {typeof val === 'boolean' ? (
                                  val ? (
                                    <>
                                      <Check
                                        className={`w-4 h-4 mx-auto ${
                                          isFeaturedCol ? 'text-accent' : 'text-success'
                                        }`}
                                        aria-hidden="true"
                                      />
                                      <span className="sr-only">Included</span>
                                    </>
                                  ) : (
                                    <>
                                      <Minus
                                        className="w-4 h-4 mx-auto text-border-ui-strong"
                                        aria-hidden="true"
                                      />
                                      <span className="sr-only">Not included</span>
                                    </>
                                  )
                                ) : (
                                  <span
                                    className={`font-semibold ${
                                      val === 'Unlimited' || isFeaturedCol
                                        ? 'text-ink'
                                        : 'text-ink-subtle'
                                    }`}
                                  >
                                    {val}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Security & Guarantee Footer */}
      {billingEnabled && (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-success" />
            Encrypted payments processed by{' '}
            {bothAvailable
              ? 'Stripe & Razorpay'
              : razorpayAvailable
                ? 'Razorpay'
                : 'Stripe'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-accent" />
            Cancel anytime from Account Settings
          </span>
        </div>
      )}
    </div>
  );

  if (isAuthenticated) {
    return <AppShell activeNav="none">{content}</AppShell>;
  }

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-surface border-b border-border-ui">
        <div className="max-w-[1280px] mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <Link
            to="/"
            aria-label="ResumeBuildr Home"
            className="min-w-0 flex-shrink rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <BrandMark
              size="md"
              className="gap-2 sm:gap-2.5 [&>span:first-child]:w-8 [&>span:first-child]:h-8 sm:[&>span:first-child]:w-9 sm:[&>span:first-child]:h-9 [&>span:last-child]:text-[15px] sm:[&>span:last-child]:text-[18px]"
            />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            <Link
              to="/login?redirect=%2Fpricing"
              className="inline-flex items-center justify-center px-2.5 sm:px-4 min-h-[40px] rounded-control text-[13px] sm:text-sm font-semibold text-ink hover:bg-canvas whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center justify-center px-3 sm:px-4 min-h-[40px] rounded-control text-[13px] sm:text-sm font-semibold bg-accent text-white hover:bg-accent-hover whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1 px-4 sm:px-6 lg:px-8 pb-16">{content}</main>
    </div>
  );
};

export default PricingPage;
