/**
 * Resume Backend Context
 * Manages resume state with backend synchronization and auto-save
 */

import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { resumeService } from '../services/resume.service';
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
    pagination: PaginatedResponse<ResumeResponse>['pagination'] | null;

    // CRUD operations
    loadResume: (id: string) => Promise<void>;
    updateResume: (data: UpdateResumeRequest) => Promise<void>;
    retrySave: () => Promise<void>;
    createResume: (data: CreateResumeRequest) => Promise<ResumeResponse>;
    deleteResume: (id: string) => Promise<void>;
    duplicateResume: (id: string) => Promise<ResumeResponse>;
    listResumes: (query?: ResumeListQuery) => Promise<void>;

    // Utility methods
    clearError: () => void;
    forceSync: () => Promise<void>;
}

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
    const pendingPayloadRef = useRef<UpdateResumeRequest | null>(null);

    // Mirror currentResume in a ref so callbacks that need its id don't have to
    // depend on it — keeps their identity stable for downstream memoization.
    const currentResumeRef = useRef(currentResume);
    useEffect(() => {
        currentResumeRef.current = currentResume;
    }, [currentResume]);

    /**
     * Load a resume by ID
     */
    const loadResume = useCallback(async (id: string) => {
        setIsLoading(true);
        setError(null);
        pendingPayloadRef.current = null;
        try {
            const resume = await resumeService.getResume(id);
            setCurrentResume(resume);
            setSaveStatus('saved');
            setLastSavedAt(resume.updatedAt || null);
        } catch (err: any) {
            const errorMessage = err.message || 'Failed to load resume';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Update resume with local draft fallback on failure
     */
    const updateResume = useCallback(async (data: UpdateResumeRequest) => {
        const current = currentResumeRef.current;
        if (!current) return;

        pendingPayloadRef.current = {
            ...(pendingPayloadRef.current || {}),
            ...data,
        };
        setIsSaving(true);
        setSaveStatus('saving');
        setError(null);
        try {
            const updated = await resumeService.updateResume(current.id, data);
            setCurrentResume(updated);
            pendingPayloadRef.current = null;
            clearLocalDraft(current.id);
            setSaveStatus('saved');
            setLastSavedAt(updated.updatedAt || new Date().toISOString());
        } catch (err: any) {
            const errorMessage = err.message || 'Failed to save resume';
            saveLocalDraft(current.id, pendingPayloadRef.current || data);
            setSaveStatus('error');
            setError(errorMessage);
            console.error('Save failed:', err);
            throw new Error(errorMessage);
        } finally {
            setIsSaving(false);
        }
    }, []);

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
        try {
            const resume = await resumeService.createResume(data);
            setCurrentResume(resume);
            setResumes((prev) => [resume, ...prev]);
            return resume;
        } catch (err: any) {
            const errorMessage = err.message || 'Failed to create resume';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Delete a resume
     */
    const deleteResume = useCallback(async (id: string) => {
        setIsLoading(true);
        setError(null);
        try {
            await resumeService.deleteResume(id);

            // Clear current resume if it's the one being deleted
            if (currentResumeRef.current?.id === id) {
                setCurrentResume(null);
            }

            // Remove from list
            setResumes((prev) => prev.filter((r) => r.id !== id));
        } catch (err: any) {
            const errorMessage = err.message || 'Failed to delete resume';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Duplicate a resume
     */
    const duplicateResume = useCallback(async (id: string): Promise<ResumeResponse> => {
        setIsLoading(true);
        setError(null);
        try {
            const duplicated = await resumeService.duplicateResume(id);
            setResumes((prev) => [duplicated, ...prev]);
            return duplicated;
        } catch (err: any) {
            const errorMessage = err.message || 'Failed to duplicate resume';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * List resumes with pagination and filters
     */
    const listResumes = useCallback(async (query?: ResumeListQuery) => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await resumeService.getResumes(query);
            setResumes(response.data);
            setPagination(response.pagination);
        } catch (err: any) {
            const errorMessage = err.message || 'Failed to load resumes';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    /**
     * Clear error state
     */
    const clearError = useCallback(() => {
        setError(null);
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
            pagination,
            loadResume,
            updateResume,
            retrySave,
            createResume,
            deleteResume,
            duplicateResume,
            listResumes,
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
            pagination,
            loadResume,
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
