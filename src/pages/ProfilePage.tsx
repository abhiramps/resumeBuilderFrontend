/**
 * Profile / Account Settings Page
 * Matches Web-Profile & Mobile-Profile with explicit account-only clarity
 * and a dedicated confirmation modal for permanent account deletion.
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { authService } from '../services/auth.service';
import { AppShell } from '../components/Layout/AppShell';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { Modal } from '../components/UI/Modal';
import { useReplayTutorial } from '../components/Tutorial';
import { SEO } from '../components/common/SEO';
import { Check } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, refreshAuth } = useAuth();
  const { resumes } = useResumeBackend();
  const { replayTutorial } = useReplayTutorial();

  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setFormData({
      fullName: user?.fullName || '',
      email: user?.email || '',
    });
  }, [user?.fullName, user?.email]);

  const handleChange =
    (field: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({
        ...prev,
        [field]: e.target.value,
      }));
      if (saveMessage) setSaveMessage(null);
      if (saveError) setSaveError(null);
    };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formData.fullName.trim();
    if (!trimmedName) {
      setSaveError('Full name cannot be empty.');
      return;
    }
    setIsSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      await authService.updateProfile({ fullName: trimmedName });
      await refreshAuth().catch(() => {});
      setSaveMessage('Account details saved.');
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      setSaveError(err?.message || 'Failed to save account details. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const handleConfirmDeleteAccount = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await authService.deleteAccount();
      await logout({ localOnly: true }).catch(() => {});
      navigate('/login');
    } catch (err: any) {
      console.error('Failed to delete account:', err);
      setDeleteError(err?.message || 'Failed to delete account. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell activeNav="profile">
      <SEO title="Account settings" noindex />

      <div className="max-w-[540px] mx-auto pt-2 sm:pt-6">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
          Account settings
        </h1>
        <p className="text-[14px] sm:text-[15px] text-ink-muted mt-1.5">
          Changes here only affect your account.
        </p>

        <form onSubmit={handleSave} className="mt-7 space-y-5">
          <Input
            id="fullName"
            label="Full name"
            type="text"
            value={formData.fullName}
            onChange={handleChange('fullName')}
            placeholder="Your full name"
          />

          <Input
            id="email"
            label="Email address"
            type="email"
            value={formData.email}
            readOnly
            disabled
            helperText="Managed by your sign-in provider."
            placeholder="you@example.com"
          />

          {saveError && (
            <div
              role="alert"
              className="rounded-control bg-danger-soft border border-danger/25 px-3.5 py-2.5 text-[13px] font-medium text-danger"
            >
              {saveError}
            </div>
          )}

          {saveMessage && (
            <div className="flex items-center gap-2 text-[13px] font-medium text-success bg-success-soft px-3.5 py-2.5 rounded-control">
              <Check className="w-4 h-4 flex-shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}

          <div className="pt-3 space-y-3">
            <Button type="submit" variant="primary" fullWidth loading={isSaving}>
              Save changes
            </Button>

            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={() => {
                  replayTutorial();
                  if (resumes.length > 0) {
                    const latest = [...resumes].sort(
                      (a, b) =>
                        new Date(b.updatedAt || b.createdAt).getTime() -
                        new Date(a.updatedAt || a.createdAt).getTime()
                    )[0];
                    navigate(`/editor/${latest.id}?tab=edit&tour=1`);
                  } else {
                    navigate('/dashboard?tour=1');
                  }
                }}
              >
                Replay tour
              </Button>
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={handleSignOut}
              >
                Sign out
              </Button>
            </div>
          </div>
        </form>

        <div className="mt-10 pt-2">
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('');
              setShowDeleteModal(true);
            }}
            className="text-[14px] font-semibold text-danger hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger rounded-control py-1"
          >
            Delete account...
          </button>
        </div>
      </div>

      {/* Separate Delete Account Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          if (!isDeleting) {
            setShowDeleteModal(false);
            setDeleteError(null);
          }
        }}
        title="Delete your account permanently"
        size="sm"
      >
        <div className="space-y-4">
          {deleteError && (
            <div
              role="alert"
              className="rounded-control bg-danger-soft border border-danger/25 px-3.5 py-2.5 text-[13px] font-medium text-danger"
            >
              {deleteError}
            </div>
          )}
          <p className="text-[14px] text-ink-muted leading-relaxed">
            Deleting your account permanently removes your profile, all saved resumes,
            version history, and shared links. This action cannot be undone.
          </p>

          <Input
            label='Type "DELETE" to confirm'
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="DELETE"
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              onClick={() => setShowDeleteModal(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmDeleteAccount}
              disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
              loading={isDeleting}
            >
              Delete account
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
};
