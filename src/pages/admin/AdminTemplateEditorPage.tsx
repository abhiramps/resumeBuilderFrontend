import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Eye, Code2, Sliders, FileText } from 'lucide-react';
import {
  adminService,
  CreateAdminTemplatePayload,
} from '../../services/admin.service';
import { TEMPLATE_QUERY_KEYS } from '../../hooks/useTemplates';
import { TemplateBlueprint } from '../../types/template.types';
import { Resume } from '../../types/resume.types';
import { ResumePreview } from '../../components/Preview/ResumePreview';
import { InlineAlert } from '../../components/UI/InlineAlert';
import { AppApiError, normalizeError } from '../../utils/apiError';
import { presentError } from '../../utils/errorMessages';

const DEFAULT_BLUEPRINT: TemplateBlueprint = {
  layout: {
    type: 'single-column',
    sidebarWidth: '32%',
    sidebarSections: ['skills', 'education', 'certifications'],
    maxWidth: 816,
    sectionSpacing: 16,
  },
  header: {
    style: 'classic',
    alignment: 'center',
    showBottomBorder: true,
    borderThickness: 2,
    backgroundColor: '#1e3a8a',
    nameTransform: 'uppercase',
    contactSeparator: 'pipe',
  },
  typography: {
    fontFamily: 'Arial, Helvetica, sans-serif',
    nameSize: 22,
    titleSize: 12,
    sectionHeaderSize: 12,
    bodySize: 10,
    lineHeight: 1.35,
  },
  colors: {
    primary: '#2563eb',
    secondary: '#475569',
    text: '#1e293b',
    muted: '#64748b',
    background: '#ffffff',
    sidebarBg: '#f8fafc',
  },
  sections: {
    headerTransform: 'uppercase',
    headerDecoration: 'border-bottom',
    bulletStyle: 'disc',
    dateAlignment: 'right',
    skillsDisplay: 'categorized',
  },
};

