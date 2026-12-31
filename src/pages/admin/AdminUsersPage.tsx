import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ChevronLeft, ChevronRight, Shield, UserCheck, UserX } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { NativeSelect } from '../../components/UI/NativeSelect';
import { presentError } from '../../utils/errorMessages';

export const AdminUsersPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [role, setRole] = useState('');
  const [tier, setTier] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', { page, search: debouncedSearch, role, tier, status }],
    queryFn: () =>
      adminService.listUsers({
        page,
        limit: 20,
        search: debouncedSearch || undefined,
        role: role || undefined,
        tier: tier || undefined,
        isActive: status || undefined,
      }),
    placeholderData: (prev) => prev,
  });

  const users = usersQuery.data?.users || [];
  const pagination = usersQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Inspect user profiles, subscription tiers, resumes, and account access.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search users by email or full name"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by email or full name..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-surface border border-border-ui rounded-control text-[16px] sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
          />
        </div>
        <NativeSelect
          selectSize="sm"
          aria-label="Filter by role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
          <option value="super_admin">Super Admin</option>
        </NativeSelect>
        <NativeSelect
          selectSize="sm"
          aria-label="Filter by subscription tier"
          value={tier}
          onChange={(e) => {
            setTier(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Tiers</option>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
          <option value="enterprise">Enterprise</option>
        </NativeSelect>
        <NativeSelect
          selectSize="sm"
          aria-label="Filter by account status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Suspended</option>
        </NativeSelect>
      </div>

      {usersQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load users"
          message={presentError(usersQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void usersQuery.refetch(),
          }}
        />
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-[680px] w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3">Resumes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{u.fullName || '—'}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full capitalize ${
                        u.role === 'super_admin'
                          ? 'bg-purple-100 text-purple-700'
                          : u.role === 'admin'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {u.role !== 'user' && <Shield className="w-3 h-3" />}
                      {u.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-700 whitespace-nowrap">{u.subscriptionTier}</td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                    {u._count?.resumes ?? u.resumeCount}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {u.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700">
                        <UserCheck className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-rose-50 text-rose-700">
                        <UserX className="w-3 h-3" /> Suspended
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link
                      to={`/admin/users/${u.id}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                    >
                      Inspect →
                    </Link>
                  </td>
                </tr>
              ))}
              {!usersQuery.isLoading && users.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No users matched your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="w-8 h-8 rounded-control border border-border-ui flex items-center justify-center disabled:opacity-40 hover:bg-canvas"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="w-8 h-8 rounded-control border border-border-ui flex items-center justify-center disabled:opacity-40 hover:bg-canvas"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsersPage;
