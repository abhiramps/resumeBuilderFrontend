import { AppApiError, extractFieldErrors, normalizeError } from './apiError';

export type PresentedErrorSeverity = 'error' | 'warning' | 'info';

export interface PresentedErrorAction {
  label: string;
  kind: 'upgrade' | 'retry' | 'manage_billing' | 'login' | 'paste_text';
  to?: string;
}

export interface PresentedError {
  title: string;
  message: string;
  code: string;
  status: number;
  severity: PresentedErrorSeverity;
  retryable: boolean;
  isUpgradeRequired: boolean;
  fieldErrors: Record<string, string>;
  action?: PresentedErrorAction;
  error: AppApiError;
}

function formatPlanName(plan?: string): string {
  if (!plan || plan === 'current') return 'current';
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

function formatResetDate(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export interface PresentErrorOptions {
  billingEnabled?: boolean;
  fallbackMessage?: string;
}

export interface ResumeFieldTarget {
  sectionTarget: string;
  field?: string;
  label: string;
}

const RESUME_FIELD_LABELS: Record<string, string> = {
  linkedin: 'LinkedIn URL',
  github: 'GitHub URL',
  githuburl: 'Project GitHub URL',
  portfolio: 'Portfolio URL',
  website: 'Website URL',
  liveurl: 'Project live URL',
  email: 'Email address',
  fullname: 'Full name',
  phone: 'Phone number',
  location: 'Location',
  summary: 'Professional summary',
  credentialid: 'Credential ID',
};

function labelFromFieldPath(fieldPath: string): string {
  const cleaned = fieldPath.replace(/\[\d+\]/g, '');
  const parts = cleaned
    .split('.')
    .filter((p) => p && p.toLowerCase() !== 'content' && p.toLowerCase() !== 'personalinfo' && !/^\d+$/.test(p));
  const leaf = parts[parts.length - 1] || cleaned;
  const lowerLeaf = leaf.toLowerCase();

  if (lowerLeaf === 'url') {
    const parent = (parts[parts.length - 2] || '').toLowerCase();
    if (parent === 'certifications') return 'Credential URL';
    if (parent === 'projects') return 'Project URL';
    return 'URL';
  }

  if (RESUME_FIELD_LABELS[lowerLeaf]) {
    return RESUME_FIELD_LABELS[lowerLeaf];
  }

  const spaced = leaf
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : fieldPath;
}

/**
 * Turn raw Joi/backend validation strings (e.g. "Content.personalInfo.linkedin must be a valid uri")
 * into clear, human-readable text while leaving already-friendly messages intact.
 */
export function humanizeValidationMessage(rawMessage: string, fieldPath?: string): string {
  const trimmed = (rawMessage || '').trim();
  if (!trimmed) return '';

  let msg = trimmed.replace(/^"?((?:content|personalInfo)(?:\.[a-zA-Z0-9_\[\]-]+)+)"?\s+/i, (_m, path: string) => {
    return `${labelFromFieldPath(fieldPath || path)} `;
  });

  msg = msg
    .replace(
      /must be a valid uri with a scheme matching.*$/i,
      'must be a valid URL starting with http:// or https://'
    )
    .replace(/must be a valid uri$/i, 'must be a valid URL starting with http:// or https://');

  return msg.charAt(0).toUpperCase() + msg.slice(1);
}

/**
 * Map a backend validation field path (e.g. "content.personalInfo.linkedin")
 * to an editor section + optional field key so the UI can jump straight to it.
 */
export function resolveResumeFieldTarget(fieldPath: string): ResumeFieldTarget | null {
  if (!fieldPath) return null;
  const normalized = fieldPath
    .replace(/\[\d+\]/g, '')
    .replace(/^content\./i, '')
    .trim();
  const segments = normalized.split('.').filter((s) => s && !/^\d+$/.test(s));
  if (segments.length === 0) return null;

  const root = segments[0].toLowerCase();
  const leaf = segments[segments.length - 1];
  const lowerLeaf = leaf?.toLowerCase();

  if (root === 'personalinfo') {
    const fieldMap: Record<string, { field: string; label: string }> = {
      fullname: { field: 'fullName', label: 'Full name' },
      title: { field: 'title', label: 'Professional title' },
      email: { field: 'email', label: 'Email' },
      phone: { field: 'phone', label: 'Phone number' },
      location: { field: 'location', label: 'Location' },
      linkedin: { field: 'linkedin', label: 'LinkedIn URL' },
      github: { field: 'github', label: 'GitHub URL' },
      portfolio: { field: 'portfolio', label: 'Portfolio URL' },
      website: { field: 'portfolio', label: 'Portfolio URL' },
    };
    const matched = lowerLeaf ? fieldMap[lowerLeaf] : undefined;
    return {
      sectionTarget: 'personal-info',
      field: matched?.field,
      label: matched?.label || 'Personal details',
    };
  }

  switch (root) {
    case 'summary':
      return { sectionTarget: 'summary', label: 'Professional Summary' };
    case 'experience':
      return { sectionTarget: 'experience', label: 'Work Experience' };
    case 'education':
      return { sectionTarget: 'education', label: 'Education' };
    case 'skills':
      return { sectionTarget: 'skills', label: 'Skills' };
    case 'projects':
      return { sectionTarget: 'projects', label: 'Projects' };
    case 'certifications':
      return { sectionTarget: 'certifications', label: 'Certifications' };
    case 'additionalinfo':
      return { sectionTarget: 'additional-info', label: 'Additional Information' };
    case 'layout':
      return { sectionTarget: 'design', label: 'Design' };
    default:
      return null;
  }
}

/**
 * Translate any API or runtime error into a clear, user-friendly presentation
 * with a consistent title, message, severity, field errors, and recovery CTA.
 */
export function presentError(err: unknown, options: PresentErrorOptions = {}): PresentedError {
  const { billingEnabled = true, fallbackMessage } = options;
  const apiErr = normalizeError(err, fallbackMessage);
  const details = apiErr.details;
  const rawFieldErrors = extractFieldErrors(apiErr);
  const fieldErrors: Record<string, string> = {};
  for (const [field, msg] of Object.entries(rawFieldErrors)) {
    fieldErrors[field] = humanizeValidationMessage(msg, field);
  }

  const base = (
    overrides: Partial<Omit<PresentedError, 'code' | 'status' | 'fieldErrors' | 'error'>>
  ): PresentedError => ({
    title: 'Something went wrong',
    message: apiErr.message || fallbackMessage || 'An unexpected error occurred. Please try again.',
    severity: 'error',
    retryable: false,
    isUpgradeRequired: apiErr.isUpgradeRequired,
    ...overrides,
    code: apiErr.code,
    status: apiErr.status,
    fieldErrors,
    error: apiErr,
  });

  switch (apiErr.code) {
    case 'RESUME_LIMIT_REACHED': {
      const limit = details?.limit;
      const used = details?.used;
      const planLabel = formatPlanName(details?.plan);
      const usageText =
        typeof limit === 'number'
          ? `You've used ${typeof used === 'number' ? `${used} of ${limit}` : `all ${limit}`} ${
              limit === 1 ? 'resume' : 'resumes'
            } included in your ${planLabel} plan.`
          : 'You have reached the resume limit for your current plan.';
      const guidance = billingEnabled
        ? 'Delete an older resume or upgrade your plan for more slots.'
        : 'Delete an older resume to free up a slot.';
      return base({
        title: 'Resume limit reached',
        message: `${usageText} ${guidance}`,
        severity: 'warning',
        isUpgradeRequired: true,
        action: billingEnabled
          ? { label: 'Upgrade Plan', kind: 'upgrade', to: details?.upgradeUrl || '/pricing' }
          : undefined,
      });
    }

    case 'AI_QUOTA_EXCEEDED': {
      const limit = details?.limit ?? details?.quota?.limit;
      const resetLabel = formatResetDate(details?.resetsAt);
      const resetNote = resetLabel ? ` Quota resets on ${resetLabel}.` : '';
      const baseText =
        typeof limit === 'number'
          ? `You've used all ${limit} AI checks included for this month.${resetNote}`
          : `You've reached your monthly AI check limit.${resetNote}`;
      const guidance = billingEnabled
        ? ' Rule-based checks still update live, or upgrade for higher monthly AI limits.'
        : ' Rule-based checks still update live.';
      return base({
        title: 'Monthly AI limit reached',
        message: `${baseText}${guidance}`,
        severity: 'warning',
        isUpgradeRequired: true,
        action: billingEnabled
          ? { label: 'Upgrade Plan', kind: 'upgrade', to: details?.upgradeUrl || '/pricing' }
          : undefined,
      });
    }

    case 'PREMIUM_TEMPLATE_REQUIRED': {
      return base({
        title: 'Pro template',
        message: billingEnabled
          ? 'This template is included with our paid plans. Upgrade to unlock all Pro templates.'
          : 'This template requires a paid plan.',
        severity: 'warning',
        isUpgradeRequired: true,
        action: billingEnabled
          ? { label: 'Upgrade Plan', kind: 'upgrade', to: details?.upgradeUrl || '/pricing' }
          : undefined,
      });
    }

    case 'ACCOUNT_SUSPENDED':
      return base({
        title: 'Account suspended',
        message:
          'Your account is currently suspended. Please contact support if you believe this is a mistake.',
        severity: 'error',
      });

    case 'AUTH_REQUIRED':
    case 'TOKEN_EXPIRED':
      return base({
        title: 'Session expired',
        message: 'Your session has expired. Please sign in again to continue.',
        severity: 'warning',
        action: { label: 'Sign In', kind: 'login', to: '/login' },
      });

    case 'AUTH_INVALID_CREDENTIALS':
      return base({
        title: 'Sign-in failed',
        message: apiErr.message || 'Incorrect email or password.',
      });

    case 'AUTH_USER_EXISTS':
      return base({
        title: 'Account already exists',
        message: 'An account with this email already exists. Try signing in instead.',
        action: { label: 'Sign In', kind: 'login', to: '/login' },
      });

    case 'EMAIL_NOT_CONFIRMED':
      return base({
        title: 'Email not verified',
        message: 'Please check your inbox and verify your email address before signing in.',
        severity: 'warning',
      });

    case 'OTP_EXPIRED':
      return base({
        title: 'Verification link expired',
        message:
          'This verification link has expired or was already used. Request a new verification email below.',
        severity: 'warning',
      });

    case 'INVALID_VERIFICATION_TOKEN':
      return base({
        title: 'Invalid verification link',
        message: 'This verification link is invalid. Request a new verification email below.',
        severity: 'error',
      });

    case 'SIGNUPS_DISABLED':
      return base({
        title: 'Registrations paused',
        message: 'New account registrations are temporarily paused. Please try again later.',
        severity: 'warning',
      });

    case 'SCANNED_PDF_DETECTED':
      return base({
        title: 'Scanned PDF detected',
        message:
          'This PDF looks like a scanned image without selectable text. Upload a text-based PDF/DOCX or switch to Paste Text.',
        severity: 'warning',
        action: { label: 'Switch to Paste Text', kind: 'paste_text' },
      });

    case 'FILE_TOO_LARGE':
    case 'TEXT_TOO_LARGE':
    case 'PAYLOAD_TOO_LARGE':
      return base({
        title: 'File too large',
        message:
          'This file exceeds the 5 MB limit. Try compressing the file or pasting your resume text instead.',
        severity: 'warning',
      });

    case 'INVALID_PDF_FILE':
    case 'PDF_EXTRACTION_FAILED':
      return base({
        title: 'Could not read PDF',
        message:
          apiErr.message ||
          'This PDF may be password-protected or corrupted. Try exporting a fresh PDF or pasting your text.',
      });

    case 'INVALID_DOCX_FILE':
    case 'DOCX_EXTRACTION_FAILED':
    case 'LEGACY_DOC_UNSUPPORTED':
    case 'UNSUPPORTED_FILE_FORMAT':
      return base({
        title: 'Unsupported file',
        message: apiErr.message,
      });

    case 'PDF_GENERATION_TIMEOUT':
      return base({
        title: 'PDF export timed out',
        message:
          'Generating your PDF took longer than expected. Please try again or use Print / Save as PDF.',
        severity: 'warning',
        retryable: true,
        action: { label: 'Try Again', kind: 'retry' },
      });

    case 'PDF_SERVICE_UNAVAILABLE':
    case 'PDF_GENERATION_FAILED':
      return base({
        title: 'PDF export failed',
        message:
          apiErr.message ||
          'Unable to generate your PDF right now. Try again or use Print / Save as PDF.',
        retryable: true,
        action: { label: 'Try Again', kind: 'retry' },
      });

    case 'AI_TIMEOUT':
      return base({
        title: 'AI request timed out',
        message: 'The AI service took too long to respond. Please try again in a moment.',
        severity: 'warning',
        retryable: true,
        action: { label: 'Retry', kind: 'retry' },
      });

    case 'AI_UNAVAILABLE':
      return base({
        title: 'AI temporarily unavailable',
        message:
          apiErr.message ||
          'AI analysis is temporarily unavailable. Please try again in a moment.',
        severity: 'warning',
        retryable: true,
        action: { label: 'Retry', kind: 'retry' },
      });

    case 'ALREADY_SUBSCRIBED':
      return base({
        title: 'Active subscription found',
        message:
          apiErr.message ||
          'You already have an active subscription. Manage or change your plan from your Account page.',
        severity: 'info',
        action: { label: 'Manage Subscription', kind: 'manage_billing', to: details?.manageUrl || '/profile' },
      });

    case 'BILLING_DISABLED':
    case 'GATEWAY_DISABLED':
    case 'GATEWAY_NOT_CONFIGURED':
    case 'STRIPE_NOT_CONFIGURED':
    case 'RAZORPAY_NOT_CONFIGURED':
      return base({
        title: 'Payment method unavailable',
        message:
          apiErr.message ||
          'This payment option is currently unavailable. Please try another method or try again later.',
        severity: 'warning',
      });

    case 'PAYMENT_DECLINED':
      return base({
        title: 'Payment declined',
        message: apiErr.message || 'Your card was declined. Please check your details or try another card.',
      });

    case 'RATE_LIMITED':
    case 'GATEWAY_RATE_LIMITED': {
      const waitNote =
        apiErr.retryAfter && apiErr.retryAfter > 0
          ? ` Please wait about ${apiErr.retryAfter} seconds and try again.`
          : ' Please wait a moment and try again.';
      return base({
        title: 'Too many requests',
        message: `You're making requests a bit too quickly.${waitNote}`,
        severity: 'warning',
        retryable: true,
      });
    }

    case 'REQUEST_TIMEOUT':
      return base({
        title: 'Request timed out',
        message: 'The server took too long to respond. Please check your connection and try again.',
        severity: 'warning',
        retryable: true,
        action: { label: 'Retry', kind: 'retry' },
      });

    case 'NETWORK_ERROR':
      return base({
        title: 'Connection problem',
        message: 'Unable to connect to the server. Please check your internet connection and try again.',
        severity: 'warning',
        retryable: true,
        action: { label: 'Retry', kind: 'retry' },
      });

    case 'VALIDATION_ERROR': {
      const firstFieldEntry = Object.entries(fieldErrors)[0];
      const humanizedMessage =
        humanizeValidationMessage(apiErr.message, firstFieldEntry?.[0]) ||
        firstFieldEntry?.[1] ||
        'Please review the highlighted fields and try again.';
      return base({
        title: 'Check your input',
        message: humanizedMessage,
      });
    }

    case 'RESUME_NOT_FOUND':
      return base({
        title: 'Resume not found',
        message: 'This resume could not be found. It may have been deleted.',
      });

    case 'PUBLIC_RESUME_NOT_FOUND':
      return base({
        title: 'Resume unavailable',
        message: 'This shared resume link may have been revoked, set to private, or no longer exists.',
      });

    case 'INTERNAL_SERVER_ERROR':
      return base({
        title: 'Server error',
        message: 'Something went wrong on our end. Please try again in a moment.',
        retryable: true,
        action: { label: 'Retry', kind: 'retry' },
      });

    default: {
      // Handle raw Supabase password/auth messages gracefully if present
      const lower = (apiErr.message || '').toLowerCase();
      if (lower.includes('new password should be different')) {
        return base({
          title: 'Choose a different password',
          message: 'Your new password must be different from your previous password.',
        });
      }
      if (lower.includes('password should be at least')) {
        return base({
          title: 'Password too short',
          message: apiErr.message,
        });
      }
      const isServerErr = apiErr.status >= 500;
      return base({
        title: isServerErr ? 'Server error' : 'Something went wrong',
        message:
          apiErr.message ||
          fallbackMessage ||
          'An unexpected error occurred. Please try again.',
        retryable: isServerErr || apiErr.status === 0,
        action: isServerErr ? { label: 'Retry', kind: 'retry' } : undefined,
      });
    }
  }
}
