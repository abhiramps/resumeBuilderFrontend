/**
 * Types for the AI-powered ATS analysis (mirrors backend `ats.types.ts`).
 */

export type AtsSuggestionPriority = 'high' | 'medium' | 'low';
export type AtsTargetField = 'summary' | 'description' | 'bullet';

export interface AtsPayloadItem {
  id: string;
  heading?: string;
  subheading?: string;
  dates?: string;
  description?: string;
  bullets?: string[];
  tags?: string[];
}

export interface AtsPayloadSection {
  id: string;
  type: string;
  title: string;
  items: AtsPayloadItem[];
}

export interface AtsAnalyzeRequest {
  resumeId?: string;
  jobDescription?: string;
  ruleScore?: number;
  resume: {
    personalInfo: {
      fullName?: string;
      title?: string;
      email?: string;
      phone?: string;
      location?: string;
      linkedin?: string;
      github?: string;
      portfolio?: string;
      website?: string;
    };
    sections: AtsPayloadSection[];
  };
}

export interface AtsSuggestionTarget {
  sectionId: string;
  itemId?: string;
  field: AtsTargetField;
  bulletIndex?: number;
}

export interface AtsSuggestion {
  id: string;
  priority: AtsSuggestionPriority;
  category: string;
  title: string;
  detail: string;
  target?: AtsSuggestionTarget;
  original?: string;
  rewrite?: string;
  needsInput?: boolean;
  applicable: boolean;
}

export interface AtsAiCategory {
  id: 'impact' | 'clarity' | 'relevance' | 'keywords' | 'structure';
  label: string;
  score: number;
  summary: string;
}

export interface AtsKeywordReport {
  matchScore: number;
  matched: string[];
  missing: Array<{ keyword: string; importance: AtsSuggestionPriority; hint?: string }>;
}

export interface AtsQuota {
  used: number;
  limit: number; // -1 = unlimited
  remaining: number; // -1 = unlimited
}

export interface AtsAnalysisResult {
  overallScore: number;
  ruleScore?: number;
  aiScore: number;
  verdict: string;
  categories: AtsAiCategory[];
  strengths: string[];
  suggestions: AtsSuggestion[];
  keywords?: AtsKeywordReport;
  meta: {
    provider: string;
    model: string;
    generatedAt: string;
    jobDescriptionUsed: boolean;
    truncated: boolean;
    aiQuota: AtsQuota;
  };
}
