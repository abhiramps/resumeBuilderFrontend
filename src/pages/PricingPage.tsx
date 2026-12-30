import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  CreditCard,
  Crown,
  Globe,
  IndianRupee,
  Loader2,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePublicConfig } from '../hooks/useTemplates';
import { useUserSubscription, BILLING_QUERY_KEYS } from '../hooks/useBilling';
import {
  billingService,
  BillingCycle,
  loadRazorpayCheckoutScript,
  PaymentProvider,
} from '../services/billing.service';
import { queryClient } from '../lib/queryClient';
import { AppShell } from '../components/Layout/AppShell';
import { BrandMark } from '../components/UI/BrandMark';
import { Button } from '../components/UI/Button';
import { SEO } from '../components/common/SEO';
import type { PublicSubscriptionPlan } from '../types/template.types';

function formatMoney(amount: number, currency: string): string {
  const code = currency.toUpperCase();
  const symbol =
    code === 'INR' ? '₹' : code === 'EUR' ? '€' : code === 'GBP' ? '£' : '$';
  if (amount === 0) return `${symbol}0`;
  const formatted = Number.isInteger(amount) ? amount.toLocaleString() : amount.toFixed(2);
  return `${symbol}${formatted}`;
}

function getPlanDisplayPrice(
  plan: PublicSubscriptionPlan,
  cycle: BillingCycle,
  provider: PaymentProvider
): { amount: number; currency: string; monthlyEquivalent?: number } {
  const preferredCurrency = provider === 'razorpay' ? 'INR' : 'USD';
  const regional = plan.regionalPricing?.[preferredCurrency];
  if (regional && typeof regional[cycle] === 'number' && (regional[cycle] > 0 || plan.slug === 'free')) {
    const amount = regional[cycle];
    return {
      amount,
      currency: preferredCurrency,
      monthlyEquivalent: cycle === 'yearly' && amount > 0 ? Math.round(amount / 12) : undefined,
    };
  }

  const amount = cycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;
  return {
    amount,
    currency: (plan.currency || 'USD').toUpperCase(),
    monthlyEquivalent: cycle === 'yearly' && amount > 0 ? Math.round(amount / 12) : undefined,
  };
}

