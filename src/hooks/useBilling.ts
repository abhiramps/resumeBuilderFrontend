import { useMutation, useQuery } from '@tanstack/react-query';
import { queryClient } from '../lib/queryClient';
import { billingService, BillingCycle, PaymentProvider } from '../services/billing.service';
import { useAuth } from '../contexts/AuthContext';

export const BILLING_QUERY_KEYS = {
  subscription: ['billing', 'subscription'] as const,
  payments: (page: number) => ['billing', 'payments', page] as const,
};

export function useUserSubscription(enabled = true) {
  const { isAuthenticated } = useAuth();
  return useQuery(
    {
      queryKey: BILLING_QUERY_KEYS.subscription,
      queryFn: () => billingService.getSubscription(),
      enabled: enabled && isAuthenticated,
      staleTime: 30_000,
      retry: 1,
    },
    queryClient
  );
}

export function useUserPayments(page = 1, enabled = true) {
  const { isAuthenticated } = useAuth();
  return useQuery(
    {
      queryKey: BILLING_QUERY_KEYS.payments(page),
      queryFn: () => billingService.getPayments(page),
      enabled: enabled && isAuthenticated,
      staleTime: 30_000,
    },
    queryClient
  );
}

export function useCancelSubscription() {
  const { refreshAuth } = useAuth();
  return useMutation(
    {
      mutationFn: () => billingService.cancelSubscription(),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.subscription });
        await refreshAuth().catch(() => {});
      },
    },
    queryClient
  );
}

export function useResumeSubscription() {
  const { refreshAuth } = useAuth();
  return useMutation(
    {
      mutationFn: () => billingService.resumeSubscription(),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.subscription });
        await refreshAuth().catch(() => {});
      },
    },
    queryClient
  );
}

export function useBillingPortal() {
  return useMutation(
    {
      mutationFn: () => billingService.createBillingPortal(),
    },
    queryClient
  );
}

export function useChangePlan() {
  const { refreshAuth } = useAuth();
  return useMutation(
    {
      mutationFn: (payload: { planSlug: string; billingCycle: BillingCycle }) =>
        billingService.changePlan(payload),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.subscription });
        await refreshAuth().catch(() => {});
      },
    },
    queryClient
  );
}

export function useCreateCheckout() {
  return useMutation(
    {
      mutationFn: (payload: {
        planSlug: string;
        billingCycle: BillingCycle;
        provider: PaymentProvider;
        currency?: string;
      }) => billingService.createCheckout(payload),
    },
    queryClient
  );
}
