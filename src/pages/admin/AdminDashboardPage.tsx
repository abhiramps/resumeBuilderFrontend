import React, { useState } from 'react';
import { Link } from 'react-router-dom';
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
      accent: 'text-accent bg-accent-soft',
    },
    {
      label: 'Active Users (30d)',
      value: kpis?.activeUsers30d ?? '—',
      sub: kpis ? `${kpis.activeUsers7d} in 7d` : '',
      icon: Activity,
      accent: 'text-success bg-success-soft',
    },
    {
      label: 'Total Resumes',
      value: kpis?.totalResumes ?? '—',
      sub: kpis ? `${kpis.publishedResumes} published` : '',
      icon: FileText,
      accent: 'text-accent bg-accent-soft',
    },
    {
      label: 'PDF Exports',
      value: kpis?.totalExports ?? '—',
      sub: 'All-time exports',
      icon: Download,
      accent: 'text-accent bg-accent-soft',
    },
    {
      label: 'Public Views',
      value: kpis?.totalViews ?? '—',
      sub: kpis ? `${kpis.publicResumes} public links` : '',
      icon: Eye,
      accent: 'text-ink-subtle bg-canvas',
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
      accent: 'text-warning bg-warning-soft',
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
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
              className="bg-surface rounded-card border border-border-ui p-5 shadow-xs flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {card.label}
                </p>
                <p className="text-3xl font-bold text-ink mt-2 tabular-nums">{card.value}</p>
                {card.sub && <p className="text-xs text-ink-muted mt-1">{card.sub}</p>}
              </div>
              <div className={`p-2.5 rounded-control ${card.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Growth Timeseries */}
        <div className="lg:col-span-2 min-w-0 bg-surface rounded-card border border-border-ui p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Signups &amp; Resumes Created</h2>
              <p className="text-xs text-ink-muted">Daily activity over selected window</p>
            </div>
            <div className="inline-flex rounded-control border border-border-ui p-0.5 bg-canvas">
              {(['7d', '30d', '90d'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-[7px] transition-colors ${
                    range === r
                      ? 'bg-surface text-accent shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeseriesQuery.data?.points || []}>
                <defs>
                  <linearGradient id="usersFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5742CE" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#5742CE" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="resumesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#09755C" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#09755C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#DEE2EC" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#58657D' }}
                  tickFormatter={(v: string) => v.slice(5)}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#58657D' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="users"
                  name="New Users"
                  stroke="#5742CE"
                  fill="url(#usersFill)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="resumes"
                  name="New Resumes"
                  stroke="#09755C"
                  fill="url(#resumesFill)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Template Popularity */}
        <div className="min-w-0 bg-surface rounded-card border border-border-ui p-5 shadow-xs">
          <h2 className="text-base font-semibold text-ink">Template Popularity</h2>
          <p className="text-xs text-ink-muted mb-4">Active resumes per template</p>
          <div className="h-72 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={templateUsageQuery.data || []}
                layout="vertical"
                margin={{ left: 8, right: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#DEE2EC" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#58657D' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={95}
                  tick={{ fontSize: 11, fill: '#344663' }}
                />
                <Tooltip />
                <Bar dataKey="resumeCount" name="Resumes" fill="#5742CE" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface rounded-card border border-border-ui p-5 shadow-xs">
          <h2 className="text-base font-semibold text-ink mb-3">Recent Signups</h2>
          <div className="divide-y divide-border-ui/60">
            {(overviewQuery.data?.recentUsers || []).map((u) => (
              <Link
                key={u.id}
                to={`/admin/users/${u.id}`}
                className="py-2.5 px-2 -mx-2 rounded-control flex items-center justify-between text-sm hover:bg-canvas transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-medium text-ink truncate">
                    {u.fullName || u.email}
                  </p>
                  <p className="text-xs text-ink-muted truncate">{u.email}</p>
                </div>
                <div className="text-right flex-shrink-0 ml-3">
                  <span className="inline-block px-2 py-0.5 text-xs rounded-full bg-canvas text-ink-subtle capitalize">
                    {u.subscriptionTier}
                  </span>
                  <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </Link>
            ))}
            {overviewQuery.data && overviewQuery.data.recentUsers.length === 0 && (
              <p className="text-sm text-ink-muted py-4 text-center">No users yet.</p>
            )}
          </div>
        </div>

        <div className="bg-surface rounded-card border border-border-ui p-5 shadow-xs">
          <h2 className="text-base font-semibold text-ink mb-3">Recent Resumes</h2>
          <div className="divide-y divide-border-ui/60">
            {(overviewQuery.data?.recentResumes || []).map((r) => (
              <Link
                key={r.id}
                to={`/admin/resumes/${r.id}`}
                className="py-2.5 px-2 -mx-2 rounded-control flex items-center justify-between text-sm hover:bg-canvas transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-medium text-ink truncate">{r.title}</p>
                  <p className="text-xs text-ink-muted truncate">
                    {r.user.fullName || r.user.email} • {r.templateId}
                  </p>
                </div>
                <div className="text-right flex-shrink-0 ml-3">
                  <span
                    className={`inline-block px-2 py-0.5 text-xs rounded-full capitalize ${
                      r.status === 'published'
                        ? 'bg-success-soft text-success'
                        : 'bg-canvas text-ink-muted'
                    }`}
                  >
                    {r.status}
                  </span>
                  <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </Link>
            ))}
            {overviewQuery.data && overviewQuery.data.recentResumes.length === 0 && (
              <p className="text-sm text-ink-muted py-4 text-center">No resumes yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
