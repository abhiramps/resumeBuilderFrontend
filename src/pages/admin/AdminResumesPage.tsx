import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ChevronLeft, ChevronRight, Globe } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { NativeSelect } from '../../components/UI/NativeSelect';
import { presentError } from '../../utils/errorMessages';

export const AdminResumesPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const resumesQuery = useQuery({
    queryKey: ['admin', 'resumes', { page, search: debouncedSearch, status, includeDeleted }],
    queryFn: () =>
      adminService.listResumes({
        page,
        limit: 20,
        search: debouncedSearch || undefined,
        status: status || undefined,
        includeDeleted,
      }),
    placeholderData: (prev) => prev,
  });

  const resumes = resumesQuery.data?.resumes || [];
  const pagination = resumesQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Resumes Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Inspect, preview, update, or moderate resumes across all users.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search resumes by title or owner email"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by resume title or owner email..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-surface border border-border-ui rounded-control text-[16px] sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
          />
        </div>
        <NativeSelect
          selectSize="sm"
          aria-label="Filter by resume status"
          containerClassName="sm:w-44"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Status</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </NativeSelect>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-subtle px-2 min-h-[38px] cursor-pointer">
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={(e) => {
              setIncludeDeleted(e.target.checked);
              setPage(1);
            }}
          />
          Show deleted
        </label>
      </div>

      {resumesQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load resumes"
          message={presentError(resumesQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void resumesQuery.refetch(),
          }}
        />
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-[680px] w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Resume</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Template</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Exports / Views</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resumes.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900 flex items-center gap-1.5">
                      <span>{r.title}</span>
                      {r.isPublic && (
                        <span title="Public link enabled">
                          <Globe className="w-3.5 h-3.5 text-sky-500" />
                        </span>
                      )}
                      {r.deletedAt && (
                        <span className="px-1.5 py-0.5 text-[10px] rounded bg-rose-100 text-rose-700">
                          Deleted
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 font-mono">v{r.version}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/users/${r.user.id}`}
                      className="text-slate-700 hover:text-blue-600"
                    >
                      <div className="font-medium">{r.user.fullName || '—'}</div>
                      <div className="text-xs text-slate-500">{r.user.email}</div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">{r.templateId}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full capitalize ${
                        r.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                    {r.exportCount} / {r.viewCount}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(r.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link
                      to={`/admin/resumes/${r.id}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                    >
                      Inspect →
                    </Link>
                  </td>
                </tr>
              ))}
              {!resumesQuery.isLoading && resumes.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No resumes found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} resumes)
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

export default AdminResumesPage;