const ATS_SAFE_FONT_OPTIONS = [
  { label: 'Arial (Arimo)', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Times New Roman (Tinos)', value: 'Times New Roman, serif' },
  { label: 'Georgia (Gelasio)', value: 'Georgia, serif' },
  { label: 'Calibri (Carlito)', value: 'Calibri, Arial, sans-serif' },
  { label: 'Inter', value: 'Inter, Arial, sans-serif' },
];

const SAMPLE_PREVIEW_RESUME: Resume = {
  id: 'sample-preview',
  template: 'preview',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  personalInfo: {
    fullName: 'Alex Morgan',
    title: 'Senior Full-Stack Engineer',
    email: 'alex.morgan@example.com',
    phone: '+1 (555) 234-5678',
    location: 'San Francisco, CA',
    linkedin: 'https://linkedin.com/in/alexmorgan',
    github: 'https://github.com/alexmorgan',
  },
  layout: {
    pageMargins: { top: 0.45, right: 0.45, bottom: 0.45, left: 0.45 },
    sectionSpacing: 16,
    lineHeight: 1.35,
    fontSize: { name: 22, title: 12, sectionHeader: 12, body: 10 },
    fontFamily: 'Arial, Helvetica, sans-serif',
    colors: { primary: '#2563eb', secondary: '#475569', text: '#1e293b' },
  },
  sections: [
    {
      id: 'sec-summary',
      type: 'summary',
      title: 'Professional Summary',
      enabled: true,
      order: 0,
      content: {
        summary:
          'Full-stack engineer with 7+ years building scalable cloud web platforms, TypeScript APIs, and high-conversion user experiences.',
      },
    },
    {
      id: 'sec-exp',
      type: 'experience',
      title: 'Work Experience',
      enabled: true,
      order: 1,
      content: {
        experiences: [
          {
            id: 'exp-1',
            jobTitle: 'Staff Software Engineer',
            company: 'Acme Cloud Inc.',
            location: 'San Francisco, CA',
            startDate: 'Jan 2022',
            endDate: '',
            current: true,
            description: '',
            achievements: [
              'Architected serverless API serving 2M+ monthly requests with 99.98% uptime.',
              'Reduced PDF generation p95 latency by 54% via warm Chromium container reuse.',
            ],
          },
          {
            id: 'exp-2',
            jobTitle: 'Software Engineer',
            company: 'BrightLabs',
            location: 'Remote',
            startDate: 'Jun 2019',
            endDate: 'Dec 2021',
            current: false,
            description: '',
            achievements: [
              'Built real-time collaborative editor in React and TypeScript used by 80K users.',
              'Led PostgreSQL schema optimization cutting query latency by 40%.',
            ],
          },
        ],
      },
    },
    {
      id: 'sec-skills',
      type: 'skills',
      title: 'Technical Skills',
      enabled: true,
      order: 2,
      content: {
        skills: [
          { id: 's1', name: 'TypeScript', category: 'Languages', level: 'expert' },
          { id: 's2', name: 'Python', category: 'Languages', level: 'advanced' },
          { id: 's3', name: 'React', category: 'Frontend', level: 'expert' },
          { id: 's4', name: 'Tailwind CSS', category: 'Frontend', level: 'advanced' },
          { id: 's5', name: 'Node.js', category: 'Backend', level: 'expert' },
          { id: 's6', name: 'PostgreSQL', category: 'Backend', level: 'advanced' },
          { id: 's7', name: 'AWS Lambda', category: 'Cloud', level: 'advanced' },
        ],
      },
    },
    {
      id: 'sec-edu',
      type: 'education',
      title: 'Education',
      enabled: true,
      order: 3,
      content: {
        education: [
          {
            id: 'edu-1',
            degree: 'B.S. in Computer Science',
            institution: 'University of California, Berkeley',
            location: 'Berkeley, CA',
            startDate: '2015',
            endDate: '2019',
            gpa: '3.85',
          },
        ],
      },
    },
    {
      id: 'sec-certs',
      type: 'certifications',
      title: 'Certifications',
      enabled: true,
      order: 4,
      content: {
        certifications: [
          {
            id: 'c1',
            name: 'AWS Certified Solutions Architect',
            issuer: 'Amazon Web Services',
            issueDate: '2024',
            credentialId: 'AWS-SA-90210',
          },
        ],
      },
    },
  ],
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const AdminTemplateEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'meta' | 'design' | 'json'>('meta');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('professional');
  const [engineType, setEngineType] = useState<'schema' | 'builtin'>('schema');
  const [requiredTier, setRequiredTier] = useState('free');
  const [atsScore, setAtsScore] = useState(95);
  const [bestFor, setBestFor] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(10);
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [blueprint, setBlueprint] = useState<TemplateBlueprint>(DEFAULT_BLUEPRINT);
  const [jsonDraft, setJsonDraft] = useState(() => JSON.stringify(DEFAULT_BLUEPRINT, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorObj, setErrorObj] = useState<AppApiError | null>(null);

  const templateQuery = useQuery({
    queryKey: ['admin', 'templates', id],
    queryFn: () => adminService.getTemplate(id!),
    enabled: isEditing,
  });

  useEffect(() => {
    if (templateQuery.data) {
      const t = templateQuery.data;
      setName(t.name);
      setSlug(t.slug);
      setSlugTouched(true);
      setDescription(t.description);
      setCategory(t.category || 'professional');
      setEngineType(t.engineType);
      setRequiredTier(t.requiredTier || 'free');
      setAtsScore(t.atsScore ?? 95);
      setBestFor(t.bestFor || '');
      setFeaturesText((t.features || []).join(', '));
      setPreviewUrl(t.previewUrl || '');
      setSortOrder(t.sortOrder ?? 10);
      setIsActive(t.isActive);
      setIsDefault(t.isDefault);
      const merged: TemplateBlueprint = {
        layout: { ...DEFAULT_BLUEPRINT.layout, ...t.config?.layout },
        header: { ...DEFAULT_BLUEPRINT.header, ...t.config?.header },
        typography: { ...DEFAULT_BLUEPRINT.typography, ...t.config?.typography },
        colors: { ...DEFAULT_BLUEPRINT.colors, ...t.config?.colors },
        sections: { ...DEFAULT_BLUEPRINT.sections, ...t.config?.sections },
      };
      setBlueprint(merged);
      setJsonDraft(JSON.stringify(merged, null, 2));
    }
  }, [templateQuery.data]);

  const updateBlueprint = (updater: (prev: TemplateBlueprint) => TemplateBlueprint) => {
    setBlueprint((prev) => {
      const next = updater(prev);
      setJsonDraft(JSON.stringify(next, null, 2));
      setJsonError(null);
      return next;
    });
  };

  const handleJsonChange = (raw: string) => {
    setJsonDraft(raw);
    try {
      const parsed = JSON.parse(raw) as TemplateBlueprint;
      if (parsed && parsed.layout && parsed.header && parsed.typography && parsed.colors && parsed.sections) {
        setBlueprint(parsed);
        setJsonError(null);
      } else {
        setJsonError('Blueprint must include layout, header, typography, colors, and sections.');
      }
    } catch (e: any) {
      setJsonError(e.message || 'Invalid JSON');
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const features = featuresText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const defaultLayout = {
        fontFamily: blueprint.typography.fontFamily,
        fontSize: {
          name: blueprint.typography.nameSize,
          title: blueprint.typography.titleSize,
          sectionHeader: blueprint.typography.sectionHeaderSize,
          body: blueprint.typography.bodySize,
        },
        lineHeight: blueprint.typography.lineHeight,
        sectionSpacing: blueprint.layout.sectionSpacing,
        colors: {
          primary: blueprint.colors.primary,
          secondary: blueprint.colors.secondary,
          text: blueprint.colors.text,
        },
      };

      const payload: CreateAdminTemplatePayload = {
        slug: slug.trim(),
        name: name.trim(),
        description: description.trim(),
        category,
        engineType,
        config: blueprint,
        defaultLayout,
        previewUrl: previewUrl.trim() || null,
        atsScore: Number(atsScore),
        bestFor: bestFor.trim(),
        features,
        requiredTier,
        isActive,
        isDefault,
        sortOrder: Number(sortOrder),
      };

      if (isEditing && id) {
        const { slug: _ignored, ...updatePayload } = payload;
        return adminService.updateTemplate(id, updatePayload);
      }
      return adminService.createTemplate(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'templates'] });
      queryClient.invalidateQueries({ queryKey: TEMPLATE_QUERY_KEYS.all });
      navigate('/admin/templates');
    },
    onError: (err: unknown) => {
      const apiErr = normalizeError(err, 'Failed to save template');
      setErrorObj(apiErr);
      setErrorMsg(apiErr.message);
    },
  });

  const liveResume = useMemo<Resume>(
    () => ({
      ...SAMPLE_PREVIEW_RESUME,
      layout: {
        ...SAMPLE_PREVIEW_RESUME.layout,
        fontFamily: blueprint.typography.fontFamily,
        lineHeight: blueprint.typography.lineHeight,
        sectionSpacing: blueprint.layout.sectionSpacing,
        fontSize: {
          name: blueprint.typography.nameSize,
          title: blueprint.typography.titleSize,
          sectionHeader: blueprint.typography.sectionHeaderSize,
          body: blueprint.typography.bodySize,
        },
        colors: {
          primary: blueprint.colors.primary,
          secondary: blueprint.colors.secondary,
          text: blueprint.colors.text,
        },
      },
    }),
    [blueprint]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (jsonError) {
      setErrorMsg('Please fix JSON syntax errors before saving.');
      return;
    }
    saveMutation.mutate();
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/templates"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {isEditing ? `Edit Template: ${name || '...'}` : 'Create New Template'}
            </h1>
            <p className="text-xs text-slate-500">
              Live Visual Template Studio — changes preview in real time
            </p>
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={saveMutation.isPending || !name.trim() || !slug.trim() || !description.trim()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
        >
          <Save className="w-4 h-4" />
          {saveMutation.isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Publish Template'}
        </button>
      </div>

      {isEditing && templateQuery.isError && (
        <InlineAlert
          variant="error"
          title="Could not load template"
          message={presentError(templateQuery.error).message}
          action={{
            label: 'Try again',
            icon: 'retry',
            onClick: () => void templateQuery.refetch(),
          }}
        />
      )}

      {errorMsg && (() => {
        const presented = presentError(errorObj || errorMsg, {
          fallbackMessage: 'Failed to save template.',
        });
        return (
          <InlineAlert
            variant="error"
            title={presented.title}
            message={presented.message}
            fieldErrors={presented.fieldErrors}
            onDismiss={() => {
              setErrorMsg(null);
              setErrorObj(null);
            }}
          />
        );
      })()}

      {/* Split-Screen Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Controls Panel */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
        >
          {/* Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50">
            {[
              { id: 'meta', label: 'Metadata', icon: FileText },
              { id: 'design', label: 'Visual Design', icon: Sliders },
              { id: 'json', label: 'Blueprint JSON', icon: Code2 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
            {activeTab === 'meta' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Template Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!isEditing && !slugTouched) {
                        setSlug(slugify(e.target.value));
                      }
                    }}
                    placeholder="e.g. Executive Two Column"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Slug * (lowercase-with-hyphens)
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isEditing}
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugify(e.target.value));
                    }}
                    placeholder="executive-two-column"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Concise description shown in Template Selector..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    >
                      <option value="professional">Professional</option>
                      <option value="modern">Modern</option>
                      <option value="minimal">Minimal</option>
                      <option value="academic">Academic</option>
                      <option value="creative">Creative</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Required Tier
                    </label>
                    <select
                      value={requiredTier}
                      onChange={(e) => setRequiredTier(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    >
                      <option value="free">Free</option>
                      <option value="pro">Pro</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ATS Score
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={atsScore}
                      onChange={(e) => setAtsScore(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={sortOrder}
                      onChange={(e) => setSortOrder(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Engine
                    </label>
                    <select
                      value={engineType}
                      onChange={(e) => setEngineType(e.target.value as 'schema' | 'builtin')}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    >
                      <option value="schema">Schema (Dynamic)</option>
                      <option value="builtin">Built-in</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Best For
                  </label>
                  <input
                    type="text"
                    value={bestFor}
                    onChange={(e) => setBestFor(e.target.value)}
                    placeholder="e.g. Senior engineers, product managers"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Feature Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={featuresText}
                    onChange={(e) => setFeaturesText(e.target.value)}
                    placeholder="Two-column, Accent header, Skill pills"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Custom Thumbnail URL (optional)
                  </label>
                  <input
                    type="url"
                    value={previewUrl}
                    onChange={(e) => setPreviewUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div className="flex items-center gap-6 pt-2">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Active (visible to users)
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={(e) => setIsDefault(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Set as Default
                  </label>
                </div>
              </>
            )}

            {activeTab === 'design' && (
              <>
                {engineType === 'builtin' && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
                    <span>
                      This template currently uses the legacy <strong>Built-in</strong> React
                      component. Switch to <strong>Schema</strong> engine for visual design changes
                      to apply in the user editor.
                    </span>
                    <button
                      type="button"
                      onClick={() => setEngineType('schema')}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded text-[11px] flex-shrink-0"
                    >
                      Switch to Schema
                    </button>
                  </div>
                )}

                {/* Layout */}
                <div className="space-y-3 pb-4 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Layout
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Column Structure
                      </label>
                      <select
                        value={blueprint.layout.type}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            layout: { ...p.layout, type: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="single-column">Single Column</option>
                        <option value="two-column-left">Two Column (Left Sidebar)</option>
                        <option value="two-column-right">Two Column (Right Sidebar)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Section Spacing ({blueprint.layout.sectionSpacing}px)
                      </label>
                      <input
                        type="range"
                        min={8}
                        max={28}
                        value={blueprint.layout.sectionSpacing}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            layout: { ...p.layout, sectionSpacing: Number(e.target.value) },
                          }))
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Header */}
                <div className="space-y-3 pb-4 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Header
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Style</label>
                      <select
                        value={blueprint.header.style}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            header: { ...p.header, style: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="classic">Classic</option>
                        <option value="modern-banner">Modern Banner</option>
                        <option value="minimal">Minimal</option>
                        <option value="split">Split (Left/Right)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Alignment
                      </label>
                      <select
                        value={blueprint.header.alignment}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            header: { ...p.header, alignment: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Name Casing
                      </label>
                      <select
                        value={blueprint.header.nameTransform}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            header: { ...p.header, nameTransform: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="uppercase">UPPERCASE</option>
                        <option value="capitalize">Title Case</option>
                        <option value="none">Normal</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Contact Separator
                      </label>
                      <select
                        value={blueprint.header.contactSeparator}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            header: { ...p.header, contactSeparator: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="pipe">Pipe (|)</option>
                        <option value="dot">Dot (•)</option>
                        <option value="gap">Whitespace Gap</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={blueprint.header.showBottomBorder}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            header: { ...p.header, showBottomBorder: e.target.checked },
                          }))
                        }
                      />
                      Show header bottom border
                    </label>
                    {blueprint.header.style === 'modern-banner' && (
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                        <span>Banner BG</span>
                        <input
                          type="color"
                          value={blueprint.header.backgroundColor || blueprint.colors.primary}
                          onChange={(e) =>
                            updateBlueprint((p) => ({
                              ...p,
                              header: { ...p.header, backgroundColor: e.target.value },
                            }))
                          }
                          className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Typography */}
                <div className="space-y-3 pb-4 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Typography (ATS-Safe)
                  </h3>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Font Family
                    </label>
                    <select
                      value={blueprint.typography.fontFamily}
                      onChange={(e) =>
                        updateBlueprint((p) => ({
                          ...p,
                          typography: { ...p.typography, fontFamily: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                    >
                      {ATS_SAFE_FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Name (pt)</label>
                      <input
                        type="number"
                        min={14}
                        max={36}
                        value={blueprint.typography.nameSize}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            typography: { ...p.typography, nameSize: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Heading (pt)</label>
                      <input
                        type="number"
                        min={9}
                        max={18}
                        value={blueprint.typography.sectionHeaderSize}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            typography: {
                              ...p.typography,
                              sectionHeaderSize: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Body (pt)</label>
                      <input
                        type="number"
                        min={8}
                        max={13}
                        step={0.5}
                        value={blueprint.typography.bodySize}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            typography: { ...p.typography, bodySize: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Colors */}
                <div className="space-y-3 pb-4 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Colors
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    {(
                      [
                        ['primary', 'Primary'],
                        ['secondary', 'Secondary'],
                        ['text', 'Body Text'],
                        ['muted', 'Muted'],
                        ['background', 'Page BG'],
                        ['sidebarBg', 'Sidebar BG'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="block">
                        <span className="block text-xs text-slate-600 mb-1">{label}</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={(blueprint.colors as any)[key] || '#ffffff'}
                            onChange={(e) =>
                              updateBlueprint((p) => ({
                                ...p,
                                colors: { ...p.colors, [key]: e.target.value },
                              }))
                            }
                            className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                          />
                          <span className="text-[11px] font-mono text-slate-500">
                            {(blueprint.colors as any)[key] || '#ffffff'}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Sections */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Sections
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Header Decoration
                      </label>
                      <select
                        value={blueprint.sections.headerDecoration}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            sections: { ...p.sections, headerDecoration: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="border-bottom">Bottom Border</option>
                        <option value="left-accent">Left Accent Bar</option>
                        <option value="background-pill">Background Pill</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Skills Display
                      </label>
                      <select
                        value={blueprint.sections.skillsDisplay}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            sections: { ...p.sections, skillsDisplay: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="categorized">Categorized List</option>
                        <option value="grid">2-Column Grid</option>
                        <option value="pills">Tag Pills</option>
                        <option value="inline">Inline Comma List</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Bullet Style
                      </label>
                      <select
                        value={blueprint.sections.bulletStyle}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            sections: { ...p.sections, bulletStyle: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="disc">Disc (•)</option>
                        <option value="hyphen">Hyphen (-)</option>
                        <option value="square">Square (▪)</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Section Heading Case
                      </label>
                      <select
                        value={blueprint.sections.headerTransform}
                        onChange={(e) =>
                          updateBlueprint((p) => ({
                            ...p,
                            sections: { ...p.sections, headerTransform: e.target.value as any },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="uppercase">UPPERCASE</option>
                        <option value="capitalize">Title Case</option>
                        <option value="none">Normal</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'json' && (
              <div className="space-y-2">
                <p className="text-xs text-slate-500">
                  Edit the declarative TemplateBlueprint JSON directly. Changes update the live
                  preview immediately.
                </p>
                <textarea
                  rows={22}
                  value={jsonDraft}
                  onChange={(e) => handleJsonChange(e.target.value)}
                  className="w-full font-mono text-xs p-3 border border-slate-200 rounded-lg bg-slate-900 text-emerald-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {jsonError && <p className="text-xs text-rose-600">{jsonError}</p>}
              </div>
            )}
          </div>
        </form>

        {/* Right Live Preview Panel */}
        <div className="xl:col-span-7 bg-slate-200/70 rounded-xl border border-slate-200 p-4 sm:p-6 overflow-x-auto">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Eye className="w-3.5 h-3.5" />
              Live Preview (Schema Engine)
            </span>
            <span className="text-[11px] text-slate-500">
              Matches Editor & Puppeteer PDF output
            </span>
          </div>
          <div className="bg-white shadow-lg rounded overflow-hidden mx-auto">
            <ResumePreview resume={liveResume} blueprintOverride={blueprint} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminTemplateEditorPage;
