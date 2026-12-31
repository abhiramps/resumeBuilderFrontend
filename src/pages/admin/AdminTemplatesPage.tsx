import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Edit3,
  Copy,
  Trash2,
  Star,
  Crown,
  Eye,
  EyeOff,
} from 'lucide-react';
import { adminService, AdminTemplateWithUsage } from '../../services/admin.service';
import { TEMPLATE_QUERY_KEYS } from '../../hooks/useTemplates';
import { TemplateThumbnail } from '../../components/Templates/TemplateThumbnail';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { Modal } from '../../components/UI/Modal';
import { Button } from '../../components/UI/Button';
import { NativeSelect } from '../../components/UI/NativeSelect';
import { presentError } from '../../utils/errorMessages';

export const AdminTemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<AdminTemplateWithUsage | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const templatesQuery = useQuery({
    queryKey: ['admin', 'templates'],
    queryFn: () => adminService.listTemplates(),
  });

  const invalidateTemplates = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'templates'] });
    queryClient.invalidateQueries({ queryKey: TEMPLATE_QUERY_KEYS.all });
  };

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { isActive?: boolean; isDefault?: boolean } }) =>
      adminService.toggleTemplateStatus(id, payload),
    onSuccess: () => {
      invalidateTemplates();
      setFeedback({ type: 'success', message: 'Template status updated.' });
    },
    onError: (err: unknown) => {
      setFeedback({
        type: 'error',
        message: presentError(err, { fallbackMessage: 'Failed to update status.' }).message,
      });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => adminService.duplicateTemplate(id),
    onSuccess: (created) => {
      invalidateTemplates();
      setFeedback({
        type: 'success',
        message: `Duplicated as "${created.name}". Opening editor...`,
      });
      navigate(`/admin/templates/${created.id}`);
    },
    onError: (err: unknown) => {
      setFeedback({
        type: 'error',
        message: presentError(err, { fallbackMessage: 'Failed to duplicate template.' }).message,
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteTemplate(id),
    onSuccess: (res) => {
      invalidateTemplates();
      setDeleteTarget(null);
      setDeleteError(null);
      setFeedback({ type: 'success', message: res.message });
    },
    onError: (err: unknown) => {
      setDeleteError(presentError(err, { fallbackMessage: 'Failed to delete template.' }).message);
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (templatesQuery.data || []).filter((tpl) => {
      if (categoryFilter !== 'all' && tpl.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.slug.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q)
      );
    });
  }, [templatesQuery.data, search, categoryFilter]);

  const handleDelete = (tpl: AdminTemplateWithUsage) => {
    setDeleteError(null);
    setDeleteTarget(tpl);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Templates CMS</h1>
          <p className="text-sm text-slate-500 mt-1">
            Create, customize, toggle, and publish resume templates directly to the editor.
          </p>
        </div>
        <Link
          to="/admin/templates/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Template
        </Link>
      </div>

      {feedback && (
        <InlineAlert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {templatesQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load templates"
          message={presentError(templatesQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void templatesQuery.refetch(),
          }}
        />
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search templates"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, slug, or description..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-surface border border-border-ui rounded-control text-[16px] sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
          />
        </div>
        <NativeSelect
          selectSize="sm"
          aria-label="Filter by template category"
          containerClassName="sm:w-48"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All Categories</option>
          <option value="professional">Professional</option>
          <option value="modern">Modern</option>
          <option value="minimal">Minimal</option>
          <option value="academic">Academic</option>
          <option value="creative">Creative</option>
        </NativeSelect>
      </div>

      {/* Templates Grid */}
      {templatesQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-card bg-surface border border-border-ui animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface border border-border-ui rounded-card p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-ink">No templates match your filter.</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSearch('');
              setCategoryFilter('all');
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className={`bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col ${
                tpl.isActive ? 'border-slate-200' : 'border-slate-200 opacity-70'
              }`}
            >
              <div className="h-40 bg-slate-50 border-b border-slate-100 relative overflow-hidden p-3 flex items-center justify-center">
                <TemplateThumbnail
                  templateType={tpl.slug}
                  previewUrl={tpl.previewUrl}
                  accentColor={tpl.config?.colors?.primary}
                  className="h-full w-28 shadow-sm rounded border border-slate-200 bg-white overflow-hidden"
                />
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full ${
                      tpl.engineType === 'schema'
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tpl.engineType}
                  </span>
                  {tpl.requiredTier !== 'free' && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-amber-100 text-amber-800">
                      <Crown className="w-2.5 h-2.5" />
                      {tpl.requiredTier}
                    </span>
                  )}
                </div>
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                  {tpl.isDefault && (
                    <span className="px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-blue-600 text-white">
                      Default
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full ${
                      tpl.isActive
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {tpl.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{tpl.name}</h3>
                    <p className="text-xs font-mono text-slate-400">{tpl.slug}</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                    ATS {tpl.atsScore}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mt-2 line-clamp-2 flex-1">
                  {tpl.description}
                </p>

                <div className="flex items-center justify-between text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                  <span>{tpl.resumeCount} resume(s)</span>
                  <span>v{tpl.version} • Order #{tpl.sortOrder}</span>
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  <Link
                    to={`/admin/templates/${tpl.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={toggleStatusMutation.isPending}
                    onClick={() =>
                      toggleStatusMutation.mutate({
                        id: tpl.id,
                        payload: { isActive: !tpl.isActive },
                      })
                    }
                    title={tpl.isActive ? 'Hide from users' : 'Publish to users'}
                    aria-label={tpl.isActive ? `Hide ${tpl.name} from users` : `Publish ${tpl.name} to users`}
                    className="w-9 h-9 rounded-control border border-border-ui flex items-center justify-center text-ink-subtle hover:bg-canvas disabled:opacity-40"
                  >
                    {tpl.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  {!tpl.isDefault && (
                    <button
                      type="button"
                      disabled={toggleStatusMutation.isPending}
                      onClick={() =>
                        toggleStatusMutation.mutate({
                          id: tpl.id,
                          payload: { isDefault: true, isActive: true },
                        })
                      }
                      title="Set as default template"
                      aria-label={`Set ${tpl.name} as default template`}
                      className="w-9 h-9 rounded-control border border-border-ui flex items-center justify-center text-ink-subtle hover:text-warning hover:bg-warning-soft disabled:opacity-40"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={duplicateMutation.isPending}
                    onClick={() => duplicateMutation.mutate(tpl.id)}
                    title="Duplicate as new schema template"
                    aria-label={`Duplicate ${tpl.name}`}
                    className="w-9 h-9 rounded-control border border-border-ui flex items-center justify-center text-ink-subtle hover:bg-canvas disabled:opacity-40"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(tpl)}
                    title={tpl.resumeCount > 0 ? 'Archive template' : 'Delete template'}
                    aria-label={tpl.resumeCount > 0 ? `Archive ${tpl.name}` : `Delete ${tpl.name}`}
                    className="w-9 h-9 rounded-control border border-border-ui flex items-center justify-center text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        title={deleteTarget && deleteTarget.resumeCount > 0 ? 'Archive template?' : 'Delete template?'}
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            {deleteError && (
              <InlineAlert
                variant="error"
                message={deleteError}
                onDismiss={() => setDeleteError(null)}
              />
            )}
            <p className="text-sm text-ink-muted leading-relaxed">
              {deleteTarget.resumeCount > 0
                ? `"${deleteTarget.name}" is used by ${deleteTarget.resumeCount} resume(s). It will be archived (deactivated) instead of permanently deleted.`
                : `Permanently delete "${deleteTarget.name}"? This action cannot be undone.`}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError(null);
                }}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
              >
                {deleteTarget.resumeCount > 0 ? 'Archive template' : 'Delete template'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminTemplatesPage;
