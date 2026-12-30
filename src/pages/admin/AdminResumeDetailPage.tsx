import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Trash2, RotateCcw, Eye } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { useTemplates } from '../../hooks/useTemplates';
import { backendToFrontendResume } from '../../utils/resumeConverter';
import { ResumePreview } from '../../components/Preview/ResumePreview';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { presentError } from '../../utils/errorMessages';

export const AdminResumeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { templates } = useTemplates();

  const [title, setTitle] = useState('');
  const [templateId, setTemplateId] = useState('professional');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [isPublic, setIsPublic] = useState(false);
  const [contentJson, setContentJson] = useState('{}');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const resumeQuery = useQuery({
    queryKey: ['admin', 'resumes', id],
    queryFn: () => adminService.getResume(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (resumeQuery.data) {
      setTitle(resumeQuery.data.title);
      setTemplateId(resumeQuery.data.templateId);
      setStatus(resumeQuery.data.status === 'published' ? 'published' : 'draft');
      setIsPublic(resumeQuery.data.isPublic);
      setContentJson(JSON.stringify(resumeQuery.data.content || {}, null, 2));
    }
  }, [resumeQuery.data]);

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
      queryClient.invalidateQueries({ queryKey: ['admin', 'resumes'] });
      setFeedback({
        type: 'success',
        message: 'Resume updated (automatic backup version saved).',
      });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message || 'Failed to update resume.' });
    },
  });

  const deleteOrRestoreMutation = useMutation({
    mutationFn: (restore: boolean) =>
      restore ? adminService.restoreResume(id!) : adminService.deleteResume(id!),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'resumes'] });
      setFeedback({ type: 'success', message: res.message });
    },
    onError: (err: any) => {
      setFeedback({ type: 'error', message: err.message || 'Action failed.' });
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
        <div className="flex items-center gap-3">
          <Link
            to="/admin/resumes"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{r.title}</h1>
            <p className="text-xs text-slate-500">
              Owner:{' '}
              <Link to={`/admin/users/${r.user.id}`} className="text-blue-600 hover:underline">
                {r.user.fullName || r.user.email}
              </Link>{' '}
              • v{r.version}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => deleteOrRestoreMutation.mutate(Boolean(r.deletedAt))}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border ${
              r.deletedAt
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-rose-200 bg-rose-50 text-rose-700'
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

          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || Boolean(jsonError)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg"
          >
            <Save className="w-4 h-4" />
            {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Metadata + Content Editor */}
        <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Metadata & Content</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Template</label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              >
                {!templates.some((t) => t.slug === templateId) && templateId && (
                  <option value={templateId}>{templateId} (archived / inactive)</option>
                )}
                {templates.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            Public share link enabled
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Resume Content (JSON)
            </label>
            <textarea
              rows={16}
              value={contentJson}
              onChange={(e) => setContentJson(e.target.value)}
              className="w-full font-mono text-xs p-3 border border-slate-200 rounded-lg bg-slate-900 text-emerald-300"
            />
            {jsonError && <p className="text-xs text-rose-600 mt-1">{jsonError}</p>}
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
            <div className="bg-white shadow-lg rounded overflow-hidden mx-auto">
              <ResumePreview resume={previewResume} />
            </div>
          ) : (
            <div className="p-8 bg-white rounded text-center text-sm text-slate-400">
              Unable to preview resume content.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminResumeDetailPage;
