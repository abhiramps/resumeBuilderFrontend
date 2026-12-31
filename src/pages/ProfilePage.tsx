/**
 * Profile / Account Settings Page
 * Matches Web-Profile & Mobile-Profile with explicit account-only clarity
 * and a dedicated confirmation modal for permanent account deletion.
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { authService } from '../services/auth.service';
import { AppShell } from '../components/Layout/AppShell';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { Modal } from '../components/UI/Modal';
import { InlineAlert } from '../components/UI/InlineAlert';
import { presentError } from '../utils/errorMessages';
import { useReplayTutorial } from '../components/Tutorial';
import { SEO } from '../components/common/SEO';
import {
  useBillingPortal,
  useCancelSubscription,
  useResumeSubscription,
  useUserSubscription,
} from '../hooks/useBilling';
import { usePublicConfig } from '../hooks/useTemplates';
import { formatLimitValue } from '../utils/planFormatting';
import { Check, CreditCard, Crown, ExternalLink } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, refreshAuth } = useAuth();
  const { resumes, listResumes } = useResumeBackend();
  const { replayTutorial } = useReplayTutorial();

  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showCancelSubModal, setShowCancelSubModal] = useState(false);
  const [cancelSubError, setCancelSubError] = useState<string | null>(null);
  const [billingFeedback, setBillingFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const { data: publicConfig } = usePublicConfig();
  const {
    data: subSummary,
    isLoading: subLoading,
    isError: subError,
    error: subErrorObj,
    refetch: refetchSub,
  } = useUserSubscription(true);
  const portalMutation = useBillingPortal();
  const cancelSubMutation = useCancelSubscription();
  const resumeSubMutation = useResumeSubscription();

  const billingEnabled = Boolean(publicConfig?.billing?.enabled);
  const showBillingCard =
    billingEnabled ||
    Boolean(subSummary?.subscription) ||
    (subSummary?.recentPayments?.length || 0) > 0 ||
    (user?.subscriptionTier && user.subscriptionTier !== 'free');

  useEffect(() => {
    setFormData({
      fullName: user?.fullName || '',
      email: user?.email || '',
    });
  }, [user?.fullName, user?.email]);

  const handleChange =
    (field: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({
        ...prev,
        [field]: e.target.value,
      }));
      if (saveMessage) setSaveMessage(null);
      if (saveError) setSaveError(null);
    };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formData.fullName.trim();
    if (!trimmedName) {
      setSaveError('Full name cannot be empty.');
      return;
    }
    setIsSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      await authService.updateProfile({ fullName: trimmedName });
      await refreshAuth().catch(() => {});
      setSaveMessage('Account details saved.');
    } catch (err: unknown) {
      console.error('Failed to update profile:', err);
      setSaveError(
        presentError(err, { fallbackMessage: 'Failed to save account details. Please try again.' })
          .message
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const handleConfirmDeleteAccount = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await authService.deleteAccount();
      await logout({ localOnly: true }).catch(() => {});
      navigate('/login');
    } catch (err: unknown) {
      console.error('Failed to delete account:', err);
      setDeleteError(
        presentError(err, { fallbackMessage: 'Failed to delete account. Please try again.' })
          .message
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell activeNav="profile">
      <SEO title="Account settings" noindex />

      <div className="max-w-[540px] mx-auto pt-2 sm:pt-6">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
          Account settings
        </h1>
        <p className="text-[14px] sm:text-[15px] text-ink-muted mt-1.5">
          Changes here only affect your account.
        </p>

        <form onSubmit={handleSave} className="mt-7 space-y-5">
          <Input
            id="fullName"
            label="Full name"
            type="text"
            value={formData.fullName}
            onChange={handleChange('fullName')}
            placeholder="Your full name"
          />

          <Input
            id="email"
            label="Email address"
            type="email"
            value={formData.email}
            readOnly
            disabled
            helperText="Managed by your sign-in provider."
            placeholder="you@example.com"
          />

          {saveError && (
            <InlineAlert variant="error" message={saveError} onDismiss={() => setSaveError(null)} />
          )}

          {saveMessage && (
            <div className="flex items-center gap-2 text-[13px] font-medium text-success bg-success-soft px-3.5 py-2.5 rounded-control">
              <Check className="w-4 h-4 flex-shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}

          <div className="pt-3 space-y-3">
            <Button type="submit" variant="primary" fullWidth loading={isSaving}>
              Save changes
            </Button>

            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={async () => {
                  replayTutorial();
                  let list = resumes;
                  if (list.length === 0) {
                    try {
                      await listResumes({ limit: 5 });
                    } catch {
                      // Fall back to dashboard tour
                    }
                    list = resumes;
                  }
                  if (list.length > 0) {
                    const latest = [...list].sort(
                      (a, b) =>
                        new Date(b.updatedAt || b.createdAt).getTime() -
                        new Date(a.updatedAt || a.createdAt).getTime()
                    )[0];
                    navigate(`/editor/${latest.id}?tab=edit&tour=1`);
                  } else {
                    navigate('/dashboard?tour=1');
                  }
                }}
              >
                Replay tour
              </Button>
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={handleSignOut}
              >
                Sign out
              </Button>
            </div>
          </div>
        </form>

        {/* Subscription & Billing Section */}
        {showBillingCard && (
          <section className="mt-10 pt-8 border-t border-border-ui space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[20px] font-bold text-ink flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-accent flex-shrink-0" />
                  Plan &amp; Billing
                </h2>
                <p className="text-[13px] text-ink-muted mt-0.5">
                  Manage your subscription tier, renewal, and payment receipts.
                </p>
              </div>
              {billingEnabled && (
                <Button
                  variant="soft"
                  size="sm"
                  className="flex-shrink-0 whitespace-nowrap"
                  onClick={() => navigate('/pricing')}
                >
                  <Crown className="w-3.5 h-3.5 mr-1.5" />
                  {subSummary?.effectiveTier === 'free' ? 'Upgrade' : 'View Plans'}
                </Button>
              )}
            </div>

            {billingFeedback && (
              <InlineAlert
                variant={billingFeedback.type}
                message={billingFeedback.message}
                onDismiss={() => setBillingFeedback(null)}
              />
            )}

            <div className="bg-surface border border-border-ui rounded-card p-5 space-y-4">
              {subLoading ? (
                <p className="text-sm text-ink-muted">Loading subscription details...</p>
              ) : subError ? (
                <InlineAlert
                  variant="error"
                  title="Could not load subscription details"
                  message={presentError(subErrorObj).message}
                  action={{
                    label: 'Try again',
                    icon: 'retry',
                    onClick: () => void refetchSub(),
                  }}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-wider font-semibold text-ink-muted">
                        Current Plan
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-lg font-bold text-ink capitalize">
                          {subSummary?.effectiveTier || user?.subscriptionTier || 'Free'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            subSummary?.status === 'active' || subSummary?.status === 'trialing'
                              ? 'bg-success-soft text-success'
                              : subSummary?.status === 'past_due'
                                ? 'bg-warning-soft text-warning'
                                : 'bg-canvas text-ink-muted'
                          }`}
                        >
                          {subSummary?.subscription?.cancelAtPeriodEnd
                            ? 'Cancels at period end'
                            : subSummary?.status || 'active'}
                        </span>
                      </div>
                    </div>

                    {subSummary?.subscription && (
                      <div className="text-left sm:text-right text-xs text-ink-muted">
                        <p className="capitalize">
                          Gateway:{' '}
                          <span className="font-semibold text-ink">
                            {subSummary.subscription.provider}
                          </span>
                        </p>
                        {subSummary.subscription.currentPeriodEnd && (
                          <p className="mt-0.5">
                            {subSummary.subscription.cancelAtPeriodEnd ? 'Access until' : 'Renews'}:{' '}
                            <span className="font-semibold text-ink">
                              {new Date(
                                subSummary.subscription.currentPeriodEnd
                              ).toLocaleDateString()}
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Included Plan Quotas */}
                  {subSummary?.limits && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-border-ui">
                      <div className="rounded-control bg-canvas border border-border-ui/80 px-3 py-2">
                        <p className="text-[11px] text-ink-muted">Resumes</p>
                        <p className="text-xs font-bold text-ink mt-0.5">
                          {formatLimitValue(subSummary.limits.maxResumes)}
                        </p>
                      </div>
                      <div className="rounded-control bg-canvas border border-border-ui/80 px-3 py-2">
                        <p className="text-[11px] text-ink-muted">AI Imports</p>
                        <p className="text-xs font-bold text-ink mt-0.5">
                          {formatLimitValue(subSummary.limits.aiImports, ' / mo')}
                        </p>
                      </div>
                      <div className="rounded-control bg-canvas border border-border-ui/80 px-3 py-2">
                        <p className="text-[11px] text-ink-muted">AI ATS Checks</p>
                        <p className="text-xs font-bold text-ink mt-0.5">
                          {formatLimitValue(subSummary.limits.aiAtsChecks, ' / mo')}
                        </p>
                      </div>
                      <div className="rounded-control bg-canvas border border-border-ui/80 px-3 py-2">
                        <p className="text-[11px] text-ink-muted">Templates</p>
                        <p className="text-xs font-bold text-ink mt-0.5">
                          {subSummary.limits.premiumTemplates ? 'All Free & Pro' : 'Free ATS set'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2.5 pt-2 border-t border-border-ui">
                    {subSummary?.hasStripePortal && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={portalMutation.isPending}
                        onClick={async () => {
                          setBillingFeedback(null);
                          try {
                            const { url } = await portalMutation.mutateAsync();
                            window.location.href = url;
                          } catch (err: unknown) {
                            setBillingFeedback({
                              type: 'error',
                              message: presentError(err, {
                                fallbackMessage: 'Unable to open Stripe billing portal.',
                              }).message,
                            });
                          }
                        }}
                      >
                        <span>Manage in Stripe Portal</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    )}

                    {subSummary?.subscription &&
                      subSummary.subscription.cancelAtPeriodEnd &&
                      subSummary.subscription.provider === 'stripe' && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          loading={resumeSubMutation.isPending}
                          onClick={async () => {
                            setBillingFeedback(null);
                            try {
                              await resumeSubMutation.mutateAsync();
                              setBillingFeedback({
                                type: 'success',
                                message: 'Your subscription has been resumed.',
                              });
                            } catch (err: unknown) {
                              setBillingFeedback({
                                type: 'error',
                                message: presentError(err, {
                                  fallbackMessage: 'Failed to resume subscription.',
                                }).message,
                              });
                            }
                          }}
                        >
                          Resume Subscription
                        </Button>
                      )}

                    {subSummary?.subscription &&
                      !subSummary.subscription.cancelAtPeriodEnd &&
                      ['active', 'trialing', 'past_due'].includes(subSummary.subscription.status) && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setShowCancelSubModal(true)}
                        >
                          Cancel Subscription
                        </Button>
                      )}
                  </div>

                  {/* Recent Payments */}
                  {subSummary && subSummary.recentPayments.length > 0 && (
                    <div className="pt-3 border-t border-border-ui">
                      <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2">
                        Recent Payments
                      </p>
                      <div className="divide-y divide-border-ui text-sm">
                        {subSummary.recentPayments.slice(0, 5).map((p) => (
                          <div
                            key={p.id}
                            className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-ink">
                                {p.currency} {p.amount.toFixed(2)}
                              </span>
                              <span className="text-xs text-ink-muted ml-2 capitalize">
                                {p.provider} · {new Date(p.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-xs capitalize px-2 py-0.5 rounded bg-canvas text-ink-muted">
                                {p.status.replace('_', ' ')}
                              </span>
                              {p.invoiceUrl && (
                                <a
                                  href={p.invoiceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center min-h-[32px] px-1 text-xs font-semibold text-accent hover:underline"
                                >
                                  Receipt
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* Danger Zone (always placed at the bottom of Account Settings) */}
        <div className="mt-10 pt-6 border-t border-border-ui">
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('');
              setDeleteError(null);
              setShowDeleteModal(true);
            }}
            className="inline-flex items-center min-h-[40px] px-1 text-[14px] font-semibold text-danger hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger rounded-control"
          >
            Delete account…
          </button>
        </div>
      </div>

      {/* Cancel Subscription Confirmation Modal */}
      <Modal
        isOpen={showCancelSubModal}
        onClose={() => {
          if (!cancelSubMutation.isPending) {
            setShowCancelSubModal(false);
            setCancelSubError(null);
          }
        }}
        disableClose={cancelSubMutation.isPending}
        title="Cancel subscription?"
        size="sm"
      >
        <div className="space-y-4">
          {cancelSubError && (
            <InlineAlert
              variant="error"
              message={cancelSubError}
              onDismiss={() => setCancelSubError(null)}
            />
          )}
          <p className="text-[14px] text-ink-muted leading-relaxed">
            Your subscription will stop renewing automatically. You will retain access to your
            current plan until the end of the active billing period.
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setShowCancelSubModal(false);
                setCancelSubError(null);
              }}
              disabled={cancelSubMutation.isPending}
            >
              Keep plan
            </Button>
            <Button
              variant="danger"
              loading={cancelSubMutation.isPending}
              onClick={async () => {
                setCancelSubError(null);
                setBillingFeedback(null);
                try {
                  await cancelSubMutation.mutateAsync();
                  setShowCancelSubModal(false);
                  setBillingFeedback({
                    type: 'success',
                    message: 'Your subscription has been scheduled for cancellation.',
                  });
                } catch (err: unknown) {
                  setCancelSubError(
                    presentError(err, { fallbackMessage: 'Unable to cancel subscription.' }).message
                  );
                }
              }}
            >
              Confirm cancellation
            </Button>
          </div>
        </div>
      </Modal>

      {/* Separate Delete Account Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          if (!isDeleting) {
            setShowDeleteModal(false);
            setDeleteError(null);
            setDeleteConfirmText('');
          }
        }}
        disableClose={isDeleting}
        title="Delete your account permanently"
        size="sm"
      >
        <div className="space-y-4">
          {deleteError && (
            <InlineAlert variant="error" message={deleteError} onDismiss={() => setDeleteError(null)} />
          )}
          <p className="text-[14px] text-ink-muted leading-relaxed">
            Deleting your account permanently removes your profile, all saved resumes,
            version history, and shared links. This action cannot be undone.
          </p>

          <Input
            label='Type "DELETE" to confirm'
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="DELETE"
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteModal(false);
                setDeleteError(null);
                setDeleteConfirmText('');
              }}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmDeleteAccount}
              disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
              loading={isDeleting}
            >
              Delete account
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
};
