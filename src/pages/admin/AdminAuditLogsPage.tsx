import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { adminService, AdminAuditLogItem } from '../../services/admin.service';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { presentError } from '../../utils/errorMessages';

export const AdminAuditLogsPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState('');
  const [selectedLog, setSelectedLog] = useState<AdminAuditLogItem | null>(null);

  const logsQuery = useQuery({
    queryKey: ['admin', 'audit-logs', { page, entityType }],
    queryFn: () =>
      adminService.listAuditLogs({
        page,
        limit: 25,
        entityType: entityType || undefined,
      }),
    placeholderData: (prev) => prev,
  });

  const logs = logsQuery.data?.logs || [];
  const pagination = logsQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
          <p className="text-sm text-slate-500 mt-1">
            Immutable trail of every administrative change across templates, users, resumes, and
            settings.
          </p>
        </div>

        <select
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
        >
          <option value="">All Entities</option>
          <option value="template">Templates</option>
          <option value="user">Users</option>
          <option value="resume">Resumes</option>
          <option value="setting">Settings</option>
          <option value="plan">Plans</option>
        </select>
      </div>

      {logsQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load audit logs"
          message={presentError(logsQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void logsQuery.refetch(),
          }}
        />
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3 text-right">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">
                      {log.admin.fullName || log.admin.email}
                    </div>
                    <div className="text-xs text-slate-400">{log.admin.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-700">{log.action}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 text-xs rounded bg-slate-100 text-slate-700 capitalize">
                      {log.entityType}
                    </span>
                    {log.entityId && (
                      <span className="ml-1.5 text-xs font-mono text-slate-400">
                        {log.entityId.slice(0, 8)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-slate-400">
                    {log.ipAddress || '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelectedLog(log)}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
              {!logsQuery.isLoading && logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No audit entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded border border-slate-200 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded border border-slate-200 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Diff Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 font-mono text-sm">{selectedLog.action}</h3>
                <p className="text-xs text-slate-500">
                  {selectedLog.admin.email} • {new Date(selectedLog.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Before</h4>
                <pre className="p-3 rounded-lg bg-slate-900 text-amber-200 text-xs overflow-x-auto max-h-96">
                  {JSON.stringify(selectedLog.beforeData ?? null, null, 2)}
                </pre>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">After</h4>
                <pre className="p-3 rounded-lg bg-slate-900 text-emerald-300 text-xs overflow-x-auto max-h-96">
                  {JSON.stringify(selectedLog.afterData ?? null, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAuditLogsPage;
