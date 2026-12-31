import { apiClient } from '../utils/axios';
import { API_CONFIG } from '../config/api.config';
import type { PublicBillingConfig } from '../types/template.types';

export type PaymentProvider = 'stripe' | 'razorpay';
export type BillingCycle = 'monthly' | 'yearly';

export interface UserSubscriptionRecord {
  id: string;
  planId: string;
  status: string;
  billingCycle: BillingCycle | string | null;
  provider: string;
  providerSubscriptionId: string | null;
  cancelAtPeriodEnd: boolean;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelledAt: string | null;
  trialEnd: string | null;
}

export interface UserPaymentRecord {
  id: string;
  amount: number;
  refundedAmount: number | null;
  currency: string;
  status: string;
  provider: string;
  paymentMethod: string | null;
  description: string | null;
  invoiceUrl: string | null;
  paidAt: string | null;
  refundedAt: string | null;
  createdAt: string;
}

export interface UserSubscriptionSummary {
  tier: string;
  effectiveTier: string;
  status: string;
  expiresAt: string | null;
  trialEndsAt: string | null;
  limits: {
    maxResumes: number;
    maxExportsPerMonth: number;
    aiImports: number;
    aiAtsChecks: number;
    premiumTemplates: boolean;
  };
  hasStripePortal: boolean;
  subscription: UserSubscriptionRecord | null;
  recentPayments: UserPaymentRecord[];
  billing: PublicBillingConfig;
}

export interface StripeCheckoutResponse {
  provider: 'stripe';
  sessionId: string;
  checkoutUrl: string;
}

export interface RazorpayCheckoutResponse {
  provider: 'razorpay';
  subscriptionId: string;
  keyId: string;
  planName: string;
  planSlug: string;
  billingCycle: BillingCycle;
  amount: number;
  currency: string;
  prefill: {
    name?: string | null;
    email: string;
  };
}

export type CheckoutResponse = StripeCheckoutResponse | RazorpayCheckoutResponse;

export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export const billingService = {
  async getSubscription(): Promise<UserSubscriptionSummary> {
    const res = await apiClient.get<UserSubscriptionSummary>(API_CONFIG.ENDPOINTS.BILLING.SUBSCRIPTION);
    return res.data;
  },

  async getPayments(page = 1, limit = 20): Promise<{
    payments: UserPaymentRecord[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await apiClient.get(API_CONFIG.ENDPOINTS.BILLING.PAYMENTS, {
      params: { page, limit },
    });
    return res.data;
  },

  async createCheckout(payload: {
    planSlug: string;
    billingCycle: BillingCycle;
    provider: PaymentProvider;
    currency?: string;
  }): Promise<CheckoutResponse> {
    const res = await apiClient.post<CheckoutResponse>(API_CONFIG.ENDPOINTS.BILLING.CHECKOUT, payload);
    return res.data;
  },

  async confirmStripeSession(sessionId: string): Promise<UserSubscriptionSummary> {
    const res = await apiClient.post<UserSubscriptionSummary>(
      API_CONFIG.ENDPOINTS.BILLING.STRIPE_CONFIRM,
      { sessionId }
    );
    return res.data;
  },

  async verifyRazorpay(payload: RazorpaySuccessPayload): Promise<UserSubscriptionSummary> {
    const res = await apiClient.post<UserSubscriptionSummary>(
      API_CONFIG.ENDPOINTS.BILLING.RAZORPAY_VERIFY,
      payload
    );
    return res.data;
  },

  async createBillingPortal(): Promise<{ url: string }> {
    const res = await apiClient.post<{ url: string }>(API_CONFIG.ENDPOINTS.BILLING.PORTAL);
    return res.data;
  },

  async cancelSubscription(): Promise<UserSubscriptionSummary> {
    const res = await apiClient.post<UserSubscriptionSummary>(API_CONFIG.ENDPOINTS.BILLING.CANCEL, {});
    return res.data;
  },

  async resumeSubscription(): Promise<UserSubscriptionSummary> {
    const res = await apiClient.post<UserSubscriptionSummary>(API_CONFIG.ENDPOINTS.BILLING.RESUME);
    return res.data;
  },

  async changePlan(payload: {
    planSlug: string;
    billingCycle: BillingCycle;
  }): Promise<UserSubscriptionSummary> {
    const res = await apiClient.post<UserSubscriptionSummary>(
      API_CONFIG.ENDPOINTS.BILLING.CHANGE_PLAN,
      payload
    );
    return res.data;
  },
};
