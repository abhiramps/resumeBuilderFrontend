/**
 * Share Page
 * Resume sharing interface with public URL, analytics, and confirmation modal for revoke.
 */

import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSharing } from '../hooks/useSharing';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { Modal } from '../components/UI/Modal';
import { BrandMark } from '../components/UI/BrandMark';
import { InlineAlert } from '../components/UI/InlineAlert';
import { presentError } from '../utils/errorMessages';
import { useToast } from '../contexts/ToastContext';
import { ArrowLeft, Copy, Check, Globe, Lock, Eye, Calendar, ExternalLink } from 'lucide-react';
import { SEO } from '../components/common/SEO';

export const SharePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const {
    shareLink,
    isShared,
    analytics,
    isLoading,
    isQueryError,
    error,
    createShareLink,
    revokeShareLink,
    getAnalytics,
    refetchShare,
    clearError,
  } = useSharing(id!);

  const [copied, setCopied] = useState(false);
  const [isCreatingShare, setIsCreatingShare] = useState(false);
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (id && isShared) {
      getAnalytics();
    }
  }, [id, isShared]);

  const handleCreateShare = async () => {
    if (isCreatingShare) return;
    setIsCreatingShare(true);
    try {
      await createShareLink();
    } catch (err) {
      console.error('Failed to create share link:', err);
    } finally {
      setIsCreatingShare(false);
    }
  };

  const handleConfirmRevoke = async () => {
    setRevokeError(null);
    setIsRevoking(true);
    try {
      await revokeShareLink();
      setShowRevokeConfirm(false);
    } catch (err: unknown) {
      console.error('Failed to revoke share link:', err);
      setRevokeError(
        presentError(err, { fallbackMessage: 'Failed to revoke public link. Please try again.' })
          .message
      );
    } finally {
      setIsRevoking(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareLink?.publicUrl) return;
    try {
      await navigator.clipboard.writeText(shareLink.publicUrl);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
      toast.error('Could not copy link automatically. Select and copy the URL manually.', {
        title: 'Clipboard unavailable',
      });
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SEO title="Share resume" noindex />

      <header className="h-16 bg-surface border-b border-border-ui sticky top-0 z-20">
        <div className="max-w-4xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(`/editor/${id}`)}
              aria-label="Back to editor"
              className="w-10 h-10 -ml-1 rounded-control flex items-center justify-center text-ink hover:bg-canvas transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[18px] font-bold text-ink truncate">Share resume</h1>
          </div>
          <BrandMark size="sm" showText={false} />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {error && (
          <InlineAlert
            variant="error"
            title={isQueryError ? 'Unable to load sharing settings' : 'Sharing action failed'}
            message={error}
            action={
              isQueryError
                ? { label: 'Try again', icon: 'retry', onClick: () => void refetchShare() }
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

        {!isLoading && !isQueryError && !isShared && (
          <div className="bg-surface border border-border-ui rounded-card p-8 text-center max-w-xl mx-auto space-y-4">
            <div className="mx-auto w-12 h-12 bg-accent-soft rounded-control flex items-center justify-center text-accent">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-[20px] font-bold text-ink">This resume is private</h2>
              <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
                Create a public read-only link so recruiters can view or print your resume without signing in.
              </p>
            </div>
            <div className="pt-2">
              <Button variant="primary" loading={isCreatingShare} onClick={handleCreateShare}>
                <Globe className="w-4 h-4 mr-2" />
                Create public link
              </Button>
            </div>
          </div>
        )}

        {!isLoading && isShared && shareLink && (
          <div className="space-y-6">
            <div className="bg-surface border border-border-ui rounded-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-soft text-success text-[12px] font-semibold">
                  <Globe className="w-3.5 h-3.5" />
                  Public link active
                </span>
              </div>

              <p className="text-[14px] text-ink-muted">
                Anyone with this link can view the latest saved version of your resume.
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Input
                  value={shareLink.publicUrl}
                  readOnly
                  aria-label="Public resume link"
                  onFocus={(e) => e.currentTarget.select()}
                  containerClassName="flex-1"
                />
                <div className="flex gap-2">
                  <Button variant={copied ? 'primary' : 'soft'} onClick={handleCopyLink}>
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 mr-1.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-1.5" />
                        Copy link
                      </>
                    )}
                  </Button>
                  <a
                    href={shareLink.publicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center px-4 min-h-[44px] rounded-control border border-border-ui bg-surface text-[14px] font-semibold text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <ExternalLink className="w-4 h-4 mr-1.5" />
                    Open
                  </a>
                </div>
              </div>

              <div className="pt-4 border-t border-border-ui">
                <button
                  type="button"
                  onClick={() => setShowRevokeConfirm(true)}
                  className="inline-flex items-center min-h-[40px] px-1 text-[14px] font-semibold text-danger hover:underline rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                >
                  Revoke public access…
                </button>
              </div>
            </div>

            {analytics && (
              <div className="bg-surface border border-border-ui rounded-card p-6 space-y-5">
                <h2 className="text-[18px] font-bold text-ink">Link analytics</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-card bg-canvas border border-border-ui p-4">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-muted mb-1">
                      <Eye className="w-4 h-4 text-accent" />
                      <span>Total views</span>
                    </div>
                    <p className="text-[28px] font-bold text-ink">{analytics.viewCount || 0}</p>
                  </div>
                  <div className="rounded-card bg-canvas border border-border-ui p-4">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-muted mb-1">
                      <Globe className="w-4 h-4 text-success" />
                      <span>Link status</span>
                    </div>
                    <p className="text-[20px] font-bold text-success mt-2">Active</p>
                  </div>
                  <div className="rounded-card bg-canvas border border-border-ui p-4">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-muted mb-1">
                      <Calendar className="w-4 h-4 text-accent" />
                      <span>Last viewed</span>
                    </div>
                    <p className="text-[16px] font-bold text-ink mt-2">
                      {analytics.lastViewedAt
                        ? new Date(analytics.lastViewedAt).toLocaleDateString()
                        : 'Never'}
                    </p>
                  </div>
                </div>

                {analytics.viewsByDate && analytics.viewsByDate.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <h3 className="text-[13px] font-semibold uppercase tracking-wider text-ink-muted">
                      Views by date
                    </h3>
                    {analytics.viewsByDate.map((view) => {
                      const dateMatch = view.date.match(/^(\d{4})-(\d{2})-(\d{2})/);
                      const formattedDate = dateMatch
                        ? new Date(
                            Number(dateMatch[1]),
                            Number(dateMatch[2]) - 1,
                            Number(dateMatch[3])
                          ).toLocaleDateString()
                        : new Date(view.date).toLocaleDateString();
                      return (
                        <div
                          key={view.date}
                          className="flex items-center justify-between py-2.5 px-3.5 bg-canvas rounded-control text-[13px]"
                        >
                          <span className="text-ink font-medium">{formattedDate}</span>
                          <span className="text-ink-muted tabular-nums">{view.count} views</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <Modal
        isOpen={showRevokeConfirm}
        onClose={() => {
          if (!isRevoking) {
            setShowRevokeConfirm(false);
            setRevokeError(null);
          }
        }}
        disableClose={isRevoking}
        title="Revoke public link"
        size="sm"
      >
        <div className="space-y-4">
          {revokeError && (
            <InlineAlert
              variant="error"
              message={revokeError}
              onDismiss={() => setRevokeError(null)}
            />
          )}
          <p className="text-[14px] text-ink-muted leading-relaxed">
            Anyone who currently has this URL will no longer be able to view your resume.
            You can create a new link again at any time.
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              disabled={isRevoking}
              onClick={() => {
                setShowRevokeConfirm(false);
                setRevokeError(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmRevoke} loading={isRevoking}>
              Revoke access
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