export const PricingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, refreshAuth } = useAuth();
  const { data: publicConfig, isLoading: configLoading } = usePublicConfig();
  const { data: subSummary } = useUserSubscription(isAuthenticated);

  const billing = publicConfig?.billing;
  const stripeAvailable = Boolean(billing?.gateways?.stripe?.available);
  const razorpayAvailable = Boolean(billing?.gateways?.razorpay?.available);
  const bothAvailable = stripeAvailable && razorpayAvailable;
  const billingEnabled = Boolean(billing?.enabled && (stripeAvailable || razorpayAvailable));

  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider>('stripe');
  const [checkingOutSlug, setCheckingOutSlug] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(
    null
  );

  // Sync default gateway once config loads
  useEffect(() => {
    if (!billing) return;
    if (bothAvailable) {
      setSelectedProvider(billing.defaultProvider === 'razorpay' ? 'razorpay' : 'stripe');
    } else if (razorpayAvailable) {
      setSelectedProvider('razorpay');
    } else {
      setSelectedProvider('stripe');
    }
  }, [billing, bothAvailable, razorpayAvailable]);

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

    if (status === 'success' && sessionId && isAuthenticated) {
      let active = true;
      setBanner({
        type: 'info',
        message: 'Confirming your subscription with Stripe...',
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
        .catch((err: any) => {
          if (active) {
            setBanner({
              type: 'error',
              message:
                err?.message ||
                'Payment received, but confirmation is still syncing. Refresh your Account page shortly.',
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
  }, [searchParams, setSearchParams, isAuthenticated, refreshAuth]);

  const plans = useMemo(() => {
    return (publicConfig?.plans || []).slice().sort((a, b) => a.sortOrder - b.sortOrder);
  }, [publicConfig?.plans]);

  const activeTier = subSummary?.effectiveTier || user?.subscriptionTier || 'free';

  const handleSelectPlan = async (plan: PublicSubscriptionPlan) => {
    if (plan.slug === 'free') {
      navigate(isAuthenticated ? '/dashboard' : '/signup');
      return;
    }

    if (!isAuthenticated) {
      navigate('/login');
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
          'Unable to load Razorpay Checkout. Please check your network or try Stripe.'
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
            setBanner({ type: 'info', message: 'Verifying your Razorpay payment...' });
            await billingService.verifyRazorpay(response);
            await queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.subscription });
            await refreshAuth().catch(() => {});
            setBanner({
              type: 'success',
              message: `Welcome to ${result.planName}! Your subscription is now active.`,
            });
          } catch (verifyErr: any) {
            setBanner({
              type: 'error',
              message:
                verifyErr?.message ||
                'Payment succeeded, but verification is pending. Please refresh in a moment.',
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
        setBanner({
          type: 'error',
          message: resp?.error?.description || 'Razorpay payment failed. Please try again.',
        });
        setCheckingOutSlug(null);
      });

      rzp.open();
    } catch (err: any) {
      setBanner({
        type: 'error',
        message: err?.message || 'Unable to initiate checkout. Please try again.',
      });
      setCheckingOutSlug(null);
    }
  };

  const content = (
    <div className="max-w-5xl mx-auto py-4 sm:py-8">
      <SEO
        title="Pricing & Plans"
        description="Transparent pricing for ATS-friendly resumes, AI ATS critique, and premium templates."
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
          Start free and unlock unlimited resumes, Pro templates, and higher AI ATS &amp; import
          quotas anytime.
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
        <div
          role="status"
          className={`mt-6 max-w-2xl mx-auto px-4 py-3 rounded-control border text-sm font-medium ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : banner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-sky-50 border-sky-200 text-sky-800'
          }`}
        >
          {banner.message}
        </div>
      )}

      {/* Controls: Billing Cycle + Gateway/Currency Switcher */}
      {billingEnabled && (
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          {/* Monthly / Yearly Toggle */}
          <div className="inline-flex items-center p-1 bg-surface border border-border-ui rounded-control">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-2 rounded-control text-sm font-semibold transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-control text-sm font-semibold transition-colors ${
                billingCycle === 'yearly'
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Yearly
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                  billingCycle === 'yearly'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                Save ~25%
              </span>
            </button>
          </div>

          {/* Gateway / Currency Switcher when both Stripe and Razorpay are active */}
          {bothAvailable && (
            <div className="inline-flex items-center p-1 bg-surface border border-border-ui rounded-control">
              <button
                type="button"
                onClick={() => setSelectedProvider('stripe')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control text-xs sm:text-sm font-semibold transition-colors ${
                  selectedProvider === 'stripe'
                    ? 'bg-slate-900 text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                Stripe (USD)
              </button>
              <button
                type="button"
                onClick={() => setSelectedProvider('razorpay')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control text-xs sm:text-sm font-semibold transition-colors ${
                  selectedProvider === 'razorpay'
                    ? 'bg-slate-900 text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <IndianRupee className="w-3.5 h-3.5" />
                Razorpay (INR / UPI)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Disabled billing state */}
      {!configLoading && !billingEnabled && (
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
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isFree = plan.slug === 'free';
            const hasActiveSubForPlan =
              Boolean(
                subSummary?.subscription &&
                  ['active', 'trialing'].includes(subSummary.subscription.status)
              ) && subSummary?.subscription?.planId === plan.slug;
            const isCurrentPlan =
              isAuthenticated && (activeTier === plan.slug || hasActiveSubForPlan);
            const isHighlighted = plan.slug === 'pro';
            const pricing = getPlanDisplayPrice(plan, billingCycle, selectedProvider);
            const isLoadingThis = checkingOutSlug === plan.slug;

            return (
              <div
                key={plan.id}
                className={`relative bg-surface rounded-card p-6 flex flex-col transition-shadow ${
                  isHighlighted
                    ? 'border-2 border-accent shadow-[0_12px_36px_rgba(87,66,206,0.12)]'
                    : 'border border-border-ui'
                }`}
              >
                {isHighlighted && (
                  <span className="absolute -top-3 left-6 px-3 py-0.5 rounded-full bg-accent text-white text-xs font-semibold">
                    Most Popular
                  </span>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-ink">{plan.name}</h2>
                    {plan.description && (
                      <p className="text-xs text-ink-muted mt-1">{plan.description}</p>
                    )}
                  </div>
                  {isCurrentPlan && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                      Current
                    </span>
                  )}
                </div>

                <div className="mt-5 pb-5 border-b border-border-ui">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-ink">
                      {formatMoney(pricing.amount, pricing.currency)}
                    </span>
                    {!isFree && (
                      <span className="text-sm text-ink-muted">
                        / {billingCycle === 'yearly' ? 'year' : 'month'}
                      </span>
                    )}
                  </div>
                  {pricing.monthlyEquivalent && (
                    <p className="text-xs text-emerald-700 font-medium mt-1">
                      Equivalent to {formatMoney(pricing.monthlyEquivalent, pricing.currency)}/mo
                    </p>
                  )}
                  {!isFree && billing?.trialDays ? (
                    <p className="text-xs text-accent font-medium mt-1">
                      Includes {billing.trialDays}-day free trial
                    </p>
                  ) : null}
                </div>

                <ul className="mt-5 space-y-2.5 text-sm text-ink flex-1">
                  {(plan.features || []).map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  {isCurrentPlan ? (
                    <Button
                      variant="secondary"
                      fullWidth
                      onClick={() => navigate('/profile')}
                    >
                      Manage in Account
                    </Button>
                  ) : isFree ? (
                    <Button
                      variant="secondary"
                      fullWidth
                      onClick={() => handleSelectPlan(plan)}
                    >
                      {isAuthenticated ? 'Included in account' : 'Start Free'}
                    </Button>
                  ) : (
                    <Button
                      variant={isHighlighted ? 'primary' : 'secondary'}
                      fullWidth
                      disabled={!billingEnabled || Boolean(checkingOutSlug)}
                      loading={isLoadingThis}
                      onClick={() => handleSelectPlan(plan)}
                    >
                      <span>
                        {isAuthenticated
                          ? `Upgrade with ${selectedProvider === 'razorpay' ? 'Razorpay' : 'Stripe'}`
                          : 'Sign in to Upgrade'}
                      </span>
                      {!isLoadingThis && <ArrowRight className="w-4 h-4 ml-1.5" />}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Security footer */}
      {billingEnabled && (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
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
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="h-16 bg-surface border-b border-border-ui px-4 sm:px-6 lg:px-8 flex items-center justify-between max-w-[1280px] w-full mx-auto">
        <Link to="/" aria-label="ResumeBuildr Home">
          <BrandMark size="md" />
        </Link>
        <div className="flex items-center gap-2.5">
          <Link
            to="/login"
            className="px-4 py-2 rounded-control text-sm font-semibold text-ink hover:bg-canvas"
          >
            Sign in
          </Link>
          <Link
            to="/signup"
            className="px-4 py-2 rounded-control text-sm font-semibold bg-accent text-white hover:opacity-95"
          >
            Get started
          </Link>
        </div>
      </header>
      <main className="flex-1 px-4 sm:px-6 lg:px-8 pb-16">{content}</main>
    </div>
  );
};

export default PricingPage;
