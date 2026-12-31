import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, UserCheck, UserX, FileText, CreditCard } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { useAuth } from '../../contexts/AuthContext';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { Modal } from '../../components/UI/Modal';
import { Button } from '../../components/UI/Button';
import { NativeSelect } from '../../components/UI/NativeSelect';
import { presentError } from '../../utils/errorMessages';

export const AdminUserDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user: currentAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'user' | 'admin' | 'super_admin'>('user');
  const [subscriptionTier, setSubscriptionTier] = useState('free');
  const [subscriptionStatus, setSubscriptionStatus] = useState('active');
  const [isDirty, setIsDirty] = useState(false);
  const [confirmSuspendModal, setConfirmSuspendModal] = useState(false);
  const [cancelSubTargetId, setCancelSubTargetId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const userQuery = useQuery({
    queryKey: ['admin', 'users', id],
    queryFn: () => adminService.getUser(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (userQuery.data && !isDirty) {
      setFullName(userQuery.data.fullName || '');
      setRole(userQuery.data.role);
      setSubscriptionTier(userQuery.data.subscriptionTier);
      setSubscriptionStatus(userQuery.data.subscriptionStatus);
    }
  }, [userQuery.data, isDirty]);

  const isSuperAdmin = currentAdmin?.role === 'super_admin';

  const updateMutation = useMutation({
    mutationFn: () =>
      adminService.updateUser(id!, {
        fullName,
        subscriptionTier,
        subscriptionStatus,
        ...(isSuperAdmin ? { role } : {}),
      }),
    onSuccess: () => {
      setIsDirty(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setFeedback({ type: 'success', message: 'User profile updated successfully.' });
    },
    onError: (err: unknown) => {
      setFeedback({
        type: 'error',
        message: presentError(err, { fallbackMessage: 'Failed to update user.' }).message,
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (suspend: boolean) =>
      suspend ? adminService.suspendUser(id!) : adminService.reactivateUser(id!),
    onSuccess: (_, suspend) => {
      setConfirmSuspendModal(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setFeedback({
        type: 'success',
        message: suspend ? 'User account suspended.' : 'User account reactivated.',
      });
    },
    onError: (err: unknown) => {
      setConfirmSuspendModal(false);
      setFeedback({
        type: 'error',
        message: presentError(err, { fallbackMessage: 'Failed to update status.' }).message,
      });
    },
  });

  const syncSubMutation = useMutation({
    mutationFn: (subId: string) => adminService.syncSubscription(subId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', id] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing'] });
      setFeedback({ type: 'success', message: 'Subscription synced from payment gateway.' });
    },
    onError: (err: unknown) => {
      setFeedback({
        type: 'error',
        message: presentError(err, { fallbackMessage: 'Failed to sync subscription.' }).message,
      });
    },
  });

  const cancelSubMutation = useMutation({
    mutationFn: (subId: string) => adminService.cancelSubscription(subId, false),
    onSuccess: () => {
      setCancelSubTargetId(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', id] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing'] });
      setFeedback({ type: 'success', message: 'Subscription scheduled for cancellation.' });
    },
    onError: (err: unknown) => {
      setCancelSubTargetId(null);
      setFeedback({
        type: 'error',
        message: presentError(err, { fallbackMessage: 'Failed to cancel subscription.' }).message,
      });
    },
  });

  const u = userQuery.data;

  if (userQuery.isLoading) {
    return <div className="p-8 text-center text-slate-500">Loading user profile...</div>;
  }

  if (userQuery.isError) {
    const presented = presentError(userQuery.error, {
      fallbackMessage: 'Failed to load user profile.',
    });
    return (
      <div className="max-w-xl mx-auto py-8 space-y-4">
        <InlineAlert
          variant="error"
          title={presented.title}
          message={presented.message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void userQuery.refetch(),
          }}
        />
        <Link to="/admin/users" className="text-sm font-medium text-blue-600 hover:underline">
          ← Back to users
        </Link>
      </div>
    );
  }

  if (!u) {
    return <div className="p-8 text-center text-rose-600">User not found.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/users"
            aria-label="Back to users"
            className="w-9 h-9 rounded-control border border-border-ui bg-surface flex items-center justify-center text-ink-subtle hover:bg-canvas"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-ink truncate">{u.fullName || u.email}</h1>
            <p className="text-xs text-ink-muted truncate">{u.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmSuspendModal(true)}
          disabled={statusMutation.isPending || u.id === currentAdmin?.id}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-control text-sm font-semibold border transition-colors disabled:opacity-40 ${
            u.isActive
              ? 'border-danger/30 bg-danger-soft text-danger hover:bg-danger/15'
              : 'border-success/30 bg-success-soft text-success hover:bg-success/15'
          }`}
        >
          {u.isActive ? (
            <>
              <UserX className="w-4 h-4" /> Suspend Account
            </>
          ) : (
            <>
              <UserCheck className="w-4 h-4" /> Reactivate Account
            </>
          )}
        </button>
      </div>

      {feedback && (
        <InlineAlert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Edit Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">Profile & Permissions</h2>

          <div>
            <label htmlFor="admin-user-fullname" className="block text-xs font-semibold text-ink mb-1">
              Full Name
            </label>
            <input
              id="admin-user-fullname"
              type="text"
              value={fullName}
              onChange={(e) => {
                setIsDirty(true);
                setFullName(e.target.value);
              }}
              className="w-full px-3 py-2 border border-border-ui rounded-control text-[16px] sm:text-sm bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
            />
          </div>

          <NativeSelect
            id="admin-user-role"
            label={`Role ${!isSuperAdmin ? '(Super Admin only)' : ''}`.trim()}
            selectSize="sm"
            value={role}
            disabled={!isSuperAdmin}
            onChange={(e) => {
              setIsDirty(true);
              setRole(e.target.value as any);
            }}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
          </NativeSelect>

          <div className="grid grid-cols-2 gap-3">
            <NativeSelect
              id="admin-user-tier"
              label="Tier"
              selectSize="sm"
              value={subscriptionTier}
              onChange={(e) => {
                setIsDirty(true);
                setSubscriptionTier(e.target.value);
              }}
            >
              <option value="free">Free</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </NativeSelect>
            <NativeSelect
              id="admin-user-sub-status"
              label="Sub Status"
              selectSize="sm"
              value={subscriptionStatus}
              onChange={(e) => {
                setIsDirty(true);
                setSubscriptionStatus(e.target.value);
              }}
            >
              <option value="active">Active</option>
              <option value="trialing">Trialing</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
              <option value="past_due">Past Due</option>
            </NativeSelect>
          </div>

          <div className="pt-2 text-xs text-slate-500 space-y-1 border-t border-slate-100">
            <p>Joined: {new Date(u.createdAt).toLocaleString()}</p>
            <p>Last Login: {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}</p>
            <p>Total Exports: {u.exportCount}</p>
          </div>

          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
          >
            <Save className="w-4 h-4" />
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* User's Resumes + Billing */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">
                User Resumes ({u.resumes.length})
              </h2>
            </div>

            {u.resumes.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">This user has not created any resumes.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {u.resumes.map((r) => (
                  <div key={r.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{r.title}</p>
                      <p className="text-xs text-slate-500">
                        Template: <span className="font-mono">{r.templateId}</span> • v{r.version}{' '}
                        • {r.exportCount} exports • {r.viewCount} views
                      </p>
                    </div>
                    <Link
                      to={`/admin/resumes/${r.id}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex-shrink-0"
                    >
                      View / Edit →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Subscriptions &amp; Payment History
                </h2>
              </div>
              <Link
                to="/admin/billing"
                className="text-xs font-semibold text-blue-600 hover:text-blue-800"
              >
                Billing Console →
              </Link>
            </div>

            {u.subscriptions.length > 0 && (
              <div className="space-y-2 pb-3 border-b border-slate-100">
                <p className="text-xs font-semibold uppercase text-slate-400">Subscriptions</p>
                {u.subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900 capitalize">{sub.planId}</span>{' '}
                      <span className="text-slate-500 capitalize">
                        ({sub.provider} · {sub.billingCycle || 'monthly'})
                      </span>
                      <p className="text-slate-500 mt-0.5">
                        Status: <strong className="capitalize">{sub.status}</strong> · Period end:{' '}
                        {new Date(sub.currentPeriodEnd).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={syncSubMutation.isPending}
                        onClick={() => syncSubMutation.mutate(sub.id)}
                        className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-100"
                      >
                        Sync
                      </button>
                      {['active', 'trialing', 'past_due'].includes(sub.status) && (
                        <button
                          type="button"
                          disabled={cancelSubMutation.isPending}
                          onClick={() => setCancelSubTargetId(sub.id)}
                          className="px-2 py-1 rounded border border-rose-200 bg-rose-50 text-rose-700 font-medium hover:bg-rose-100"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {u.payments.length === 0 ? (
              <p className="text-sm text-slate-400">No payments recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-sm">
                {u.payments.map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-medium">
                        {p.currency} {p.amount.toFixed(2)}
                      </span>{' '}
                      <span className="text-xs text-slate-500 capitalize">
                        ({p.provider} · {new Date(p.createdAt).toLocaleDateString()})
                      </span>
                    </div>
                    <span className="text-xs capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {p.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirm Suspend / Reactivate Modal */}
      <Modal
        isOpen={confirmSuspendModal}
        onClose={() => {
          if (!statusMutation.isPending) setConfirmSuspendModal(false);
        }}
        disableClose={statusMutation.isPending}
        title={u.isActive ? 'Suspend user account?' : 'Reactivate user account?'}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-muted leading-relaxed">
            {u.isActive
              ? `Suspending ${u.email} will immediately block them from signing in and using the editor.`
              : `Reactivating ${u.email} will restore their access to the application.`}
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              disabled={statusMutation.isPending}
              onClick={() => setConfirmSuspendModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant={u.isActive ? 'danger' : 'primary'}
              loading={statusMutation.isPending}
              onClick={() => statusMutation.mutate(u.isActive)}
            >
              {u.isActive ? 'Suspend account' : 'Reactivate account'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirm Cancel Subscription Modal */}
      <Modal
        isOpen={Boolean(cancelSubTargetId)}
        onClose={() => {
          if (!cancelSubMutation.isPending) setCancelSubTargetId(null);
        }}
        disableClose={cancelSubMutation.isPending}
        title="Cancel user subscription?"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-muted leading-relaxed">
            Schedule cancellation for <strong className="text-ink">{u.email}</strong>&apos;s active
            subscription at period end?
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              disabled={cancelSubMutation.isPending}
              onClick={() => setCancelSubTargetId(null)}
            >
              Keep subscription
            </Button>
            <Button
              variant="danger"
              loading={cancelSubMutation.isPending}
              onClick={() => {
                if (cancelSubTargetId) cancelSubMutation.mutate(cancelSubTargetId);
              }}
            >
              Confirm cancellation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminUserDetailPage;
