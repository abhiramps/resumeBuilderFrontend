import type { Resume, ResumeSection } from '../types/resume.types';
import type {
  AtsAnalyzeRequest,
  AtsPayloadItem,
  AtsPayloadSection,
  AtsSuggestion,
} from '../types/ats.types';

const dateRange = (start?: string, end?: string, current?: boolean): string => {
  const s = (start || '').trim();
  const e = current ? 'present' : (end || '').trim();
  return [s, e].filter(Boolean).join(' - ');
};

const clean = (list?: string[]): string[] => (list || []).map((v) => (v ?? '').toString());

const sectionToPayload = (section: ResumeSection): AtsPayloadSection => {
  const content = section.content as unknown as Record<string, any>;
  let items: AtsPayloadItem[] = [];

  switch (section.type) {
    case 'summary':
      items = [{ id: 'summary', description: content.summary || '' }];
      break;
    case 'experience':
      items = (content.experiences || []).map((e: any, i: number) => ({
        id: e.id || `${section.id}-${i}`,
        heading: e.jobTitle || '',
        subheading: e.company || '',
        dates: dateRange(e.startDate, e.endDate, e.current),
        description: e.description || '',
        bullets: clean(e.achievements),
      }));
      break;
    case 'projects':
      items = (content.projects || []).map((p: any, i: number) => ({
        id: p.id || `${section.id}-${i}`,
        heading: p.name || '',
        subheading: (p.techStack || []).join(', '),
        dates: dateRange(p.startDate, p.endDate, p.current),
        description: p.description || '',
        bullets: clean(p.achievements),
      }));
      break;
    case 'skills':
      items = [{ id: 'skills', tags: (content.skills || []).map((s: any) => s.name || '').filter(Boolean) }];
      break;
    case 'education':
      items = (content.education || []).map((e: any, i: number) => ({
        id: e.id || `${section.id}-${i}`,
        heading: e.degree || '',
        subheading: e.institution || '',
        dates: dateRange(e.startDate, e.endDate),
        tags: clean(e.coursework),
      }));
      break;
    case 'certifications':
      items = (content.certifications || []).map((c: any, i: number) => ({
        id: c.id || `${section.id}-${i}`,
        heading: c.name || '',
        subheading: c.issuer || '',
        dates: c.issueDate || '',
      }));
      break;
    case 'additional-info':
      items = (content.additionalInfo || []).map((a: any, i: number) => ({
        id: a.id || `${section.id}-${i}`,
        heading: a.title || '',
        bullets: clean(a.content),
      }));
      break;
    case 'custom':
      items = [{ id: section.id, heading: content.custom?.title || '', description: content.custom?.content || '' }];
      break;
  }

  return { id: section.id, type: section.type, title: section.title || '', items };
};

/** Converts the editor resume into the compact, id-tagged payload the ATS API expects. */
export const buildAtsPayload = (
  resume: Resume,
  options: { resumeId?: string; jobDescription?: string; ruleScore?: number } = {}
): AtsAnalyzeRequest => {
  const p = resume.personalInfo;
  return {
    ...(options.resumeId ? { resumeId: options.resumeId } : {}),
    ...(options.jobDescription?.trim() ? { jobDescription: options.jobDescription.trim() } : {}),
    ...(typeof options.ruleScore === 'number' ? { ruleScore: options.ruleScore } : {}),
    resume: {
      personalInfo: {
        fullName: p.fullName || '',
        title: p.title || '',
        email: p.email || '',
        phone: p.phone || '',
        location: p.location || '',
        linkedin: p.linkedin || '',
        github: p.github || '',
        portfolio: p.portfolio || '',
        website: p.website || '',
      },
      sections: resume.sections.filter((s) => s.enabled).map(sectionToPayload),
    },
  };
};

/** Stable (djb2) hash of the resume content that the AI sees. Used for cache + staleness. */
export const hashAtsContent = (resume: Resume): string => {
  const { resume: payload } = buildAtsPayload(resume);
  const str = JSON.stringify(payload);
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

const collapse = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** Reads the text a suggestion targets from the live resume (undefined if it no longer exists). */
export const readSuggestionTarget = (resume: Resume, s: AtsSuggestion): string | undefined => {
  if (!s.target) return undefined;
  const section = resume.sections.find((x) => x.id === s.target!.sectionId);
  if (!section) return undefined;
  const content = section.content as unknown as Record<string, any>;

  if (s.target.field === 'summary') return section.type === 'summary' ? content.summary : undefined;

  const list: any[] = section.type === 'experience' ? content.experiences : section.type === 'projects' ? content.projects : [];
  const item = (list || []).find((x) => x.id === s.target!.itemId);
  if (!item) return undefined;
  if (s.target.field === 'description') return item.description;
  if (s.target.field === 'bullet' && typeof s.target.bulletIndex === 'number') {
    return (item.achievements || [])[s.target.bulletIndex];
  }
  return undefined;
};

/** True when the original text is still exactly what is in the resume. */
export const canApplySuggestion = (resume: Resume, s: AtsSuggestion): boolean => {
  if (!s.applicable || !s.target || !s.original || !s.rewrite) return false;
  const current = readSuggestionTarget(resume, s);
  return current !== undefined && collapse(current) === collapse(s.original);
};

/**
 * Builds the updated section content for applying `text` to the suggestion's target.
 * Returns null if the target text changed since the analysis ran.
 */
export const buildSuggestionUpdate = (
  resume: Resume,
  s: AtsSuggestion,
  text: string
): { sectionId: string; content: ResumeSection['content'] } | null => {
  if (!canApplySuggestion(resume, s) || !s.target) return null;
  const section = resume.sections.find((x) => x.id === s.target!.sectionId)!;
  const content = section.content as unknown as Record<string, any>;
  const value = text.trim();
  if (!value) return null;

  if (s.target.field === 'summary') {
    return { sectionId: section.id, content: { ...content, summary: value } as ResumeSection['content'] };
  }

  const key = section.type === 'experience' ? 'experiences' : 'projects';
  const next = (content[key] as any[]).map((item) => {
    if (item.id !== s.target!.itemId) return item;
    if (s.target!.field === 'description') return { ...item, description: value };
    const achievements = [...(item.achievements || [])];
    achievements[s.target!.bulletIndex as number] = value;
    return { ...item, achievements };
  });
  return { sectionId: section.id, content: { ...content, [key]: next } as ResumeSection['content'] };
};

/** Extracts the distinct [placeholders] (e.g. "[X%]") that must be filled in before applying. */
export const extractPlaceholders = (text: string): string[] =>
  Array.from(new Set(text.match(/\[[^\]\n]{1,40}\]/g) || []));
