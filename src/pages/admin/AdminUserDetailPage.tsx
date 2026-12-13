import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, UserCheck, UserX, FileText, CreditCard } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { useAuth } from '../../contexts/AuthContext';

export const AdminUserDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user: currentAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'user' | 'admin' | 'super_admin'>('user');
  const [subscriptionTier, setSubscriptionTier] = useState('free');
  const [subscriptionStatus, setSubscriptionStatus] = useState('active');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const userQuery = useQuery({
    queryKey: ['admin', 'users', id],
    queryFn: () => adminService.getUser(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (userQuery.data) {
      setFullName(userQuery.data.fullName || '');
      setRole(userQuery.data.role);
      setSubscriptionTier(userQuery.data.subscriptionTier);
      setSubscriptionStatus(userQuery.data.subscriptionStatus);
    }
  }, [userQuery.data]);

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
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setFeedback({ type: 'success', message: 'User profile updated successfully.' });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message || 'Failed to update user.' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (suspend: boolean) =>
      suspend ? adminService.suspendUser(id!) : adminService.reactivateUser(id!),
    onSuccess: (_, suspend) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setFeedback({
        type: 'success',
        message: suspend ? 'User account suspended.' : 'User account reactivated.',
      });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message || 'Failed to update status.' });
    },
  });

  const u = userQuery.data;

  if (userQuery.isLoading) {
    return <div className="p-8 text-center text-slate-500">Loading user profile...</div>;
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
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{u.fullName || u.email}</h1>
            <p className="text-xs text-slate-500">{u.email}</p>
          </div>
        </div>

        <button
          onClick={() => statusMutation.mutate(u.isActive)}
          disabled={statusMutation.isPending || u.id === currentAdmin?.id}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors disabled:opacity-40 ${
            u.isActive
              ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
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
        <div
          className={`p-3.5 rounded-lg text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.message}
        </div>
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Role {!isSuperAdmin && '(Super Admin only)'}
            </label>
            <select
              value={role}
              disabled={!isSuperAdmin}
              onChange={(e) => setRole(e.target.value as any)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm disabled:bg-slate-100"
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tier</label>
              <select
                value={subscriptionTier}
                onChange={(e) => setSubscriptionTier(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              >
                <option value="free">Free</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sub Status</label>
              <select
                value={subscriptionStatus}
                onChange={(e) => setSubscriptionStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              >
                <option value="active">Active</option>
                <option value="trialing">Trialing</option>
                <option value="cancelled">Cancelled</option>
                <option value="expired">Expired</option>
                <option value="past_due">Past Due</option>
              </select>
            </div>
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

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Billing & Payment History
              </h2>
            </div>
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
                      <span className="text-xs text-slate-500 capitalize">({p.provider})</span>
                    </div>
                    <span className="text-xs capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminUserDetailPage;
