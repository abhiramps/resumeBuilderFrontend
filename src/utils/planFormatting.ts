import type { BillingCycle, PaymentProvider } from '../services/billing.service';
import type { PublicBillingConfig, PublicSubscriptionPlan } from '../types/template.types';

export type SupportedCurrency = 'USD' | 'INR';

export interface NormalizedPlanLimits {
  maxResumes: number;
  maxExportsPerMonth: number;
  aiImports: number;
  aiAtsChecks: number;
  premiumTemplates: boolean;
  isHighlighted?: boolean;
  badgeText?: string;
}

export interface PlanDisplayPrice {
  amount: number;
  currency: string;
  monthlyPrice: number;
  yearlyPrice: number;
  monthlyEquivalent?: number;
  savingsPercent: number;
}

export interface PlanQuotaHighlight {
  key: 'resumes' | 'aiImports' | 'aiAtsChecks' | 'templates';
  label: string;
  value: string;
  emphasized: boolean;
}

export interface PlanComparisonRow {
  label: string;
  hint?: string;
  values: Record<string, string | boolean>;
}

export interface PlanComparisonSection {
  title: string;
  rows: PlanComparisonRow[];
}

export interface PlanLike {
  slug: string;
  name?: string;
  priceMonthly: number;
  priceYearly: number;
  currency?: string;
  regionalPricing?: Record<string, { monthly: number; yearly: number }>;
  limits?: Record<string, unknown>;
}

const DEFAULT_LIMITS_BY_SLUG: Record<string, NormalizedPlanLimits> = {
  free: {
    maxResumes: 5,
    maxExportsPerMonth: 10,
    aiImports: 3,
    aiAtsChecks: 5,
    premiumTemplates: false,
  },
  pro: {
    maxResumes: -1,
    maxExportsPerMonth: -1,
    aiImports: 50,
    aiAtsChecks: 50,
    premiumTemplates: true,
  },
  enterprise: {
    maxResumes: -1,
    maxExportsPerMonth: -1,
    aiImports: -1,
    aiAtsChecks: -1,
    premiumTemplates: true,
  },
};

export function isIndianTimezone(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta';
  } catch {
    return false;
  }
}

export function detectDefaultCurrency(billing?: PublicBillingConfig): SupportedCurrency {
  const stripeAvailable = Boolean(billing?.gateways?.stripe?.available);
  const razorpayAvailable = Boolean(billing?.gateways?.razorpay?.available);

  if (razorpayAvailable && !stripeAvailable) return 'INR';
  if (stripeAvailable && !razorpayAvailable) return 'USD';

  if (isIndianTimezone()) return 'INR';
  if (billing?.defaultProvider === 'razorpay' || billing?.defaultCurrency === 'INR') {
    return 'INR';
  }
  return 'USD';
}

export function resolveProviderForCurrency(
  currency: SupportedCurrency,
  billing?: PublicBillingConfig
): PaymentProvider {
  const stripeAvailable = Boolean(billing?.gateways?.stripe?.available);
  const razorpayAvailable = Boolean(billing?.gateways?.razorpay?.available);

  if (currency === 'INR') {
    return razorpayAvailable ? 'razorpay' : 'stripe';
  }
  return stripeAvailable ? 'stripe' : 'razorpay';
}

