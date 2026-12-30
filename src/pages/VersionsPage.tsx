/**
 * Versions Page
 * Clean version history and snapshot restore interface.
 */

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useVersionsManagement as useVersions } from '../hooks/useVersions';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { Modal } from '../components/UI/Modal';
import { InlineAlert } from '../components/UI/InlineAlert';
import { ArrowLeft, Clock, RotateCcw, Plus, Eye } from 'lucide-react';
import type { ResumeVersion } from '../types/version.types';
import { SEO } from '../components/common/SEO';

export const VersionsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { loadResume } = useResumeBackend();
  const {
    versions,
    isLoading,
    isQueryError,
    error,
    listVersions,
    createVersion,
    restoreVersion,
    clearError,
  } = useVersions(id!);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [versionName, setVersionName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<ResumeVersion | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [versionToRestore, setVersionToRestore] = useState<ResumeVersion | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    if (id) {
      listVersions();
    }
  }, [id]);

  const handleCreateVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionName.trim()) return;
    setCreateError(null);
    setIsCreating(true);
    try {
      await createVersion(versionName.trim());
      setShowCreateModal(false);
      setVersionName('');
    } catch (err: any) {
      console.error('Failed to create version:', err);
      setCreateError(err?.message || 'Failed to save snapshot. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!versionToRestore) return;
    setRestoreError(null);
    setIsRestoring(true);
    try {
      await restoreVersion(versionToRestore.id);
      if (id) await loadResume(id, { force: true });
      setVersionToRestore(null);
      navigate(`/editor/${id}`);
    } catch (err: any) {
      console.error('Failed to restore version:', err);
      setRestoreError(err?.message || 'Failed to restore snapshot. Please try again.');
    } finally {
      setIsRestoring(false);
    }
  };

  const latestVersionId = versions[0]?.id;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SEO title="Version history" noindex />

      <header className="h-16 bg-surface border-b border-border-ui sticky top-0 z-20">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(`/editor/${id}`)}
              aria-label="Back to editor"
              className="w-10 h-10 -ml-1 rounded-control flex items-center justify-center text-ink hover:bg-canvas transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[18px] font-bold text-ink truncate">Version history</h1>
          </div>

          <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Save snapshot
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        {error && (
          <InlineAlert
            variant="error"
            title={isQueryError ? 'Unable to load version history' : 'Action failed'}
            message={error}
            action={
              isQueryError
                ? { label: 'Try again', icon: 'retry', onClick: () => void listVersions() }
                : undefined
            }
            onDismiss={!isQueryError ? clearError : undefined}
          />
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-accent border-t-transparent" />
          </div>
        )}

        {!isLoading && !isQueryError && versions.length === 0 && (
          <div className="bg-surface border border-border-ui rounded-card p-8 text-center max-w-xl mx-auto space-y-4">
            <div className="w-12 h-12 rounded-control bg-accent-soft text-accent flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-[20px] font-bold text-ink">No snapshots yet</h2>
              <p className="text-[14px] text-ink-muted mt-1.5">
                Save snapshots before tailoring your resume for a new role so you can always revert cleanly.
              </p>
            </div>
            <div className="pt-2">
              <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4 mr-1.5" />
                Create first snapshot
              </Button>
            </div>
          </div>
        )}

        {!isLoading && versions.length > 0 && (
          <div className="space-y-3.5">
            {versions.map((version, index) => (
              <div
                key={version.id}
                className="bg-surface border border-border-ui rounded-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-[16px] font-bold text-ink">
                      {version.versionName || `Version ${version.versionNumber}`}
                    </h2>
                    {index === 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-success-soft text-success text-[12px] font-semibold">
                        Latest
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-ink-muted mt-1 flex items-center gap-2 flex-wrap">
                    <span>{new Date(version.createdAt).toLocaleString()}</span>
                    {version.templateId && (
                      <>
                        <span>·</span>
                        <span className="capitalize">
                          {version.templateId === 'professional-sample-1'
                            ? 'Technical'
                            : version.templateId}
                        </span>
                      </>
                    )}
                    {version.changesSummary && (
                      <>
                        <span>·</span>
                        <span>{version.changesSummary}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSelectedVersion(version);
                      setShowPreviewModal(true);
                    }}
                  >
                    <Eye className="w-4 h-4 mr-1.5" />
                    Inspect
                  </Button>
                  {index !== 0 && (
                    <Button
                      variant="soft"
                      size="sm"
                      onClick={() => setVersionToRestore(version)}
                    >
                      <RotateCcw className="w-4 h-4 mr-1.5" />
                      Restore
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Snapshot Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          if (!isCreating) {
            setShowCreateModal(false);
            setCreateError(null);
          }
        }}
        title="Save version snapshot"
        size="sm"
      >
        <form onSubmit={handleCreateVersion} className="space-y-4">
          {createError && (
            <div
              role="alert"
              className="rounded-control bg-danger-soft border border-danger/25 px-3.5 py-2.5 text-[13px] font-medium text-danger"
            >
              {createError}
            </div>
          )}
          <Input
            label="Snapshot name"
            value={versionName}
            onChange={(e) => setVersionName(e.target.value)}
            placeholder="e.g., Tailored for Stripe backend role"
            autoFocus
            required
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isCreating}
              onClick={() => {
                setShowCreateModal(false);
                setCreateError(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!versionName.trim()} loading={isCreating}>
              Save snapshot
            </Button>
          </div>
        </form>
      </Modal>

      {/* Inspect Snapshot Modal */}
      <Modal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        title={selectedVersion?.versionName || 'Snapshot data'}
        size="lg"
      >
        {selectedVersion && (
          <div className="space-y-4">
            <p className="text-[13px] text-ink-muted">
              Saved on {new Date(selectedVersion.createdAt).toLocaleString()}
            </p>
            <div className="border border-border-ui rounded-control p-4 bg-canvas max-h-[50vh] overflow-auto">
              <pre className="text-[12px] text-ink whitespace-pre-wrap">
                {JSON.stringify(selectedVersion.content, null, 2)}
              </pre>
            </div>
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setShowPreviewModal(false)}>
                Close
              </Button>
              {selectedVersion.id !== latestVersionId && (
                <Button
                  variant="primary"
                  onClick={() => {
                    setShowPreviewModal(false);
                    setRestoreError(null);
                    setVersionToRestore(selectedVersion);
                  }}
                >
                  <RotateCcw className="w-4 h-4 mr-1.5" />
                  Restore snapshot
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Restore Confirmation Modal */}
      <Modal
        isOpen={!!versionToRestore}
        onClose={() => {
          if (!isRestoring) {
            setVersionToRestore(null);
            setRestoreError(null);
          }
        }}
        title="Restore this snapshot"
        size="sm"
      >
        <div className="space-y-4">
          {restoreError && (
            <div
              role="alert"
              className="rounded-control bg-danger-soft border border-danger/25 px-3.5 py-2.5 text-[13px] font-medium text-danger"
            >
              {restoreError}
            </div>
          )}
          <p className="text-[14px] text-ink-muted leading-relaxed">
            Restoring{' '}
            <span className="font-semibold text-ink">
              {versionToRestore?.versionName || `Version ${versionToRestore?.versionNumber}`}
            </span>{' '}
            will replace the current resume content with this saved snapshot.
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              disabled={isRestoring}
              onClick={() => {
                setVersionToRestore(null);
                setRestoreError(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmRestore} loading={isRestoring}>
              Restore snapshot
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
