/**
 * Sharing and Analytics Hooks
 * React Query hooks for resume sharing and analytics
 */

import { useState, useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sharingService } from '../services/sharing.service';
import { resumeService } from '../services/resume.service';
import { QUERY_KEYS } from '../lib/queryClient';
import { RESUME_KEYS } from './useResume';
import type { ShareResumeResponse, UpdateShareSettingsRequest } from '../types/sharing.types';

/**
 * Hook to fetch public resume by slug
 */
export const usePublicResume = (slug: string | undefined) => {
    return useQuery({
        queryKey: QUERY_KEYS.publicResume(slug || ''),
        queryFn: () => sharingService.getPublicResume(slug!),
        enabled: !!slug,
        staleTime: 10 * 60 * 1000, // 10 minutes
    });
};

/**
 * Hook to fetch resume analytics
 */
export const useResumeAnalytics = (resumeId: string | undefined) => {
    return useQuery({
        queryKey: QUERY_KEYS.analytics(resumeId || ''),
        queryFn: () => sharingService.getAnalytics(resumeId!),
        enabled: !!resumeId,
        staleTime: 1 * 60 * 1000, // 1 minute
        refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
    });
};

/**
 * Hook to share a resume (make public)
 */
export const useShareResume = (resumeId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => sharingService.share(resumeId),
        onSuccess: () => {
            // Invalidate resume detail
            queryClient.invalidateQueries({ queryKey: RESUME_KEYS.detail(resumeId) });
            // Invalidate analytics
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics(resumeId) });
        },
    });
};

/**
 * Hook to unshare a resume (make private)
 */
export const useUnshareResume = (resumeId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => sharingService.unshare(resumeId),
        onSuccess: () => {
            // Invalidate resume detail
            queryClient.invalidateQueries({ queryKey: RESUME_KEYS.detail(resumeId) });
            // Invalidate analytics
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics(resumeId) });
        },
    });
};

/**
 * Hook to update sharing settings
 */
export const useUpdateShareSettings = (resumeId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (settings: UpdateShareSettingsRequest) =>
            sharingService.updateShareSettings(resumeId, settings),
        onSuccess: () => {
            // Invalidate resume detail
            queryClient.invalidateQueries({ queryKey: RESUME_KEYS.detail(resumeId) });
            // Invalidate analytics
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics(resumeId) });
        },
    });
};


/**
 * Main sharing hook for SharePage
 * Provides all sharing functionality in one hook
 */
export const useSharing = (resumeId: string) => {
    const queryClient = useQueryClient();
    const [isMutating, setIsMutating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const shareStatusKey = ['resume-share-status', resumeId] as const;

    // Fetch current share status and link from the actual resume record
    const {
        data: shareData,
        isLoading: isFetchingShare,
        isError: isShareQueryError,
        error: shareQueryError,
        refetch: refetchShare,
    } = useQuery<{ isShared: boolean; shareLink: ShareResumeResponse | null }>({
        queryKey: shareStatusKey,
        queryFn: async () => {
            const resume = await resumeService.getResume(resumeId);
            const isShared = Boolean(resume.isPublic && resume.publicSlug);
            const shareLink: ShareResumeResponse | null =
                isShared && resume.publicSlug
                    ? {
                          publicSlug: resume.publicSlug,
                          publicUrl: `${window.location.origin}/public/${resume.publicSlug}`,
                          isPublic: true,
                      }
                    : null;
            return { isShared, shareLink };
        },
        enabled: !!resumeId,
    });

    // Fetch analytics
    const { data: analytics, refetch: refetchAnalytics } = useQuery({
        queryKey: QUERY_KEYS.analytics(resumeId),
        queryFn: () => sharingService.getAnalytics(resumeId),
        enabled: !!resumeId && Boolean(shareData?.isShared),
    });

    const createShareLink = useCallback(async () => {
        setIsMutating(true);
        setError(null);
        try {
            const result = await sharingService.share(resumeId);
            queryClient.setQueryData(shareStatusKey, {
                isShared: Boolean(result.isPublic),
                shareLink: result,
            });
            queryClient.invalidateQueries({ queryKey: RESUME_KEYS.detail(resumeId) });
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics(resumeId) });
        } catch (err: any) {
            setError(err.message || 'Failed to create share link');
            throw err;
        } finally {
            setIsMutating(false);
        }
    }, [resumeId, queryClient]);

    const revokeShareLink = useCallback(async () => {
        setIsMutating(true);
        setError(null);
        try {
            await sharingService.unshare(resumeId);
            queryClient.setQueryData(shareStatusKey, {
                isShared: false,
                shareLink: null,
            });
            queryClient.invalidateQueries({ queryKey: RESUME_KEYS.detail(resumeId) });
            await refetchShare();
        } catch (err: any) {
            setError(err.message || 'Failed to revoke share link');
            throw err;
        } finally {
            setIsMutating(false);
        }
    }, [resumeId, queryClient, refetchShare]);

    const getAnalytics = useCallback(async () => {
        await refetchAnalytics();
    }, [refetchAnalytics]);

    const shareQueryErrorMessage = isShareQueryError
        ? shareQueryError instanceof Error
            ? shareQueryError.message
            : 'Failed to load sharing settings.'
        : null;

    return {
        shareLink: shareData?.shareLink || null,
        isShared: shareData?.isShared || false,
        analytics: analytics || null,
        isLoading: isFetchingShare || isMutating,
        isQueryError: isShareQueryError,
        error: error || shareQueryErrorMessage,
        createShareLink,
        revokeShareLink,
        getAnalytics,
        refetchShare,
        clearError: () => setError(null),
    };
};