export function formatMoney(amount: number, currency: string): string {
  const code = (currency || 'USD').toUpperCase();
  const symbol = code === 'INR' ? '₹' : code === 'EUR' ? '€' : code === 'GBP' ? '£' : '$';
  if (amount === 0) return `${symbol}0`;

  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  const formatted = Number.isInteger(amount)
    ? amount.toLocaleString(locale)
    : amount.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${symbol}${formatted}`;
}

export function calculateYearlySavingsPercent(monthlyPrice: number, yearlyPrice: number): number {
  if (monthlyPrice <= 0 || yearlyPrice <= 0) return 0;
  const annualized = monthlyPrice * 12;
  if (yearlyPrice >= annualized) return 0;
  return Math.round(((annualized - yearlyPrice) / annualized) * 100);
}

export function getPlanDisplayPrice(
  plan: PlanLike,
  cycle: BillingCycle,
  preferredCurrency: SupportedCurrency | string
): PlanDisplayPrice {
  const target = preferredCurrency.toUpperCase();
  const regional = plan.regionalPricing?.[target];

  const hasValidRegional =
    Boolean(regional) &&
    typeof regional?.monthly === 'number' &&
    typeof regional?.yearly === 'number' &&
    (regional.monthly > 0 || regional.yearly > 0 || plan.slug === 'free');

  const currency = hasValidRegional ? target : (plan.currency || 'USD').toUpperCase();
  const monthlyPrice = hasValidRegional ? regional!.monthly : Number(plan.priceMonthly || 0);
  const yearlyPrice = hasValidRegional ? regional!.yearly : Number(plan.priceYearly || 0);
  const amount = cycle === 'yearly' ? yearlyPrice : monthlyPrice;

  const monthlyEquivalent =
    cycle === 'yearly' && amount > 0
      ? currency === 'INR'
        ? Math.round(amount / 12)
        : Number((amount / 12).toFixed(2))
      : undefined;

  return {
    amount,
    currency,
    monthlyPrice,
    yearlyPrice,
    monthlyEquivalent,
    savingsPercent: calculateYearlySavingsPercent(monthlyPrice, yearlyPrice),
  };
}

export function getMaxYearlySavingsPercent(
  plans: PlanLike[],
  preferredCurrency: SupportedCurrency | string
): number {
  let maxSavings = 0;
  for (const plan of plans) {
    if (plan.slug === 'free') continue;
    const { savingsPercent } = getPlanDisplayPrice(plan, 'yearly', preferredCurrency);
    if (savingsPercent > maxSavings) {
      maxSavings = savingsPercent;
    }
  }
  return maxSavings;
}

export function normalizePlanLimits(plan: Pick<PlanLike, 'slug' | 'limits'>): NormalizedPlanLimits {
  const fallback =
    DEFAULT_LIMITS_BY_SLUG[plan.slug.toLowerCase()] || DEFAULT_LIMITS_BY_SLUG.free;
  const raw = (plan.limits && typeof plan.limits === 'object' ? plan.limits : {}) as Record<
    string,
    unknown
  >;

  return {
    maxResumes: typeof raw.maxResumes === 'number' ? raw.maxResumes : fallback.maxResumes,
    maxExportsPerMonth:
      typeof raw.maxExportsPerMonth === 'number'
        ? raw.maxExportsPerMonth
        : fallback.maxExportsPerMonth,
    aiImports: typeof raw.aiImports === 'number' ? raw.aiImports : fallback.aiImports,
    aiAtsChecks: typeof raw.aiAtsChecks === 'number' ? raw.aiAtsChecks : fallback.aiAtsChecks,
    premiumTemplates:
      typeof raw.premiumTemplates === 'boolean'
        ? raw.premiumTemplates
        : fallback.premiumTemplates,
    ...(typeof raw.isHighlighted === 'boolean' ? { isHighlighted: raw.isHighlighted } : {}),
    ...(typeof raw.badgeText === 'string' && raw.badgeText.trim()
      ? { badgeText: raw.badgeText.trim() }
      : {}),
  };
}

export function isPlanHighlighted(
  plan: Pick<PlanLike, 'slug' | 'limits'>,
  allPlans?: Array<Pick<PlanLike, 'slug' | 'limits'>>
): boolean {
  const raw = (plan.limits && typeof plan.limits === 'object' ? plan.limits : {}) as Record<
    string,
    unknown
  >;
  if (typeof raw.isHighlighted === 'boolean') {
    return raw.isHighlighted;
  }

  // Legacy fallback: highlight 'pro' only if no plan has an explicit highlight configured yet
  if (allPlans?.some((p) => {
    const pLimits = (p.limits && typeof p.limits === 'object' ? p.limits : {}) as Record<string, unknown>;
    return typeof pLimits.isHighlighted === 'boolean' && pLimits.isHighlighted;
  })) {
    return false;
  }

  return plan.slug.toLowerCase() === 'pro';
}

export function getPlanBadgeText(plan: Pick<PlanLike, 'slug' | 'limits'>): string {
  const raw = (plan.limits && typeof plan.limits === 'object' ? plan.limits : {}) as Record<
    string,
    unknown
  >;
  if (typeof raw.badgeText === 'string' && raw.badgeText.trim()) {
    return raw.badgeText.trim();
  }
  return 'Most Popular';
}

export function formatLimitValue(value: number, suffix?: string): string {
  if (value === -1) return 'Unlimited';
  const formatted = value.toLocaleString();
  return suffix ? `${formatted}${suffix}` : formatted;
}

export function buildQuotaHighlights(plan: Pick<PlanLike, 'slug' | 'limits'>): PlanQuotaHighlight[] {
  const limits = normalizePlanLimits(plan);
  return [
    {
      key: 'resumes',
      label: 'Resumes',
      value: formatLimitValue(limits.maxResumes),
      emphasized: limits.maxResumes === -1,
    },
    {
      key: 'aiImports',
      label: 'AI Imports',
      value: formatLimitValue(limits.aiImports, ' / mo'),
      emphasized: limits.aiImports === -1 || limits.aiImports >= 25,
    },
    {
      key: 'aiAtsChecks',
      label: 'AI ATS Checks',
      value: formatLimitValue(limits.aiAtsChecks, ' / mo'),
      emphasized: limits.aiAtsChecks === -1 || limits.aiAtsChecks >= 25,
    },
    {
      key: 'templates',
      label: 'Templates',
      value: limits.premiumTemplates ? 'All Free & Pro' : 'Free ATS set',
      emphasized: limits.premiumTemplates,
    },
  ];
}

export function generateBulletsFromLimits(
  limits: NormalizedPlanLimits,
  slug?: string
): string[] {
  const isPaid = slug ? slug.toLowerCase() !== 'free' : limits.premiumTemplates;
  const bullets: string[] = [];

  if (limits.maxResumes === -1) {
    bullets.push('Unlimited resumes & version history');
  } else {
    bullets.push(`Up to ${limits.maxResumes} resumes`);
  }

  bullets.push(
    limits.premiumTemplates
      ? 'All Free & Pro ATS-optimized templates'
      : 'All free ATS-optimized templates'
  );

  if (limits.aiImports === -1) {
    bullets.push('Unlimited AI resume imports (PDF & DOCX)');
  } else if (limits.aiImports > 0) {
    bullets.push(`${limits.aiImports} AI resume imports / month`);
  }

  if (limits.aiAtsChecks === -1) {
    bullets.push('Unlimited AI ATS deep checks & JD match');
  } else if (limits.aiAtsChecks > 0) {
    bullets.push(`${limits.aiAtsChecks} AI ATS deep checks & JD match / month`);
  }

  if (limits.maxExportsPerMonth === -1) {
    bullets.push('Unlimited watermark-free PDF exports');
  } else {
    bullets.push(`Up to ${limits.maxExportsPerMonth} watermark-free PDF exports / month`);
  }

  if (isPaid) {
    bullets.push('Priority email support');
  } else {
    bullets.push('Unlimited instant ATS formatting checks & public share links');
  }

  return bullets;
}

export function buildComparisonSections(
  plans: PublicSubscriptionPlan[]
): PlanComparisonSection[] {
  const limitsBySlug = new Map(plans.map((p) => [p.slug, normalizePlanLimits(p)]));

  const mapPlans = (
    resolver: (plan: PublicSubscriptionPlan, limits: NormalizedPlanLimits) => string | boolean
  ): Record<string, string | boolean> => {
    const values: Record<string, string | boolean> = {};
    for (const plan of plans) {
      values[plan.slug] = resolver(plan, limitsBySlug.get(plan.slug)!);
    }
    return values;
  };

  return [
    {
      title: 'Core Resume Builder',
      rows: [
        {
          label: 'Active resumes',
          values: mapPlans((_p, l) => formatLimitValue(l.maxResumes)),
        },
        {
          label: 'Live A4 visual editor & custom sections',
          values: mapPlans(() => true),
        },
        {
          label: 'Version history snapshots',
          values: mapPlans((p) => (p.slug === 'free' ? 'Up to 20 / resume' : 'Full history')),
        },
      ],
    },
    {
      title: 'AI Career Tools',
      rows: [
        {
          label: 'AI resume import (PDF / DOCX)',
          hint: 'Auto-extracts sections and formatting with AI enhancement',
          values: mapPlans((_p, l) => formatLimitValue(l.aiImports, ' / month')),
        },
        {
          label: 'AI ATS deep critique & JD match',
          hint: 'Role-tailored feedback, keyword gap analysis, and rewrite tips',
          values: mapPlans((_p, l) => formatLimitValue(l.aiAtsChecks, ' / month')),
        },
        {
          label: 'Instant rule-based ATS validator',
          hint: 'Live checks for headings, dates, contact info, and parseability',
          values: mapPlans(() => 'Unlimited'),
        },
      ],
    },
    {
      title: 'Templates & Export',
      rows: [
        {
          label: 'Free ATS-optimized templates',
          values: mapPlans(() => true),
        },
        {
          label: 'Pro & premium templates',
          values: mapPlans((_p, l) => l.premiumTemplates),
        },
        {
          label: 'Watermark-free A4 PDF exports',
          values: mapPlans((_p, l) => formatLimitValue(l.maxExportsPerMonth, ' / month')),
        },
      ],
    },
    {
      title: 'Sharing & Support',
      rows: [
        {
          label: 'Public recruiter share links',
          values: mapPlans(() => true),
        },
        {
          label: 'Priority email support',
          values: mapPlans((p) => p.slug !== 'free'),
        },
      ],
    },
  ];
}
