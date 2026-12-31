import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AppApiError, normalizeError } from '../utils/apiError';

export interface UpgradePromptPayload {
  resource?: 'resumes' | 'ai_imports' | 'ai_ats_checks' | 'premium_templates' | string;
  title?: string;
  message?: string;
  used?: number;
  limit?: number;
  plan?: string;
  resetsAt?: string;
  upgradeUrl?: string;
}

interface UpgradePromptContextType {
  prompt: UpgradePromptPayload | null;
  showUpgradePrompt: (input: AppApiError | UpgradePromptPayload | unknown) => void;
  closeUpgradePrompt: () => void;
}

const UpgradePromptContext = createContext<UpgradePromptContextType | undefined>(undefined);

export const UpgradePromptProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prompt, setPrompt] = useState<UpgradePromptPayload | null>(null);

  const showUpgradePrompt = useCallback(
    (input: AppApiError | UpgradePromptPayload | unknown) => {
      if (input instanceof AppApiError || (input && typeof input === 'object' && 'code' in input)) {
        const apiErr = normalizeError(input);
        const details = apiErr.details;
        setPrompt({
          resource:
            details?.resource ||
            (apiErr.code === 'RESUME_LIMIT_REACHED'
              ? 'resumes'
              : apiErr.code === 'AI_QUOTA_EXCEEDED'
              ? 'ai_ats_checks'
              : apiErr.code === 'PREMIUM_TEMPLATE_REQUIRED'
              ? 'premium_templates'
              : undefined),
          message: apiErr.message,
          used: details?.used ?? details?.quota?.used,
          limit: details?.limit ?? details?.quota?.limit,
          plan: details?.plan,
          resetsAt: details?.resetsAt,
          upgradeUrl: details?.upgradeUrl || '/pricing',
        });
        return;
      }

      if (input && typeof input === 'object') {
        const payload = input as UpgradePromptPayload;
        setPrompt({
          upgradeUrl: '/pricing',
          ...payload,
        });
        return;
      }

      setPrompt({
        title: 'Upgrade your plan',
        message: 'Unlock higher quotas and Pro templates with an upgraded plan.',
        upgradeUrl: '/pricing',
      });
    },
    []
  );

  const closeUpgradePrompt = useCallback(() => {
    setPrompt(null);
  }, []);

  const value = useMemo(
    () => ({ prompt, showUpgradePrompt, closeUpgradePrompt }),
    [prompt, showUpgradePrompt, closeUpgradePrompt]
  );

  return (
    <UpgradePromptContext.Provider value={value}>{children}</UpgradePromptContext.Provider>
  );
};

export function useUpgradePrompt(): UpgradePromptContextType {
  const ctx = useContext(UpgradePromptContext);
  if (!ctx) {
    throw new Error('useUpgradePrompt must be used within an UpgradePromptProvider');
  }
  return ctx;
}
