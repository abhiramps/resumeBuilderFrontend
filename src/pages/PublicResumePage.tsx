import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Printer, FileText } from 'lucide-react';
import { usePublicResume } from '../hooks/useSharing';
import { backendToFrontendResume } from '../utils/resumeConverter';
import { ResumePreview } from '../components/Preview/ResumePreview';
import { SEO } from '../components/common/SEO';

export const PublicResumePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError } = usePublicResume(slug);

  const frontendResume = useMemo(() => {
    if (!data) return null;
    try {
      return backendToFrontendResume(data as any);
    } catch {
      return null;
    }
  }, [data]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (isError || !data || !frontendResume) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <SEO title="Resume Not Found" noindex />
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 max-w-md w-full text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Resume Unavailable</h1>
          <p className="text-sm text-slate-600">
            This resume link may have been revoked, set to private, or does not exist.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Build Your Own Resume
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <SEO title={data.title || 'Shared Resume'} noindex />

      {/* Top Bar (hidden when printing) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 print:hidden">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-blue-600 flex-shrink-0" />
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
              {data.title || 'Shared Resume'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium rounded-lg transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
          </div>
        </div>
      </header>

      {/* Rendered Resume */}
      <main className="py-6 sm:py-10 px-2 sm:px-4 print:p-0">
        <div className="mx-auto max-w-[8.5in] bg-white shadow-lg rounded-sm overflow-hidden print:shadow-none print:max-w-none">
          <ResumePreview resume={frontendResume} />
        </div>
      </main>

      <footer className="pb-8 text-center text-xs text-slate-500 print:hidden">
        Built with{' '}
        <Link to="/" className="text-blue-600 hover:underline font-medium">
          ResumeBuildr
        </Link>
      </footer>
    </div>
  );
};

export default PublicResumePage;
