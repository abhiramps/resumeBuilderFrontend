import {
  Resume,
  ResumeSection,
  ATSValidation,
  ATSIssue,
  ATSCheckItem,
  ATSCheckCategory,
  ATSCategoryScore,
  WorkExperience,
  Project,
  Education,
  Skill,
} from '../types/resume.types';

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

/** ATS-safe fonts that are widely supported by Applicant Tracking Systems */
export const ATS_SAFE_FONTS = [
  'Inter',
  'Arial',
  'Helvetica',
  'Times New Roman',
  'Georgia',
  'Calibri',
  'Arimo',
  'Tinos',
  'Gelasio',
  'Carlito',
];

/** Maps common heading variants onto the canonical heading ATS parsers expect. */
const HEADING_SYNONYMS: Record<string, string[]> = {
  summary: [
    'summary',
    'professional summary',
    'executive summary',
    'career summary',
    'profile',
    'professional profile',
    'about',
    'about me',
    'objective',
    'career objective',
  ],
  experience: [
    'experience',
    'work experience',
    'professional experience',
    'employment',
    'employment history',
    'work history',
    'career history',
    'relevant experience',
    'technical experience',
    'internships',
    'internship experience',
  ],
  education: [
    'education',
    'education and training',
    'academic background',
    'academics',
    'academic qualifications',
    'qualifications',
  ],
  skills: [
    'skills',
    'technical skills',
    'core skills',
    'key skills',
    'core competencies',
    'competencies',
    'skills and tools',
    'technologies',
    'tech stack',
  ],
  projects: ['projects', 'personal projects', 'key projects', 'academic projects', 'selected projects'],
  certifications: [
    'certifications',
    'certificates',
    'licenses',
    'licenses and certifications',
    'certifications and licenses',
  ],
  additional: [
    'additional information',
    'additional info',
    'languages',
    'awards',
    'honors',
    'achievements',
    'volunteering',
    'volunteer experience',
    'publications',
    'interests',
  ],
};
const STANDARD_HEADINGS = new Set(
  Object.values(HEADING_SYNONYMS)
    .flat()
    .map((h) => h.toLowerCase())
);

/** Decorative glyphs / emoji that many ATS parsers drop or garble. The plain bullet "•" is fine. */
const PROBLEMATIC_CHARACTERS =
  /[◦▪▫■□●○◆◇★☆♦♣♠♥✓✔✗✘➤➢➔→←↑↓☎✆✉❖❯]|\p{Extended_Pictographic}/u;

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5,
  jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
  oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

const ACTION_VERBS = new Set(
  (
    'achieved accelerated accomplished administered advised analyzed analysed architected audited authored automated ' +
    'boosted budgeted built championed collaborated completed conceived configured consolidated constructed ' +
    'consulted contributed converted coordinated created cut debugged decreased defined delivered deployed ' +
    'designed detected developed devised diagnosed directed discovered documented doubled drove eliminated enabled ' +
    'engineered enhanced established estimated evaluated executed expanded expedited facilitated finalized fixed ' +
    'forecasted formulated founded generated guided identified implemented improved increased initiated innovated ' +
    'installed integrated introduced invented investigated launched led leveraged maintained managed mapped mentored ' +
    'merged migrated modernized monitored negotiated onboarded operated optimized orchestrated organized oversaw ' +
    'owned partnered penned pioneered planned presented prioritized processed produced programmed proposed prototyped ' +
    'provisioned published queried raised rebuilt recommended reduced refactored reengineered rejuvenated released ' +
    'remediated replaced reported researched resolved restructured reviewed revamped scaled scheduled secured ' +
    'served shaped shipped simplified sourced spearheaded standardized streamlined strengthened supervised supported ' +
    'surpassed taught tested trained transformed troubleshot tuned unified upgraded validated visualized wrote ' +
    // base forms (present-tense roles)
    'build create deliver design develop drive engineer implement improve lead maintain manage mentor optimize own ' +
    'architect automate analyze collaborate coordinate deploy launch migrate monitor reduce scale ship streamline ' +
    'support test write'
  ).split(/\s+/)
);

const WEAK_STARTERS = new Set([
  'responsible', 'worked', 'helped', 'assisted', 'participated', 'involved', 'duties', 'tasked',
  'handled', 'dealt', 'was', 'were', 'am', 'is', 'have', 'had', 'did', 'various', 'using',
]);

