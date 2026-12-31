import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Resume } from '../types/resume.types';
import type { AtsAnalysisResult, AtsQuota, AtsSuggestion } from '../types/ats.types';
import { atsService, AtsAnalysisError } from '../services/ats.service';
import { useResumeBackend } from '../contexts/ResumeBackendContext';
import { frontendResumeToBackendContent } from '../utils/resumeConverter';
import {
  buildAtsPayload,
  buildSuggestionUpdate,
  canApplySuggestion,
  hashAtsContent,
} from '../utils/atsPayload';

interface CachedAnalysis {
  contentHash: string;
  jobDescription: string;
  result: AtsAnalysisResult;
  applied: string[];
  dismissed: string[];
}

const cacheKey = (resumeId: string) => `ats-analysis:${resumeId}`;

const readCache = (resumeId?: string): CachedAnalysis | null => {
  if (!resumeId) return null;
  try {
    const raw = localStorage.getItem(cacheKey(resumeId));
    return raw ? (JSON.parse(raw) as CachedAnalysis) : null;
  } catch {
    return null;
  }
};

const writeCache = (resumeId: string | undefined, value: CachedAnalysis | null) => {
  if (!resumeId) return;
  try {
    if (value) localStorage.setItem(cacheKey(resumeId), JSON.stringify(value));
    else localStorage.removeItem(cacheKey(resumeId));
  } catch {
    // Storage full / unavailable: caching is best-effort
  }
};

interface UseAtsAnalysisArgs {
  resume: Resume;
  resumeId?: string;
  ruleScore: number;
  dispatch: React.Dispatch<any>;
}

export interface UseAtsAnalysis {
  result: AtsAnalysisResult | null;
  jobDescription: string;
  /** Job description used for the cached AI result */
  ranJobDescription: string;
  setJobDescription: (value: string) => void;
  isRunning: boolean;
  error: AtsAnalysisError | null;
  quota: AtsQuota | null;
  /** The resume changed since the AI result was generated */
  isStale: boolean;
  appliedIds: ReadonlySet<string>;
  dismissedIds: ReadonlySet<string>;
  run: () => Promise<void>;
  canApply: (s: AtsSuggestion) => boolean;
  /** Applies a suggestion's rewrite (optionally edited, e.g. placeholders filled in). */
  apply: (s: AtsSuggestion, text?: string) => boolean;
  dismiss: (s: AtsSuggestion) => void;
  clear: () => void;
}

/**
 * Drives the on-demand AI ATS analysis: runs the request, caches the result per resume in
 * localStorage, tracks staleness against the current content, and applies rewrites through the
 * normal resume reducer (so undo/redo and auto-save keep working).
 */
export const useAtsAnalysis = ({
  resume,
  resumeId,
  ruleScore,
  dispatch,
}: UseAtsAnalysisArgs): UseAtsAnalysis => {
  const { currentResume, updateResume } = useResumeBackend();
  const [cached, setCached] = useState<CachedAnalysis | null>(() => readCache(resumeId));
  const [jobDescription, setJobDescription] = useState<string>(() => readCache(resumeId)?.jobDescription || '');
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<AtsAnalysisError | null>(null);
  const [quotaOverride, setQuotaOverride] = useState<AtsQuota | null>(null);
  const rebaseNextChange = useRef(false);

  // Load the cached analysis when switching resumes
  useEffect(() => {
    const c = readCache(resumeId);
    setCached(c);
    setJobDescription(c?.jobDescription || '');
    setError(null);
    setQuotaOverride(null);
  }, [resumeId]);

  const currentHash = useMemo(
    () => hashAtsContent(resume),
    // personalInfo + sections are all the AI sees
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resume.personalInfo, resume.sections]
  );

  const persist = useCallback(
    (next: CachedAnalysis | null) => {
      setCached(next);
      writeCache(resumeId, next);
    },
    [resumeId]
  );

  // After the user applies a suggestion the content legitimately changes; keep the AI result "fresh".
  useEffect(() => {
    if (rebaseNextChange.current && cached) {
      rebaseNextChange.current = false;
      if (cached.contentHash !== currentHash) persist({ ...cached, contentHash: currentHash });
    }
  }, [currentHash, cached, persist]);

  const run = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);
    setError(null);
    try {
      const payload = buildAtsPayload(resume, { resumeId, jobDescription, ruleScore });
      const result = await atsService.analyze(payload);
      setQuotaOverride(result.meta.aiQuota);
      persist({
        contentHash: hashAtsContent(resume),
        jobDescription: jobDescription.trim(),
        result,
        applied: [],
        dismissed: [],
      });
    } catch (err) {
      const e = err instanceof AtsAnalysisError ? err : new AtsAnalysisError('AI analysis failed', 'UNKNOWN');
      if (e.quota) setQuotaOverride(e.quota);
      setError(e);
    } finally {
      setIsRunning(false);
    }
  }, [isRunning, resume, resumeId, jobDescription, ruleScore, persist]);

  const canApply = useCallback((s: AtsSuggestion) => canApplySuggestion(resume, s), [resume]);

  const apply = useCallback(
    (s: AtsSuggestion, text?: string): boolean => {
      if (!cached) return false;
      const update = buildSuggestionUpdate(resume, s, text ?? s.rewrite ?? '');
      if (!update) return false;
      rebaseNextChange.current = true;
      dispatch({ type: 'UPDATE_SECTION', payload: { id: update.sectionId, updates: { content: update.content } } });
      if (currentResume) {
        const updatedResume: Resume = {
          ...resume,
          sections: resume.sections.map((sec) =>
            sec.id === update.sectionId ? { ...sec, content: update.content } : sec
          ),
        };
        const content = frontendResumeToBackendContent(updatedResume);
        Promise.resolve(updateResume({ content })).catch(() => {});
      }
      persist({ ...cached, applied: Array.from(new Set([...cached.applied, s.id])) });
      return true;
    },
    [cached, resume, dispatch, currentResume, updateResume, persist]
  );

  const dismiss = useCallback(
    (s: AtsSuggestion) => {
      if (!cached) return;
      persist({ ...cached, dismissed: Array.from(new Set([...cached.dismissed, s.id])) });
    },
    [cached, persist]
  );

  const clear = useCallback(() => {
    persist(null);
    setError(null);
  }, [persist]);

  return {
    result: cached?.result ?? null,
    jobDescription,
    ranJobDescription: cached?.jobDescription ?? '',
    setJobDescription,
    isRunning,
    error,
    quota: quotaOverride ?? cached?.result.meta.aiQuota ?? null,
    isStale: Boolean(cached && cached.contentHash !== currentHash),
    appliedIds: new Set(cached?.applied ?? []),
    dismissedIds: new Set(cached?.dismissed ?? []),
    run,
    canApply,
    apply,
    dismiss,
    clear,
  };
};
