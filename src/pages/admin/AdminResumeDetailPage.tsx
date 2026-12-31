import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Trash2, RotateCcw, Eye } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { useTemplates } from '../../hooks/useTemplates';
import { backendToFrontendResume } from '../../utils/resumeConverter';
import { ResumePreview } from '../../components/Preview/ResumePreview';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { Modal } from '../../components/UI/Modal';
import { Button } from '../../components/UI/Button';
import { NativeSelect } from '../../components/UI/NativeSelect';
import { presentError } from '../../utils/errorMessages';

export const AdminResumeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { templates: publicTemplates } = useTemplates();
  const adminTemplatesQuery = useQuery({
    queryKey: ['admin', 'templates'],
    queryFn: () => adminService.listTemplates(),
  });
  const templates = adminTemplatesQuery.data || publicTemplates;

  const [title, setTitle] = useState('');
  const [templateId, setTemplateId] = useState('professional');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [isPublic, setIsPublic] = useState(false);
  const [contentJson, setContentJson] = useState('{}');
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDeleteRestore, setConfirmDeleteRestore] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const resumeQuery = useQuery({
    queryKey: ['admin', 'resumes', id],
    queryFn: () => adminService.getResume(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (resumeQuery.data && !isDirty) {
      setTitle(resumeQuery.data.title);
      setTemplateId(resumeQuery.data.templateId);
      setStatus(resumeQuery.data.status === 'published' ? 'published' : 'draft');
      setIsPublic(resumeQuery.data.isPublic);
      setContentJson(JSON.stringify(resumeQuery.data.content || {}, null, 2));
    }
  }, [resumeQuery.data, isDirty]);

  const { parsedContent, jsonError } = useMemo(() => {
    try {
      return { parsedContent: JSON.parse(contentJson), jsonError: null as string | null };
    } catch (err: any) {
      return {
        parsedContent: resumeQuery.data?.content || {},
        jsonError: err.message || 'Invalid JSON',
      };
    }
  }, [contentJson, resumeQuery.data?.content]);

  const previewResume = useMemo(() => {
    if (!resumeQuery.data) return null;
    try {
      return backendToFrontendResume({
        ...(resumeQuery.data as any),
        title,
        templateId,
        content: parsedContent,
      });
    } catch {
      return null;
    }
  }, [resumeQuery.data, title, templateId, parsedContent]);

  const saveMutation = useMutation({
    mutationFn: () =>
      adminService.updateResume(id!, {
        title,
        templateId,
        status,
        isPublic,
        content: parsedContent,
        changesSummary: 'Edited via Admin CMS',
      }),
    onSuccess: () => {
      setIsDirty(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'resumes'] });
      setFeedback({
        type: 'success',
        message: 'Resume updated (automatic backup version saved).',
      });
    },
    onError: (err: unknown) => {
      setFeedback({
        type: 'error',
        message: presentError(err, { fallbackMessage: 'Failed to update resume.' }).message,
      });
    },
  });

  const deleteOrRestoreMutation = useMutation({
    mutationFn: (restore: boolean) =>
      restore ? adminService.restoreResume(id!) : adminService.deleteResume(id!),
    onSuccess: (res) => {
      setConfirmDeleteRestore(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'resumes'] });
      setFeedback({ type: 'success', message: res.message });
    },
    onError: (err: unknown) => {
      setConfirmDeleteRestore(false);
      setFeedback({
        type: 'error',
        message: presentError(err, { fallbackMessage: 'Action failed.' }).message,
      });
    },
  });

  const r = resumeQuery.data;

  if (resumeQuery.isLoading) {
    return <div className="p-8 text-center text-slate-500">Loading resume...</div>;
  }

  if (resumeQuery.isError) {
    const presented = presentError(resumeQuery.error, {
      fallbackMessage: 'Failed to load resume details.',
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
            onClick: () => void resumeQuery.refetch(),
          }}
        />
        <Link to="/admin/resumes" className="text-sm font-medium text-blue-600 hover:underline">
          ← Back to resumes
        </Link>
      </div>
    );
  }

  if (!r) {
    return <div className="p-8 text-center text-rose-600">Resume not found.</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/admin/resumes"
            aria-label="Back to resumes"
            className="w-9 h-9 flex-shrink-0 rounded-control border border-border-ui bg-surface flex items-center justify-center text-ink-subtle hover:bg-canvas"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-ink truncate">{r.title}</h1>
            <p className="text-xs text-ink-muted truncate">
              Owner:{' '}
              <Link to={`/admin/users/${r.user.id}`} className="text-accent hover:underline">
                {r.user.fullName || r.user.email}
              </Link>{' '}
              • v{r.version}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <button
            type="button"
            disabled={deleteOrRestoreMutation.isPending}
            onClick={() => setConfirmDeleteRestore(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-control text-xs font-semibold border disabled:opacity-40 ${
              r.deletedAt
                ? 'border-success/30 bg-success-soft text-success'
                : 'border-danger/30 bg-danger-soft text-danger'
            }`}
          >
            {r.deletedAt ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" /> Restore
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" /> Soft Delete
              </>
            )}
          </button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={saveMutation.isPending}
            disabled={Boolean(jsonError)}
            onClick={() => saveMutation.mutate()}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Save Changes
          </Button>
        </div>
      </div>

      {feedback && (
        <InlineAlert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Metadata + Content Editor */}
        <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Metadata & Content</h2>

          <div>
            <label htmlFor="admin-resume-title" className="block text-xs font-semibold text-ink mb-1">
              Title
            </label>
            <input
              id="admin-resume-title"
              type="text"
              value={title}
              onChange={(e) => {
                setIsDirty(true);
                setTitle(e.target.value);
              }}
              className="w-full px-3 py-2 border border-border-ui rounded-control text-[16px] sm:text-sm bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <NativeSelect
              id="admin-resume-template"
              label="Template"
              selectSize="sm"
              value={templateId}
              onChange={(e) => {
                setIsDirty(true);
                setTemplateId(e.target.value);
              }}
            >
              {!templates.some((t) => t.slug === templateId) && templateId && (
                <option value={templateId}>{templateId} (archived / inactive)</option>
              )}
              {templates.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                  {'isActive' in t && t.isActive === false ? ' (Hidden)' : ''}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              id="admin-resume-status"
              label="Status"
              selectSize="sm"
              value={status}
              onChange={(e) => {
                setIsDirty(true);
                setStatus(e.target.value as 'draft' | 'published');
              }}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </NativeSelect>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-ink-subtle cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => {
                setIsDirty(true);
                setIsPublic(e.target.checked);
              }}
            />
            Public share link enabled
          </label>

          <div>
            <label htmlFor="admin-resume-json" className="block text-xs font-semibold text-ink mb-1">
              Resume Content (JSON)
            </label>
            <textarea
              id="admin-resume-json"
              rows={16}
              spellCheck={false}
              value={contentJson}
              onChange={(e) => {
                setIsDirty(true);
                setContentJson(e.target.value);
              }}
              className="w-full font-mono text-[16px] sm:text-xs p-3 border border-border-ui rounded-control bg-ink text-emerald-300 focus:outline-none focus:ring-2 focus:ring-accent/25"
            />
            {jsonError && <p className="text-xs text-danger mt-1">{jsonError}</p>}
          </div>

          {/* Automatic Backup & Version History */}
          {r.versions && r.versions.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Recent Versions & Admin Backups ({r.versions.length})
              </h3>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {r.versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between text-xs p-2 rounded bg-slate-50 border border-slate-100"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-800">
                        v{v.versionNumber}
                        {v.versionName ? ` — ${v.versionName}` : ''}
                      </span>
                      {v.changesSummary && (
                        <p className="text-[11px] text-slate-500 truncate">{v.changesSummary}</p>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 flex-shrink-0 ml-2">
                      {new Date(v.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Live Preview */}
        <div className="xl:col-span-7 bg-slate-200/70 rounded-xl border border-slate-200 p-4 sm:p-6 overflow-x-auto">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-3">
            <Eye className="w-3.5 h-3.5" />
            Rendered Resume Preview
          </div>
          {previewResume ? (
            <div className="bg-white shadow-lg rounded overflow-hidden mx-auto min-w-[680px]">
              <ResumePreview resume={previewResume} />
            </div>
          ) : (
            <div className="p-8 bg-white rounded text-center text-sm text-slate-400">
              Unable to preview resume content.
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={confirmDeleteRestore}
        onClose={() => {
          if (!deleteOrRestoreMutation.isPending) setConfirmDeleteRestore(false);
        }}
        disableClose={deleteOrRestoreMutation.isPending}
        title={r.deletedAt ? 'Restore resume?' : 'Soft-delete resume?'}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-muted leading-relaxed">
            {r.deletedAt
              ? `Restore "${r.title}" back to ${r.user.email}'s active resumes?`
              : `Soft-delete "${r.title}" owned by ${r.user.email}? It will be hidden from the user until restored.`}
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              disabled={deleteOrRestoreMutation.isPending}
              onClick={() => setConfirmDeleteRestore(false)}
            >
              Cancel
            </Button>
            <Button
              variant={r.deletedAt ? 'primary' : 'danger'}
              loading={deleteOrRestoreMutation.isPending}
              onClick={() => deleteOrRestoreMutation.mutate(Boolean(r.deletedAt))}
            >
              {r.deletedAt ? 'Restore resume' : 'Soft delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminResumeDetailPage;
