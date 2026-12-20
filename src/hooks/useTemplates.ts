import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../lib/queryClient';
import { templateService } from '../services/template.service';
import {
  ApiResumeTemplate,
  FALLBACK_API_TEMPLATES,
  PublicConfig,
} from '../types/template.types';

export const TEMPLATE_QUERY_KEYS = {
  all: ['templates'] as const,
  list: (category?: string) => ['templates', 'list', category ?? 'all'] as const,
  detail: (slug: string) => ['templates', 'detail', slug] as const,
  publicConfig: ['config', 'public'] as const,
};

/**
 * Fetch active resume templates from backend API with graceful built-in fallback
 */
export function useTemplates(category?: string) {
  const query = useQuery<ApiResumeTemplate[]>(
    {
      queryKey: TEMPLATE_QUERY_KEYS.list(category),
      queryFn: () => templateService.listTemplates(category),
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: 1,
      placeholderData: FALLBACK_API_TEMPLATES,
    },
    queryClient
  );

  const templates = useMemo(() => {
    const rawList =
      query.data && query.data.length > 0
        ? query.data
        : category
        ? FALLBACK_API_TEMPLATES.filter((t) => t.category === category)
        : FALLBACK_API_TEMPLATES;

    return rawList.map((t) =>
      t.slug === 'professional-sample-1' && t.name === 'Professional Sample 1'
        ? { ...t, name: 'Technical' }
        : t
    );
  }, [query.data, category]);

  return {
    ...query,
    templates,
  };
}

/**
 * Look up a single template by slug from the cached template list (or fallback)
 */
export function useTemplateBySlug(slug?: string | null) {
  const { templates, isLoading } = useTemplates();

  const template = useMemo(() => {
    if (!slug) return templates[0] || FALLBACK_API_TEMPLATES[0];
    return (
      templates.find((t) => t.slug === slug) ||
      FALLBACK_API_TEMPLATES.find((t) => t.slug === slug) ||
      null
    );
  }, [templates, slug]);

  return { template, isLoading };
}

/**
 * Fetch public system configuration & active subscription plans
 */
export function usePublicConfig() {
  return useQuery<PublicConfig>(
    {
      queryKey: TEMPLATE_QUERY_KEYS.publicConfig,
      queryFn: () => templateService.getPublicConfig(),
      staleTime: 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
    },
    queryClient
  );
}
