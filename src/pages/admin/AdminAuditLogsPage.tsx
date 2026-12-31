import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService, AdminAuditLogItem } from '../../services/admin.service';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { Modal } from '../../components/UI/Modal';
import { NativeSelect } from '../../components/UI/NativeSelect';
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
          <h1 className="text-2xl font-bold text-ink">Audit Logs</h1>
          <p className="text-sm text-ink-muted mt-1">
            Immutable trail of every administrative change across templates, users, resumes,
            billing, and settings.
          </p>
        </div>

        <NativeSelect
          selectSize="sm"
          aria-label="Filter by entity type"
          containerClassName="sm:w-52"
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Entities</option>
          <option value="template">Templates</option>
          <option value="user">Users</option>
          <option value="resume">Resumes</option>
          <option value="setting">Settings</option>
          <option value="plan">Plans</option>
          <option value="billing_gateway">Billing Gateways</option>
          <option value="subscription">Subscriptions</option>
          <option value="payment">Payments</option>
          <option value="webhook_event">Webhook Events</option>
        </NativeSelect>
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

      <div className="bg-surface rounded-card border border-border-ui shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-[700px] w-full divide-y divide-border-ui text-sm">
            <thead className="bg-canvas text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3 text-right">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-ui/60">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap tabular-nums">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">
                      {log.admin.fullName || log.admin.email}
                    </div>
                    <div className="text-xs text-ink-muted">{log.admin.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-accent">{log.action}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 text-xs rounded bg-canvas text-ink-subtle capitalize">
                      {log.entityType.replace(/_/g, ' ')}
                    </span>
                    {log.entityId && (
                      <span className="ml-1.5 text-xs font-mono text-ink-muted">
                        {log.entityId.slice(0, 8)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-ink-muted">
                    {log.ipAddress || '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedLog(log)}
                      className="text-xs font-semibold text-accent hover:text-accent-hover hover:underline"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
              {!logsQuery.isLoading && logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                    No audit entries matched your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-border-ui flex items-center justify-between text-xs text-ink-muted">
            <span className="tabular-nums">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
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

      {/* Accessible Diff Modal */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? selectedLog.action : 'Audit diff'}
        size="lg"
      >
        {selectedLog && (
          <div className="space-y-4">
            <p className="text-xs text-ink-muted">
              {selectedLog.admin.email} · {new Date(selectedLog.createdAt).toLocaleString()}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold uppercase text-ink-muted mb-2">Before</h4>
                <pre className="p-3 rounded-control bg-ink text-amber-200 text-xs overflow-x-auto max-h-96">
                  {JSON.stringify(selectedLog.beforeData ?? null, null, 2)}
                </pre>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase text-ink-muted mb-2">After</h4>
                <pre className="p-3 rounded-control bg-ink text-emerald-300 text-xs overflow-x-auto max-h-96">
                  {JSON.stringify(selectedLog.afterData ?? null, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminAuditLogsPage;