const WEAK_PHRASES =
  /\b(responsible for|worked on|worked with|helped with|helped to|duties included|assisted with|assisted in|involved in|participated in|tasked with)\b/i;

/* ------------------------------------------------------------------ */
/* Text / format helpers                                               */
/* ------------------------------------------------------------------ */

const wordsOf = (text: string): string[] => (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’+#./-]*/gu) || []);
const wordCount = (text: string): number => wordsOf(text).length;

export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email.trim());

/** 7-15 digits, only phone punctuation allowed (E.164 max is 15 digits). */
export const isValidPhone = (phone: string): boolean => {
  const trimmed = phone.trim();
  if (!/^[\d\s\-+().]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

const isValidUrlish = (value: string): boolean => {
  const v = value.trim();
  if (!v) return false;
  return /^https?:\/\/([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(v);
};

/** Parses supported date formats into a comparable month index, or null if unrecognised. */
export const parseResumeDate = (raw: string): { value: number; current: boolean } | null => {
  const s = (raw || '').trim().toLowerCase().replace(/\./g, '');
  if (!s) return null;
  if (s === 'present' || s === 'current' || s === 'now') return { value: Infinity, current: true };

  let m = s.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (m) {
    const month = parseInt(m[2], 10);
    if (month < 1 || month > 12) return null;
    return { value: parseInt(m[1], 10) * 12 + month, current: false };
  }
  m = s.match(/^(\d{1,2})\/(\d{4})$/);
  if (m) {
    const month = parseInt(m[1], 10);
    if (month < 1 || month > 12) return null;
    return { value: parseInt(m[2], 10) * 12 + month, current: false };
  }
  m = s.match(/^([a-z]+)\s+(\d{4})$/);
  if (m && MONTHS[m[1]]) return { value: parseInt(m[2], 10) * 12 + MONTHS[m[1]], current: false };
  m = s.match(/^(\d{4})$/);
  if (m) {
    const year = parseInt(m[1], 10);
    if (year < 1950 || year > 2100) return null;
    return { value: year * 12 + 1, current: false };
  }
  return null;
};

export const isValidDateFormat = (date: string): boolean => {
  if (!date || !date.trim()) return true; // optional
  return parseResumeDate(date) !== null;
};

/** Canonical heading key for a section title, or null if it is not a recognised ATS heading. */
export const canonicalHeading = (title: string): string | null => {
  const t = title.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (STANDARD_HEADINGS.has(t)) {
    for (const [key, list] of Object.entries(HEADING_SYNONYMS)) if (list.includes(t)) return key;
  }
  return null;
};

const hasMetric = (bullet: string): boolean =>
  /(\d|%|\$|€|£|₹)/.test(bullet) ||
  /\b(million|billion|thousand|dozens?|hundreds?|doubled|tripled|halved)\b/i.test(bullet);

const firstWord = (bullet: string): string =>
  (bullet.trim().replace(/^[-•*\s]+/, '').match(/^[A-Za-z]+/)?.[0] || '').toLowerCase();

const startsWithActionVerb = (bullet: string): boolean => {
  const w = firstWord(bullet);
  if (!w || WEAK_STARTERS.has(w)) return false;
  return ACTION_VERBS.has(w) || (w.length > 4 && w.endsWith('ed'));
};

/* ------------------------------------------------------------------ */
/* Resume data accessors                                               */
/* ------------------------------------------------------------------ */

interface ResumeData {
  resume: Resume;
  enabled: ResumeSection[];
  summary: string;
  experiences: WorkExperience[];
  projects: Project[];
  education: Education[];
  skills: Skill[];
  expSection?: ResumeSection;
  eduSection?: ResumeSection;
  bullets: string[];
  allText: string;
}

const splitLines = (text?: string): string[] =>
  (text || '')
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*\s]+/, '').trim())
    .filter(Boolean);

const collect = (resume: Resume): ResumeData => {
  const enabled = resume.sections.filter((s) => s.enabled);
  const byType = <T,>(type: ResumeSection['type'], key: string): T[] =>
    enabled
      .filter((s) => s.type === type)
      .flatMap((s) => (((s.content as unknown as Record<string, unknown>)[key] as T[]) || []));

  const summary = enabled
    .filter((s) => s.type === 'summary')
    .map((s) => ((s.content as { summary?: string }).summary || '').trim())
    .join(' ')
    .trim();
  const experiences = byType<WorkExperience>('experience', 'experiences');
  const projects = byType<Project>('projects', 'projects');
  const education = byType<Education>('education', 'education');
  const skills = byType<Skill>('skills', 'skills');

  const bullets = [
    ...experiences.flatMap((e) => [
      ...(e.achievements || []).map((a) => a.trim()).filter(Boolean),
      ...(((e.achievements || []).length === 0 ? splitLines(e.description) : []) as string[]),
    ]),
    ...projects.flatMap((p) => (p.achievements || []).map((a) => a.trim()).filter(Boolean)),
  ];

  const textParts: string[] = [resume.personalInfo.fullName, resume.personalInfo.title, summary];
  experiences.forEach((e) =>
    textParts.push(e.jobTitle, e.company, e.description, ...(e.achievements || []))
  );
  projects.forEach((p) =>
    textParts.push(p.name, p.description, ...(p.techStack || []), ...(p.achievements || []))
  );
  education.forEach((e) => textParts.push(e.degree, e.institution, ...(e.coursework || [])));
  skills.forEach((s) => textParts.push(s.name));
  enabled
    .filter((s) => s.type === 'certifications' || s.type === 'additional-info' || s.type === 'custom')
    .forEach((s) => textParts.push(JSON.stringify(Object.values(s.content)[0] ?? '').replace(/["{}[\]]/g, ' ')));

  return {
    resume,
    enabled,
    summary,
    experiences,
    projects,
    education,
    skills,
    expSection: enabled.find((s) => s.type === 'experience'),
    eduSection: enabled.find((s) => s.type === 'education'),
    bullets,
    allText: textParts.filter(Boolean).join('\n'),
  };
};

const sectionHasContent = (s: ResumeSection): boolean => {
  const c = s.content as unknown as Record<string, unknown>;
  const value = Object.values(c)[0];
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  if (value && typeof value === 'object') return Object.values(value).some((v) => String(v ?? '').trim());
  return false;
};

/* ------------------------------------------------------------------ */
/* Rule engine                                                         */
/* ------------------------------------------------------------------ */

interface RuleResult {
  id: string;
  category: ATSCheckCategory;
  weight: number;
  severity: 'error' | 'warning' | 'info';
  /** Share of the weight earned, 0..1 */
  earned: number;
  passed: boolean;
  passLabel: string;
  failLabel: string;
  passDetail: string;
  failDetail: string;
  fixSection?: string;
  fixField?: string;
  /** Section title used in the legacy issue list */
  issueSection?: string;
}

const CATEGORY_META: Record<ATSCheckCategory, { label: string; weight: number }> = {
  contact: { label: 'Contact details', weight: 15 },
  structure: { label: 'Structure', weight: 20 },
  formatting: { label: 'Formatting', weight: 15 },
  content: { label: 'Content quality', weight: 30 },
  completeness: { label: 'Completeness', weight: 20 },
};

const pct = (n: number): string => `${Math.round(n * 100)}%`;

const runRules = (d: ResumeData): RuleResult[] => {
  const { personalInfo, layout } = d.resume;
  const rules: RuleResult[] = [];
  const add = (
    r: Omit<RuleResult, 'passed' | 'earned'> & { earned?: number; passed?: boolean; ok?: boolean }
  ) => {
    const earned = r.earned ?? (r.ok ? 1 : 0);
    rules.push({ ...r, earned, passed: r.passed ?? earned >= 0.999 });
  };

  /* ---------------- Contact ---------------- */
  const name = (personalInfo.fullName || '').trim();
  add({
    id: 'contact-name', category: 'contact', weight: 3, severity: 'error',
    ok: name.length >= 2 && wordCount(name) >= 1,
    passLabel: 'Full name present', failLabel: 'Full name missing',
    passDetail: 'Your name is the first thing parsers look for.',
    failDetail: 'Add your full name in Personal details.',
    fixSection: 'personal-info', fixField: 'fullName', issueSection: 'Personal Information',
  });

  const email = (personalInfo.email || '').trim();
  add({
    id: 'contact-email', category: 'contact', weight: 4, severity: 'error',
    ok: Boolean(email) && isValidEmail(email),
    passLabel: 'Contact email found', failLabel: email ? 'Email format looks invalid' : 'Valid email address missing',
    passDetail: 'Your email address is readable by automated parsers.',
    failDetail: email
      ? 'Use a valid format such as name@example.com.'
      : 'Add a valid email address in Personal details.',
    fixSection: 'personal-info', fixField: 'email', issueSection: 'Personal Information',
  });

  const phone = (personalInfo.phone || '').trim();
  add({
    id: 'contact-phone', category: 'contact', weight: 3, severity: 'warning',
    ok: Boolean(phone) && isValidPhone(phone),
    passLabel: 'Phone number added', failLabel: phone ? 'Phone number format not recognised' : 'Phone number missing',
    passDetail: 'Recruiters can reach you directly by phone.',
    failDetail: phone
      ? 'Use 7-15 digits with an optional country code, e.g. +1 234 567 8900.'
      : 'Add a phone number so recruiters can contact you quickly.',
    fixSection: 'personal-info', fixField: 'phone', issueSection: 'Personal Information',
  });

  add({
    id: 'contact-location', category: 'contact', weight: 2, severity: 'info',
    ok: Boolean((personalInfo.location || '').trim()),
    passLabel: 'Location added', failLabel: 'Location missing',
    passDetail: 'Location helps ATS match you to local roles.',
    failDetail: 'Add your city and state/country; many ATS filter on location.',
    fixSection: 'personal-info', fixField: 'location', issueSection: 'Personal Information',
  });

  const links = [personalInfo.linkedin, personalInfo.github, personalInfo.portfolio, personalInfo.website]
    .map((l) => (l || '').trim())
    .filter(Boolean);
  const hasGoodLink = links.some(isValidUrlish);
  add({
    id: 'contact-links', category: 'contact', weight: 3, severity: 'info',
    ok: hasGoodLink,
    passLabel: 'Professional profile link added',
    failLabel: links.length ? 'Profile link looks malformed' : 'No LinkedIn / portfolio link',
    passDetail: 'Recruiters can verify your background online.',
    failDetail: links.length
      ? 'Use a full link starting with https://, such as https://linkedin.com/in/yourname.'
      : 'Add a LinkedIn, GitHub or portfolio link.',
    fixSection: 'personal-info', fixField: 'linkedin', issueSection: 'Personal Information',
  });

  /* ---------------- Structure ---------------- */
  const hasExperience = d.experiences.some((e) => (e.jobTitle || e.company || '').trim());
  add({
    id: 'structure-experience', category: 'structure', weight: 6, severity: 'warning',
    ok: hasExperience,
    passLabel: 'Work experience section present', failLabel: 'Work experience missing',
    passDetail: 'Experience is the most heavily weighted section.',
    failDetail: 'Add a work experience section (internships and freelance work count).',
    fixSection: 'experience', issueSection: 'Sections',
  });

  add({
    id: 'structure-skills', category: 'structure', weight: 5, severity: 'warning',
    ok: d.skills.length > 0,
    passLabel: 'Skills section present', failLabel: 'Skills section missing',
    passDetail: 'A skills section lets ATS match keywords quickly.',
    failDetail: 'Add a skills section listing your tools, technologies and strengths.',
    fixSection: 'skills', issueSection: 'Sections',
  });

  add({
    id: 'structure-education', category: 'structure', weight: 4, severity: 'info',
    ok: d.education.length > 0,
    passLabel: 'Education section present', failLabel: 'Education section recommended',
    passDetail: 'Education is a common mandatory filter.',
    failDetail: 'Add your educational background.',
    fixSection: 'education', issueSection: 'Sections',
  });

  const nonStandard = d.enabled.find(
    (s) => s.type !== 'custom' && s.title.trim() && canonicalHeading(s.title) === null
  );
  const blankTitle = d.enabled.find((s) => s.type !== 'custom' && !s.title.trim());
  const badHeading = blankTitle || nonStandard;
  add({
    id: 'structure-headings', category: 'structure', weight: 5, severity: 'warning',
    ok: !badHeading,
    passLabel: 'Standard section headings',
    failLabel: blankTitle ? 'A section has no heading' : `Non-standard heading: "${nonStandard?.title}"`,
    passDetail: 'Section titles use familiar headings recognised by ATS parsers.',
    failDetail: 'Use common titles like Experience, Education, Skills, Projects so parsers file content correctly.',
    fixSection: badHeading?.id || 'outline', issueSection: badHeading?.title || 'Sections',
  });

  const emptySection = d.enabled.find((s) => !sectionHasContent(s));
  add({
    id: 'structure-empty', category: 'structure', weight: 3, severity: 'warning',
    ok: !emptySection,
    passLabel: 'No empty sections', failLabel: `Empty section: "${emptySection?.title}"`,
    passDetail: 'Every visible section has content.',
    failDetail: 'Fill in or hide empty sections; blank headings look unfinished.',
    fixSection: emptySection?.id || 'outline', issueSection: emptySection?.title || 'Sections',
  });

  /* ---------------- Formatting ---------------- */
  type DateEntry = { label: string; start?: string; end?: string; current?: boolean; section: string };
  const dateEntries: DateEntry[] = [
    ...d.experiences.map((e, i) => ({ label: `Experience #${i + 1}`, start: e.startDate, end: e.endDate, current: e.current, section: 'experience' })),
    ...d.education.map((e, i) => ({ label: `Education #${i + 1}`, start: e.startDate, end: e.endDate, current: false, section: 'education' })),
    ...d.projects.map((p, i) => ({ label: `Project #${i + 1}`, start: p.startDate, end: p.endDate, current: p.current, section: 'projects' })),
  ];
  const badDate = dateEntries.find(
    (e) => (e.start && !isValidDateFormat(e.start)) || (e.end && !e.current && !isValidDateFormat(e.end))
  );
  add({
    id: 'formatting-dates', category: 'formatting', weight: 5, severity: 'warning',
    ok: !badDate,
    passLabel: 'Consistent date format',
    failLabel: badDate ? `${badDate.label}: unrecognised date` : 'Check date formats',
    passDetail: 'Dates follow a recognised month/year format.',
    failDetail: 'Use formats like Jan 2023, 01/2023 or 2023-01 so ATS can compute experience length.',
    fixSection: badDate?.section || 'experience', issueSection: 'Dates',
  });

  const nowIdx = new Date().getFullYear() * 12 + new Date().getMonth() + 1;
  const orderProblem = dateEntries.find((e) => {
    const s = e.start ? parseResumeDate(e.start) : null;
    const en = e.end && !e.current ? parseResumeDate(e.end) : null;
    if (s && en && en.value < s.value) return true;
    if (e.section === 'experience' && s && s.value > nowIdx + 1) return true;
    return false;
  });
  add({
    id: 'formatting-date-order', category: 'formatting', weight: 4, severity: 'warning',
    ok: !orderProblem,
    passLabel: 'Date ranges are in order',
    failLabel: orderProblem ? `${orderProblem.label}: end date before start date` : 'Date range issue',
    passDetail: 'Start dates come before end dates.',
    failDetail: 'An end date earlier than the start date (or a future start) confuses tenure calculations.',
    fixSection: orderProblem?.section || 'experience', issueSection: 'Dates',
  });

  const primaryFont = (layout?.fontFamily || 'Inter').split(',')[0].replace(/['"]/g, '').trim();
  const safeFont = ATS_SAFE_FONTS.some((f) => f.toLowerCase() === primaryFont.toLowerCase());
  add({
    id: 'formatting-font', category: 'formatting', weight: 4, severity: 'warning',
    ok: safeFont,
    passLabel: `Readable font (${primaryFont})`, failLabel: `Typeface "${primaryFont}" may not parse cleanly`,
    passDetail: 'A widely supported typeface keeps text extractable.',
    failDetail: 'Switch to Inter, Arial, Helvetica, Calibri, Georgia or Times New Roman.',
    fixSection: 'design', issueSection: 'Layout',
  });

  const bodySize = layout?.fontSize?.body ?? 10;
  add({
    id: 'formatting-font-size', category: 'formatting', weight: 2, severity: 'info',
    ok: bodySize >= 9 && bodySize <= 14,
    passLabel: 'Readable body text size', failLabel: `Body text size ${bodySize}pt is unusual`,
    passDetail: 'Body text is within the 9-14pt range.',
    failDetail: 'Keep body text between 9pt and 14pt (10-12pt is ideal).',
    fixSection: 'design', issueSection: 'Layout',
  });

  const badChars = [
    d.allText,
  ].find((t) => PROBLEMATIC_CHARACTERS.test(t));
  add({
    id: 'formatting-special-chars', category: 'formatting', weight: 3, severity: 'warning',
    ok: !badChars,
    passLabel: 'No decorative symbols', failLabel: 'Decorative symbols or emoji found',
    passDetail: 'Content uses plain characters that parsers read reliably.',
    failDetail: 'Replace symbols such as ★ ✓ → ■ or emoji with plain text; parsers often drop or garble them.',
    fixSection: 'outline', issueSection: 'Content',
  });

  const totalWords = wordCount(d.allText);
  add({
    id: 'formatting-length', category: 'formatting', weight: 3, severity: 'warning',
    ok: totalWords >= 200 && totalWords <= 1100,
    passLabel: 'Resume length looks right',
    failLabel: totalWords > 1100 ? 'Resume may exceed 2 pages' : 'Resume looks very short',
    passDetail: `About ${totalWords} words (roughly ${Math.max(1, Math.round(totalWords / 500))} page${totalWords > 750 ? 's' : ''}).`,
    failDetail:
      totalWords > 1100
        ? `About ${totalWords} words; aim for 1-2 pages (under ~1,000 words).`
        : `Only about ${totalWords} words; add detail about your experience and skills.`,
    fixSection: 'outline', issueSection: 'Length',
  });

  /* ---------------- Content quality ---------------- */
  const sumWords = wordCount(d.summary);
  add({
    id: 'content-summary', category: 'content', weight: 4, severity: 'info',
    ok: sumWords >= 20 && sumWords <= 120,
    passLabel: 'Professional summary present',
    failLabel: sumWords === 0 ? 'Professional summary missing' : sumWords < 20 ? 'Summary is too short' : 'Summary is too long',
    passDetail: `Summary is ${sumWords} words, a good length.`,
    failDetail: sumWords > 120
      ? 'Keep the summary to 2-4 sentences (under ~100 words).'
      : 'Add a 2-4 sentence summary with your role, years of experience and top strengths.',
    fixSection: 'summary', issueSection: 'Summary',
  });

  const roleCount = d.experiences.length;
  const rolesWithBullets = d.experiences.filter(
    (e) => (e.achievements || []).filter((a) => a.trim()).length >= 2 || splitLines(e.description).length >= 2
  ).length;
  const hasProjectBullets = d.projects.some((p) => (p.achievements || []).length >= 2);
  if (roleCount > 0 || !hasProjectBullets) {
    add({
      id: 'content-bullets', category: 'content', weight: 5, severity: 'warning',
      earned: roleCount === 0 ? 0 : rolesWithBullets / roleCount,
      passLabel: 'Each role has detailed bullets',
      failLabel: roleCount === 0 ? 'No experience bullets' : `${roleCount - rolesWithBullets} role(s) with fewer than 2 bullets`,
      passDetail: 'Every role lists multiple responsibilities or achievements.',
      failDetail: 'List 3-5 bullets per role describing what you did and the result.',
      fixSection: 'experience', issueSection: 'Experience',
    });
  }

  const bulletCount = d.bullets.length;
  if (bulletCount >= 3) {
    const withMetric = d.bullets.filter(hasMetric).length;
    const metricShare = withMetric / bulletCount;
    add({
      id: 'content-metrics', category: 'content', weight: 7, severity: 'warning',
      earned: Math.min(1, metricShare / 0.4),
      passLabel: 'Achievements are quantified',
      failLabel: `Only ${pct(metricShare)} of bullets include numbers`,
      passDetail: `${pct(metricShare)} of bullets include a metric.`,
      failDetail: 'Aim for numbers in at least 40% of bullets (%, $, users, time saved, team size).',
      fixSection: 'experience', issueSection: 'Experience',
    });

    const verbShare = d.bullets.filter(startsWithActionVerb).length / bulletCount;
    add({
      id: 'content-action-verbs', category: 'content', weight: 6, severity: 'warning',
      earned: Math.min(1, verbShare / 0.7),
      passLabel: 'Bullets start with action verbs',
      failLabel: `${pct(1 - verbShare)} of bullets lack a strong action verb`,
      passDetail: 'Bullets open with strong verbs like Built, Led, Reduced.',
      failDetail: 'Start bullets with verbs such as Built, Led, Reduced, Automated, Launched.',
      fixSection: 'experience', issueSection: 'Experience',
    });

    const weakShare = d.bullets.filter((b) => WEAK_PHRASES.test(b)).length / bulletCount;
    add({
      id: 'content-weak-phrases', category: 'content', weight: 4, severity: 'warning',
      earned: Math.max(0, 1 - weakShare * 3),
      ok: weakShare <= 0.1,
      passLabel: 'No weak phrasing', failLabel: 'Weak phrases like "responsible for" used',
      passDetail: 'Bullets describe outcomes rather than duties.',
      failDetail: 'Replace "responsible for / worked on / helped with" with what you actually did and achieved.',
      fixSection: 'experience', issueSection: 'Experience',
    });

    const goodLength = d.bullets.filter((b) => {
      const w = wordCount(b);
      return w >= 6 && w <= 32;
    }).length / bulletCount;
    add({
      id: 'content-bullet-length', category: 'content', weight: 3, severity: 'info',
      earned: Math.min(1, goodLength / 0.8),
      passLabel: 'Bullet length is scannable',
      failLabel: 'Some bullets are too short or too long',
      passDetail: 'Most bullets are 6-32 words.',
      failDetail: 'Keep bullets to one or two lines (about 10-25 words).',
      fixSection: 'experience', issueSection: 'Experience',
    });

    if (bulletCount >= 5) {
      const openers = new Map<string, number>();
      d.bullets.forEach((b) => {
        const w = firstWord(b);
        if (w) openers.set(w, (openers.get(w) || 0) + 1);
      });
      const [topWord, topCount] = [...openers.entries()].sort((a, b) => b[1] - a[1])[0] || ['', 0];
      const share = topCount / bulletCount;
      add({
        id: 'content-repetition', category: 'content', weight: 2, severity: 'info',
        ok: share <= 0.3,
        earned: share <= 0.3 ? 1 : Math.max(0, 1 - (share - 0.3) * 2),
        passLabel: 'Varied bullet openers',
        failLabel: `"${topWord}" opens ${topCount} bullets`,
        passDetail: 'Bullets start with a variety of verbs.',
        failDetail: 'Vary your opening verbs; repetition reads as filler.',
        fixSection: 'experience', issueSection: 'Experience',
      });
    }
  }

  const pronounRe = /(^|[\s,;(])(I|my|me|myself)(?=[\s,;.'’)])/;
  const pronounHit = [d.summary, ...d.bullets].some((t) => pronounRe.test(t));
  add({
    id: 'content-pronouns', category: 'content', weight: 2, severity: 'info',
    ok: !pronounHit,
    passLabel: 'No first-person pronouns', failLabel: 'First-person pronouns found ("I", "my")',
    passDetail: 'Resume tone is professional and concise.',
    failDetail: 'Drop "I" and "my"; write in implied first person ("Built...", not "I built...").',
    fixSection: 'summary', issueSection: 'Content',
  });

  /* ---------------- Completeness ---------------- */
  add({
    id: 'complete-title', category: 'completeness', weight: 4, severity: 'info',
    ok: Boolean((personalInfo.title || '').trim()),
    passLabel: 'Headline / target title set', failLabel: 'Professional headline missing',
    passDetail: 'A clear job title helps ATS classify your profile.',
    failDetail: 'Add a headline under your name, e.g. "Senior Backend Engineer".',
    fixSection: 'personal-info', fixField: 'title', issueSection: 'Personal Information',
  });

  const skillCount = d.skills.length;
  add({
    id: 'complete-skills-count', category: 'completeness', weight: 6, severity: 'warning',
    earned: Math.min(1, skillCount / 8),
    passLabel: 'Enough skills listed', failLabel: `Only ${skillCount} skill${skillCount === 1 ? '' : 's'} listed`,
    passDetail: `${skillCount} skills listed.`,
    failDetail: 'List at least 8 relevant skills; ATS keyword searches match on them.',
    fixSection: 'skills', issueSection: 'Skills',
  });

  const seen = new Set<string>();
  const dupes = new Set<string>();
  d.skills.forEach((s) => {
    const k = s.name.trim().toLowerCase();
    if (!k) return;
    if (seen.has(k)) dupes.add(k);
    seen.add(k);
  });
  if (skillCount > 0) {
    add({
      id: 'complete-skills-dupes', category: 'completeness', weight: 2, severity: 'info',
      ok: dupes.size === 0,
      passLabel: 'No duplicate skills', failLabel: `Duplicate skills: ${[...dupes].slice(0, 3).join(', ')}`,
      passDetail: 'Each skill is listed once.',
      failDetail: 'Remove duplicates so the list stays clean.',
      fixSection: 'skills', issueSection: 'Skills',
    });
  }

  if (roleCount > 0) {
    const complete = d.experiences.filter(
      (e) => e.jobTitle?.trim() && e.company?.trim() && e.startDate?.trim()
    ).length;
    add({
      id: 'complete-exp-details', category: 'completeness', weight: 5, severity: 'warning',
      earned: complete / roleCount,
      passLabel: 'Roles have title, company and dates',
      failLabel: `${roleCount - complete} role(s) missing title, company or start date`,
      passDetail: 'Every role has the fields ATS uses to build your timeline.',
      failDetail: 'Each role needs a job title, company and start date.',
      fixSection: 'experience', issueSection: 'Experience',
    });
  }

  if (d.education.length > 0) {
    const complete = d.education.filter((e) => e.degree?.trim() && e.institution?.trim()).length;
    add({
      id: 'complete-edu-details', category: 'completeness', weight: 3, severity: 'info',
      earned: complete / d.education.length,
      passLabel: 'Education has degree and institution',
      failLabel: 'Education entry missing degree or institution',
      passDetail: 'Education entries are complete.',
      failDetail: 'Add the degree and institution for each education entry.',
      fixSection: 'education', issueSection: 'Education',
    });
  }

  return rules;
};

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * Main ATS validation function.
 * Deterministic, instant, and side-effect free. The score is a weighted average of
 * category scores; each category score is the weighted share of its checks earned
 * (ratio checks earn partial credit).
 */
export const validateATS = (resume: Resume): ATSValidation => {
  const data = collect(resume);
  const rules = runRules(data);

  const categoryScores: ATSCategoryScore[] = (Object.keys(CATEGORY_META) as ATSCheckCategory[]).map(
    (id) => {
      const inCat = rules.filter((r) => r.category === id);
      const totalWeight = inCat.reduce((s, r) => s + r.weight, 0);
      const earnedWeight = inCat.reduce((s, r) => s + r.weight * r.earned, 0);
      return {
        id,
        label: CATEGORY_META[id].label,
        score: totalWeight === 0 ? 100 : Math.round((earnedWeight / totalWeight) * 100),
        passed: inCat.filter((r) => r.passed).length,
        total: inCat.length,
      };
    }
  );

  const totalCatWeight = categoryScores.reduce((s, c) => s + CATEGORY_META[c.id].weight, 0);
  let score = Math.round(
    categoryScores.reduce((s, c) => s + c.score * CATEGORY_META[c.id].weight, 0) / totalCatWeight
  );

  // Hard blockers: a resume without a name or a valid email cannot score above 60.
  const blocked = rules.some((r) => r.severity === 'error' && !r.passed);
  if (blocked) score = Math.min(score, 60);
  score = Math.max(0, Math.min(100, score));

  const checks: ATSCheckItem[] = rules.map((r) => ({
    id: r.id,
    category: r.category,
    label: r.passed ? r.passLabel : r.failLabel,
    passed: r.passed,
    detail: r.passed ? r.passDetail : r.failDetail,
    severity: r.severity,
    weight: r.weight,
    fixSection: r.fixSection,
    fixField: r.fixField,
  }));

  const issues: ATSIssue[] = rules
    .filter((r) => !r.passed)
    .map((r) => ({
      id: r.id,
      type: r.severity,
      message: r.failLabel,
      section: r.issueSection,
      suggestion: r.failDetail,
    }));

  return {
    score,
    issues,
    checks,
    categoryScores,
    lastValidated: new Date().toISOString(),
  };
};

/** Get score color based on value */
export const getScoreColor = (score: number): string => {
  if (score >= 90) return 'text-green-600';
  if (score >= 70) return 'text-yellow-600';
  if (score >= 50) return 'text-orange-600';
  return 'text-red-600';
};

/** Get score background color based on value */
export const getScoreBgColor = (score: number): string => {
  if (score >= 90) return 'bg-green-50';
  if (score >= 70) return 'bg-yellow-50';
  if (score >= 50) return 'bg-orange-50';
  return 'bg-red-50';
};

/** Get issue icon color based on type */
export const getIssueColor = (type: 'error' | 'warning' | 'info'): string => {
  switch (type) {
    case 'error':
      return 'text-red-600';
    case 'warning':
      return 'text-yellow-600';
    case 'info':
      return 'text-blue-600';
  }
};
