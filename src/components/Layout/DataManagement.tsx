import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, Trash2 } from 'lucide-react';
import { useResumeContext } from '../../contexts/ResumeContext';
import { useResumeBackend } from '../../contexts/ResumeBackendContext';
import { downloadResumeJSON, importResumeFromFile } from '../../utils/jsonExporter';
import { frontendResumeToBackendContent } from '../../utils/resumeConverter';
import { createDefaultResume } from '../../constants/defaultResume';
import { presentError } from '../../utils/errorMessages';
import { Button } from '../UI/Button';
import { InlineAlert } from '../UI/InlineAlert';

export const DataManagement: React.FC = () => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const showMessage = (type: 'success' | 'error', text: string) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setMessage({ type, text });
    timerRef.current = window.setTimeout(() => {
      setMessage(null);
      timerRef.current = null;
    }, 4000);
  };

  const handleExport = () => {
    try {
      downloadResumeJSON(resume);
      showMessage('success', 'Resume JSON downloaded.');
    } catch {
      showMessage('error', 'Failed to export resume JSON.');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isBusy) return;

    setIsBusy(true);
    try {
      const result = await importResumeFromFile(file);

      if (result.success && result.resume) {
        const importedResume = {
          ...result.resume,
          id: resume.id,
        };
        dispatch({ type: 'SET_RESUME', payload: importedResume });
        if (currentResume) {
          await updateResume({
            templateId: importedResume.template,
            content: frontendResumeToBackendContent(importedResume),
          });
        }
        showMessage('success', 'Resume imported successfully.');
      } else {
        showMessage('error', result.error || 'Failed to import resume.');
      }
    } catch (error) {
      const presented = presentError(error, {
        fallbackMessage: 'Failed to save imported resume to server. Your changes were applied locally.',
      });
      showMessage('error', presented.message);
    } finally {
      setIsBusy(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const confirmReset = async () => {
    if (isBusy) return;
    setIsBusy(true);
    const defaultResume = {
      ...createDefaultResume(),
      id: resume.id,
    };
    dispatch({ type: 'SET_RESUME', payload: defaultResume });
    setShowResetConfirm(false);
    try {
      if (currentResume) {
        await updateResume({
          templateId: defaultResume.template,
          content: frontendResumeToBackendContent(defaultResume),
        });
      }
      showMessage('success', 'Resume reset to default template.');
    } catch (error) {
      const presented = presentError(error, {
        fallbackMessage: 'Failed to save reset to server. Applied locally.',
      });
      showMessage('error', presented.message);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-[14px] text-ink-muted leading-relaxed">
        Back up your resume as a portable JSON file, restore an earlier backup, or reset to starter content.
      </p>

      {message && (
        <InlineAlert
          variant={message.type}
          message={message.text}
          onDismiss={() => setMessage(null)}
        />
      )}

      <div className="space-y-2.5">
        <Button
          type="button"
          variant="primary"
          fullWidth
          disabled={isBusy}
          onClick={handleExport}
          leftIcon={<Download className="w-4 h-4" />}
        >
          Export as JSON
        </Button>

        <Button
          type="button"
          variant="secondary"
          fullWidth
          loading={isBusy}
          onClick={handleImportClick}
          leftIcon={<Upload className="w-4 h-4" />}
        >
          Import from JSON
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        {!showResetConfirm ? (
          <Button
            type="button"
            variant="danger"
            fullWidth
            disabled={isBusy}
            onClick={() => setShowResetConfirm(true)}
            leftIcon={<Trash2 className="w-4 h-4" />}
          >
            Reset Resume
          </Button>
        ) : (
          <div className="space-y-3 p-3.5 bg-danger-soft border border-danger/25 rounded-card">
            <p className="text-[13.5px] text-danger font-semibold">
              Reset this resume to starter sample content? Your current edits will be overwritten.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="danger"
                size="sm"
                fullWidth
                loading={isBusy}
                onClick={confirmReset}
              >
                Yes, reset
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth
                disabled={isBusy}
                onClick={() => setShowResetConfirm(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="text-[12.5px] text-ink-muted space-y-1 pt-3 border-t border-border-ui">
        <p>• Export downloads a portable JSON backup of every section and layout setting.</p>
        <p>• Import loads a previously exported ResumeBuildr JSON file into this resume.</p>
        <p>• Reset replaces the resume content with default starter sections.</p>
      </div>
    </div>
  );
};
