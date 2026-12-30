import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Activity,
  FileText,
  Download,
  Eye,
  Crown,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { adminService } from '../../services/admin.service';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { presentError } from '../../utils/errorMessages';

export const AdminDashboardPage: React.FC = () => {
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');

  const overviewQuery = useQuery({
    queryKey: ['admin', 'analytics', 'overview'],
    queryFn: () => adminService.getAnalyticsOverview(),
    staleTime: 30_000,
  });

  const timeseriesQuery = useQuery({
    queryKey: ['admin', 'analytics', 'timeseries', range],
    queryFn: () => adminService.getAnalyticsTimeseries(range),
    staleTime: 30_000,
  });

  const templateUsageQuery = useQuery({
    queryKey: ['admin', 'analytics', 'templates'],
    queryFn: () => adminService.getTemplateUsage(),
    staleTime: 60_000,
  });

  const isRefreshing =
    overviewQuery.isFetching || timeseriesQuery.isFetching || templateUsageQuery.isFetching;

  const handleRefresh = () => {
    overviewQuery.refetch();
    timeseriesQuery.refetch();
    templateUsageQuery.refetch();
  };

  const kpis = overviewQuery.data?.kpis;

  const kpiCards = [
    {
      label: 'Total Users',
      value: kpis?.totalUsers ?? '—',
      sub: kpis ? `+${kpis.newUsers30d} in 30d` : '',
      icon: Users,
      accent: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Active Users (30d)',
      value: kpis?.activeUsers30d ?? '—',
      sub: kpis ? `${kpis.activeUsers7d} in 7d` : '',
      icon: Activity,
      accent: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Total Resumes',
      value: kpis?.totalResumes ?? '—',
      sub: kpis ? `${kpis.publishedResumes} published` : '',
      icon: FileText,
      accent: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'PDF Exports',
      value: kpis?.totalExports ?? '—',
      sub: 'All-time exports',
      icon: Download,
      accent: 'text-purple-600 bg-purple-50',
    },
    {
      label: 'Public Views',
      value: kpis?.totalViews ?? '—',
      sub: kpis ? `${kpis.publicResumes} public links` : '',
      icon: Eye,
      accent: 'text-sky-600 bg-sky-50',
    },
    {
      label: 'Paid Subscribers',
      value: kpis?.paidUsers ?? '—',
      sub:
        kpis?.revenue30dByCurrency && Object.keys(kpis.revenue30dByCurrency).length > 0
          ? `30d rev: ${Object.entries(kpis.revenue30dByCurrency)
              .map(([c, v]) => `${c} ${v.toFixed(0)}`)
              .join(' · ')}`
          : `${kpis?.activeSubscriptions ?? 0} active gateway subs`,
      icon: Crown,
      accent: 'text-amber-600 bg-amber-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Platform growth, template popularity, and recent activity.
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {(overviewQuery.isError || timeseriesQuery.isError || templateUsageQuery.isError) && (
        <InlineAlert
          variant="error"
          title="Could not load analytics data"
          message={
            presentError(
              overviewQuery.error || timeseriesQuery.error || templateUsageQuery.error,
              {
                fallbackMessage:
                  'Failed to load analytics. Make sure the backend API is running and your account has admin permissions.',
              }
            ).message
          }
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: handleRefresh,
          }}
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-2">{card.value}</p>
                {card.sub && <p className="text-xs text-slate-500 mt-1">{card.sub}</p>}
              </div>
              <div className={`p-2.5 rounded-lg ${card.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Growth Timeseries */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Signups & Resumes Created</h2>
              <p className="text-xs text-slate-500">Daily activity over selected window</p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              {(['7d', '30d', '90d'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    range === r
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeseriesQuery.data?.points || []}>
                <defs>
                  <linearGradient id="usersFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="resumesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v: string) => v.slice(5)}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="users"
                  name="New Users"
                  stroke="#2563eb"
                  fill="url(#usersFill)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="resumes"
                  name="New Resumes"
                  stroke="#10b981"
                  fill="url(#resumesFill)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Template Popularity */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Template Popularity</h2>
          <p className="text-xs text-slate-500 mb-4">Active resumes per template</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={templateUsageQuery.data || []}
                layout="vertical"
                margin={{ left: 8, right: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={95}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip />
                <Bar dataKey="resumeCount" name="Resumes" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Recent Signups</h2>
          <div className="divide-y divide-slate-100">
            {(overviewQuery.data?.recentUsers || []).map((u) => (
              <div key={u.id} className="py-2.5 flex items-center justify-between text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {u.fullName || u.email}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{u.email}</p>
                </div>
                <div className="text-right flex-shrink-0 ml-3">
                  <span className="inline-block px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-700 capitalize">
                    {u.subscriptionTier}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
            {overviewQuery.data && overviewQuery.data.recentUsers.length === 0 && (
              <p className="text-sm text-slate-400 py-4 text-center">No users yet.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Recent Resumes</h2>
          <div className="divide-y divide-slate-100">
            {(overviewQuery.data?.recentResumes || []).map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{r.title}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {r.user.fullName || r.user.email} • {r.templateId}
                  </p>
                </div>
                <div className="text-right flex-shrink-0 ml-3">
                  <span
                    className={`inline-block px-2 py-0.5 text-xs rounded-full capitalize ${
                      r.status === 'published'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {r.status}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
            {overviewQuery.data && overviewQuery.data.recentResumes.length === 0 && (
              <p className="text-sm text-slate-400 py-4 text-center">No resumes yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
