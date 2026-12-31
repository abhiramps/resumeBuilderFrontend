/**
 * Resume Backend Context
 * Manages resume state with backend synchronization and auto-save
 */

import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { resumeService } from '../services/resume.service';
import { AppApiError, normalizeError } from '../utils/apiError';
import type {
    ResumeResponse,
    CreateResumeRequest,
    UpdateResumeRequest,
    ResumeListQuery,
    PaginatedResponse,
} from '../types/api.types';

export type BackendSaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

const LOCAL_DRAFT_PREFIX = 'rb_local_draft_';

const saveLocalDraft = (resumeId: string, data: UpdateResumeRequest) => {
    try {
        localStorage.setItem(
            `${LOCAL_DRAFT_PREFIX}${resumeId}`,
            JSON.stringify({ data, savedAt: new Date().toISOString() })
        );
    } catch {
        // Ignore storage quota errors
    }
};

const getLocalDraft = (resumeId: string): { data: UpdateResumeRequest; savedAt: string } | null => {
    try {
        const raw = localStorage.getItem(`${LOCAL_DRAFT_PREFIX}${resumeId}`);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
};

const clearLocalDraft = (resumeId: string) => {
    try {
        localStorage.removeItem(`${LOCAL_DRAFT_PREFIX}${resumeId}`);
    } catch {
        // Ignore
    }
};

interface ResumeBackendContextType {
    currentResume: ResumeResponse | null;
    resumes: ResumeResponse[];
    isLoading: boolean;
    isSaving: boolean;
    saveStatus: BackendSaveStatus;
    lastSavedAt: string | null;
    error: string | null;
    lastError: AppApiError | null;
    loadError: AppApiError | null;
    pagination: PaginatedResponse<ResumeResponse>['pagination'] | null;

    // CRUD operations
    loadResume: (id: string, options?: { force?: boolean }) => Promise<void>;
    prefetchResume: (id: string) => Promise<ResumeResponse | null>;
    getCachedResume: (id: string) => ResumeResponse | null;
    hasFreshCache: (id: string) => boolean;
    updateResume: (data: UpdateResumeRequest) => Promise<void>;
    retrySave: () => Promise<void>;
    createResume: (data: CreateResumeRequest) => Promise<ResumeResponse>;
    deleteResume: (id: string) => Promise<void>;
    duplicateResume: (id: string) => Promise<ResumeResponse>;
    listResumes: (query?: ResumeListQuery) => Promise<void>;

    // Utility methods
    getLocalDraft: (id: string) => { data: UpdateResumeRequest; savedAt: string } | null;
    clearLocalDraft: (id: string) => void;
    clearError: () => void;
    forceSync: () => Promise<void>;
}

interface CachedResumeEntry {
    resume: ResumeResponse;
    fetchedAt: number;
}

const RESUME_CACHE_TTL_MS = 15_000;

const ResumeBackendContext = createContext<ResumeBackendContextType | undefined>(undefined);

export const ResumeBackendProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [currentResume, setCurrentResume] = useState<ResumeResponse | null>(null);
    const [resumes, setResumes] = useState<ResumeResponse[]>([]);
    const [pagination, setPagination] = useState<PaginatedResponse<ResumeResponse>['pagination'] | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<BackendSaveStatus>('saved');
    const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [lastError, setLastError] = useState<AppApiError | null>(null);
    const [loadError, setLoadError] = useState<AppApiError | null>(null);
    const pendingPayloadRef = useRef<UpdateResumeRequest | null>(null);
    const resumeCacheRef = useRef<Map<string, CachedResumeEntry>>(new Map());
    const inFlightLoadsRef = useRef<Map<string, Promise<ResumeResponse>>>(new Map());
    const latestLoadRequestRef = useRef<number>(0);
    const latestSaveRequestRef = useRef<number>(0);

    // Mirror currentResume in a ref so callbacks that need its id don't have to
    // depend on it — keeps their identity stable for downstream memoization.
    const currentResumeRef = useRef(currentResume);
    const setCurrentResumeSync = useCallback((next: ResumeResponse | null) => {
        currentResumeRef.current = next;
        setCurrentResume(next);
    }, []);

    useEffect(() => {
        currentResumeRef.current = currentResume;
    }, [currentResume]);

    const cacheResume = useCallback((resume: ResumeResponse) => {
        if (!resume?.id || !resume.content) return;
        resumeCacheRef.current.set(resume.id, {
            resume,
            fetchedAt: Date.now(),
        });
    }, []);

    const getCachedResume = useCallback((id: string): ResumeResponse | null => {
        return resumeCacheRef.current.get(id)?.resume ?? null;
    }, []);

    const hasFreshCache = useCallback((id: string): boolean => {
        const entry = resumeCacheRef.current.get(id);
        if (!entry) return false;
        return Date.now() - entry.fetchedAt < RESUME_CACHE_TTL_MS;
    }, []);

    /**
     * Fetch a resume by ID with in-flight deduplication and short-lived caching.
     */
    const fetchAndCacheResume = useCallback(
        (id: string, force = false): Promise<ResumeResponse> => {
            if (!force) {
                const inFlight = inFlightLoadsRef.current.get(id);
                if (inFlight) return inFlight;
            }

            const request = resumeService
                .getResume(id)
                .then((resume) => {
                    cacheResume(resume);
                    return resume;
                })
                .finally(() => {
                    if (inFlightLoadsRef.current.get(id) === request) {
                        inFlightLoadsRef.current.delete(id);
                    }
                });

            inFlightLoadsRef.current.set(id, request);
            return request;
        },
        [cacheResume]
    );

    /**
     * Best-effort background prefetch (e.g., on dashboard card hover/pointerdown)
     * so clicking an existing resume opens immediately without a loading flash.
     */
    const prefetchResume = useCallback(
        async (id: string): Promise<ResumeResponse | null> => {
            if (!id) return null;
            const cached = resumeCacheRef.current.get(id);
            if (cached && Date.now() - cached.fetchedAt < RESUME_CACHE_TTL_MS) {
                return cached.resume;
            }
            try {
                return await fetchAndCacheResume(id, false);
            } catch {
                return null;
            }
        },
        [fetchAndCacheResume]
    );

    /**
     * Load a resume by ID
     */
    const loadResume = useCallback(
        async (id: string, options?: { force?: boolean }) => {
            const force = options?.force ?? false;
            const requestToken = ++latestLoadRequestRef.current;
            pendingPayloadRef.current = null;
            setError(null);
            setLastError(null);
            setLoadError(null);

            if (!force) {
                const cached = resumeCacheRef.current.get(id);
                if (cached && Date.now() - cached.fetchedAt < RESUME_CACHE_TTL_MS) {
                    setCurrentResumeSync(cached.resume);
                    setSaveStatus('saved');
                    setLastSavedAt(cached.resume.updatedAt || null);
                    setIsLoading(false);
                    return;
                }
            }

            setIsLoading(true);
            try {
                const resume = await fetchAndCacheResume(id, force);
                if (latestLoadRequestRef.current !== requestToken) return;
                setCurrentResumeSync(resume);
                setSaveStatus('saved');
                setLastSavedAt(resume.updatedAt || null);
            } catch (err: unknown) {
                if (latestLoadRequestRef.current !== requestToken) return;
                const apiErr = normalizeError(err, 'Failed to load resume');
                setError(apiErr.message);
                setLastError(apiErr);
                setLoadError(apiErr);
                throw apiErr;
            } finally {
                if (latestLoadRequestRef.current === requestToken) {
                    setIsLoading(false);
                }
            }
        },
        [fetchAndCacheResume, setCurrentResumeSync]
    );

    /**
     * Update resume with local draft fallback on failure
     */
    const updateResume = useCallback(async (data: UpdateResumeRequest) => {
        const current = currentResumeRef.current;
        if (!current) return;

        const mergedPayload: UpdateResumeRequest = {
            ...(pendingPayloadRef.current || {}),
            ...data,
        };
        pendingPayloadRef.current = mergedPayload;
        const saveToken = ++latestSaveRequestRef.current;
        setIsSaving(true);
        setSaveStatus('saving');
        setError(null);
        setLastError(null);
        try {
            const updated = await resumeService.updateResume(current.id, mergedPayload);
            // Ignore stale response if a newer save was dispatched while this PUT was in flight
            if (latestSaveRequestRef.current !== saveToken) {
                return;
            }
            cacheResume(updated);
            clearLocalDraft(current.id);
            setResumes((prev) =>
                prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r))
            );
            if (currentResumeRef.current?.id === current.id) {
                setCurrentResumeSync(updated);
                pendingPayloadRef.current = null;
                setSaveStatus('saved');
                setLastSavedAt(updated.updatedAt || new Date().toISOString());
            }
        } catch (err: unknown) {
            if (latestSaveRequestRef.current !== saveToken) {
                return;
            }
            const apiErr = normalizeError(err, 'Failed to save resume');
            saveLocalDraft(current.id, pendingPayloadRef.current || mergedPayload);
            setSaveStatus('error');
            setError(apiErr.message);
            setLastError(apiErr);
            console.error('Save failed:', apiErr);
            throw apiErr;
        } finally {
            if (latestSaveRequestRef.current === saveToken) {
                setIsSaving(false);
            }
        }
    }, [cacheResume, setCurrentResumeSync]);

    /**
     * Retry the last failed save payload
     */
    const retrySave = useCallback(async () => {
        if (!pendingPayloadRef.current) return;
        await updateResume(pendingPayloadRef.current);
    }, [updateResume]);

    /**
     * Create a new resume
     */
    const createResume = useCallback(async (data: CreateResumeRequest): Promise<ResumeResponse> => {
        setIsLoading(true);
        setError(null);
        setLastError(null);
        try {
            const resume = await resumeService.createResume(data);
            cacheResume(resume);
            setCurrentResumeSync(resume);
            setResumes((prev) => [resume, ...prev]);
            return resume;
        } catch (err: unknown) {
            const apiErr = normalizeError(err, 'Failed to create resume');
            setLastError(apiErr);
            throw apiErr;
        } finally {
            setIsLoading(false);
        }
    }, [cacheResume, setCurrentResumeSync]);

    /**
     * Delete a resume
     */
    const deleteResume = useCallback(async (id: string) => {
        setError(null);
        setLastError(null);
        try {
            await resumeService.deleteResume(id);
            resumeCacheRef.current.delete(id);
            clearLocalDraft(id);

            // Clear current resume if it's the one being deleted
            if (currentResumeRef.current?.id === id) {
                setCurrentResumeSync(null);
            }

            // Remove from list
            setResumes((prev) => prev.filter((r) => r.id !== id));
        } catch (err: unknown) {
            const apiErr = normalizeError(err, 'Failed to delete resume');
            setLastError(apiErr);
            throw apiErr;
        }
    }, [setCurrentResumeSync]);

    /**
     * Duplicate a resume
     */
    const duplicateResume = useCallback(async (id: string): Promise<ResumeResponse> => {
        setError(null);
        setLastError(null);
        try {
            const duplicated = await resumeService.duplicateResume(id);
            cacheResume(duplicated);
            setResumes((prev) => [duplicated, ...prev]);
            return duplicated;
        } catch (err: unknown) {
            const apiErr = normalizeError(err, 'Failed to duplicate resume');
            setLastError(apiErr);
            throw apiErr;
        }
    }, [cacheResume]);

    /**
     * List resumes with pagination and filters
     */
    const listResumes = useCallback(async (query?: ResumeListQuery) => {
        setIsLoading(true);
        setError(null);
        setLastError(null);
        setLoadError(null);
        try {
            const response = await resumeService.getResumes(query);
            setResumes(response.data);
            setPagination(response.pagination);
        } catch (err: unknown) {
            const apiErr = normalizeError(err, 'Failed to load resumes');
            setError(apiErr.message);
            setLastError(apiErr);
            setLoadError(apiErr);
            throw apiErr;
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Clear error state
     */
    const clearError = useCallback(() => {
        setError(null);
        setLastError(null);
        setLoadError(null);
    }, []);

    /**
     * Force sync - no longer needed with manual save
     */
    const forceSync = useCallback(async () => {
        // No-op - manual save only
    }, []);

    const value = useMemo<ResumeBackendContextType>(
        () => ({
            currentResume,
            resumes,
            isLoading,
            isSaving,
            saveStatus,
            lastSavedAt,
            error,
            lastError,
            loadError,
            pagination,
            loadResume,
            prefetchResume,
            getCachedResume,
            hasFreshCache,
            updateResume,
            retrySave,
            createResume,
            deleteResume,
            duplicateResume,
            listResumes,
            getLocalDraft,
            clearLocalDraft,
            clearError,
            forceSync,
        }),
        [
            currentResume,
            resumes,
            isLoading,
            isSaving,
            saveStatus,
            lastSavedAt,
            error,
            lastError,
            loadError,
            pagination,
            loadResume,
            prefetchResume,
            getCachedResume,
            hasFreshCache,
            updateResume,
            retrySave,
            createResume,
            deleteResume,
            duplicateResume,
            listResumes,
            clearError,
            forceSync,
        ]
    );

    return (
        <ResumeBackendContext.Provider value={value}>
            {children}
        </ResumeBackendContext.Provider>
    );
};

/**
 * Hook to use resume backend context
 */
export const useResumeBackend = () => {
    const context = useContext(ResumeBackendContext);
    if (!context) {
        throw new Error('useResumeBackend must be used within ResumeBackendProvider');
    }
    return context;
};

/**
 * Optional hook for contexts that may render outside ResumeBackendProvider (e.g. unit tests)
 */
export const useOptionalResumeBackend = () => {
    return useContext(ResumeBackendContext);
};
