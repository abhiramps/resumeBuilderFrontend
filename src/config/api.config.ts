/**
 * API Configuration
 * Centralized configuration for API endpoints and settings
 */

export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  TIMEOUT: 30000, // 30 seconds

  // API Endpoints
  ENDPOINTS: {
    // Auth
    AUTH: {
      SIGNUP: '/auth/signup',
      SIGNIN: '/auth/signin',
      SIGNOUT: '/auth/signout',
      SESSION: '/auth/session',
      GOOGLE: '/auth/oauth/google',
      GITHUB: '/auth/oauth/github',
      CALLBACK: '/auth/oauth/callback',
      RESET_PASSWORD: '/auth/reset-password',
      VERIFY: '/auth/verify',
      RESEND_VERIFICATION: '/auth/verification/resend',
    },

    // User
    USER: {
      PROFILE: '/users/me',
      UPDATE_PROFILE: '/users/me',
      DELETE_ACCOUNT: '/users/me',
    },

    // Resumes
    RESUMES: {
      LIST: '/resumes',
      CREATE: '/resumes',
      GET: (id: string) => `/resumes/${id}`,
      UPDATE: (id: string) => `/resumes/${id}`,
      DELETE: (id: string) => `/resumes/${id}`,
      DUPLICATE: (id: string) => `/resumes/${id}/duplicate`,

      // Sharing
      SHARE: (id: string) => `/resumes/${id}/share`,
      ANALYTICS: (id: string) => `/resumes/${id}/analytics`,
      PUBLIC: (slug: string) => `/public/${slug}`,

      // Versions
      VERSIONS: (id: string) => `/resumes/${id}/versions`,
      CREATE_VERSION: (id: string) => `/resumes/${id}/versions`,
      GET_VERSION: (id: string, versionId: string) => `/resumes/${id}/versions/${versionId}`,
      RESTORE_VERSION: (id: string, versionId: string) =>
        `/resumes/${id}/versions/${versionId}/restore`,
      COMPARE_VERSIONS: (id: string) => `/resumes/${id}/versions/compare`,

      // Export
      EXPORT: '/resumes/export',
      BULK_EXPORT: '/resumes/bulk-export',

      // Import
      PARSE: '/resumes/parse',
      ATS_ANALYZE: '/resumes/ats-analyze',
      IMPORT: '/resumes/import',
    },

    // Templates (Public)
    TEMPLATES: {
      LIST: '/templates',
      GET: (slug: string) => `/templates/${slug}`,
    },

    // Public App Config
    CONFIG: {
      PUBLIC: '/config/public',
    },

    // Billing (User)
    BILLING: {
      SUBSCRIPTION: '/billing/subscription',
      PAYMENTS: '/billing/payments',
      CHECKOUT: '/billing/checkout',
      STRIPE_CONFIRM: '/billing/stripe/confirm-session',
      RAZORPAY_VERIFY: '/billing/razorpay/verify',
      PORTAL: '/billing/portal',
      CANCEL: '/billing/cancel',
      RESUME: '/billing/resume',
      CHANGE_PLAN: '/billing/change-plan',
    },

    // Admin CMS
    ADMIN: {
      ANALYTICS_OVERVIEW: '/admin/analytics/overview',
      ANALYTICS_TIMESERIES: '/admin/analytics/timeseries',
      ANALYTICS_TEMPLATES: '/admin/analytics/templates',
      TEMPLATES: '/admin/templates',
      TEMPLATE_DETAIL: (id: string) => `/admin/templates/${id}`,
      TEMPLATE_STATUS: (id: string) => `/admin/templates/${id}/status`,
      TEMPLATE_DUPLICATE: (id: string) => `/admin/templates/${id}/duplicate`,
      USERS: '/admin/users',
      USER_DETAIL: (id: string) => `/admin/users/${id}`,
      USER_SUSPEND: (id: string) => `/admin/users/${id}/suspend`,
      USER_REACTIVATE: (id: string) => `/admin/users/${id}/reactivate`,
      RESUMES: '/admin/resumes',
      RESUME_DETAIL: (id: string) => `/admin/resumes/${id}`,
      RESUME_RESTORE: (id: string) => `/admin/resumes/${id}/restore`,
      AUDIT_LOGS: '/admin/audit-logs',
      SETTINGS: '/admin/settings',
      SETTINGS_BULK: '/admin/settings/bulk',
      SETTING_DETAIL: (key: string) => `/admin/settings/${key}`,
      PLANS: '/admin/plans',
      PLAN_DETAIL: (id: string) => `/admin/plans/${id}`,
      PLAN_SYNC_GATEWAY: (id: string) => `/admin/plans/${id}/sync-gateway`,
      BILLING_OVERVIEW: '/admin/billing/overview',
      BILLING_GATEWAYS_STATUS: '/admin/billing/gateways/status',
      BILLING_GATEWAYS_UPDATE: '/admin/billing/gateways',
      BILLING_GATEWAY_TEST: (provider: string) => `/admin/billing/gateways/${provider}/test`,
      BILLING_SUBSCRIPTIONS: '/admin/billing/subscriptions',
      BILLING_SUBSCRIPTION_CANCEL: (id: string) => `/admin/billing/subscriptions/${id}/cancel`,
      BILLING_SUBSCRIPTION_SYNC: (id: string) => `/admin/billing/subscriptions/${id}/sync`,
      BILLING_PAYMENTS: '/admin/billing/payments',
      BILLING_PAYMENT_REFUND: (id: string) => `/admin/billing/payments/${id}/refund`,
      BILLING_WEBHOOKS: '/admin/billing/webhooks',
      BILLING_WEBHOOK_RETRY: (id: string) => `/admin/billing/webhooks/${id}/retry`,
    },
  },
} as const;

// Token storage keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER: 'user',
} as const;
