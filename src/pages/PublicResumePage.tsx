import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, Lock, Printer, RefreshCw } from 'lucide-react';
import { usePublicResume } from '../hooks/useSharing';
import { backendToFrontendResume } from '../utils/resumeConverter';
import { normalizeError } from '../utils/apiError';
import { ResumePreview } from '../components/Preview/ResumePreview';
import { BrandMark } from '../components/UI/BrandMark';
import { Button } from '../components/UI/Button';
import { SEO } from '../components/common/SEO';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

export const PublicResumePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError, error, refetch } = usePublicResume(slug);
  const paperHostRef = useRef<HTMLDivElement>(null);
  const paperContentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(A4_HEIGHT_PX);

  const frontendResume = useMemo(() => {
    if (!data) return null;
    try {
      return backendToFrontendResume(data as any);
    } catch {
      return null;
    }
  }, [data]);

  useEffect(() => {
    const host = paperHostRef.current;
    if (!host) return;
    const updateScale = () => {
      const available = host.clientWidth;
      if (available <= 0) return;
      setScale(Math.min(1, Math.max(0.32, available / A4_WIDTH_PX)));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(host);
    return () => ro.disconnect();
  }, [frontendResume]);

  useEffect(() => {
    const node = paperContentRef.current;
    if (!node) return;
    const measure = () => {
      setContentHeight(Math.max(A4_HEIGHT_PX, node.scrollHeight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [frontendResume]);

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-canvas flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (isError || !data || !frontendResume) {
    const apiErr = isError ? normalizeError(error) : null;
    const isTransient = Boolean(
      apiErr && (apiErr.isNetworkError || apiErr.isTimeout || apiErr.status >= 500)
    );

    return (
      <div className="min-h-[100dvh] bg-canvas flex items-center justify-center p-6">
        <SEO title={isTransient ? 'Unable to load resume' : 'Resume unavailable'} noindex />
        <main className="bg-surface rounded-card border border-border-ui p-8 max-w-md w-full text-center space-y-4">
          <div
            className={`w-12 h-12 mx-auto rounded-control flex items-center justify-center ${
              isTransient ? 'bg-warning-soft text-warning' : 'bg-accent-soft text-accent'
            }`}
          >
            {isTransient ? <AlertTriangle className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <h1 className="text-[20px] font-bold text-ink">
            {isTransient ? 'Could not load this resume' : 'Resume unavailable'}
          </h1>
          <p className="text-[14px] text-ink-muted leading-relaxed">
            {isTransient
              ? apiErr?.message ||
                'A temporary connection error prevented loading this resume. Please try again.'
              : 'This resume link may have been revoked, set to private, or does not exist.'}
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
            {isTransient && (
              <Button
                variant="primary"
                onClick={() => void refetch()}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Try again
              </Button>
            )}
            <Link
              to="/"
              className={`inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-control text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                isTransient
                  ? 'bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas'
                  : 'bg-accent text-white hover:bg-accent-hover'
              }`}
            >
              Build your own resume
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const scaledWidth = Math.round(A4_WIDTH_PX * scale);
  const scaledHeight = Math.round(contentHeight * scale);

  return (
    <div className="min-h-[100dvh] bg-canvas print:bg-white">
      <SEO title={data.title || 'Shared resume'} noindex />

      <header className="h-16 bg-surface border-b border-border-ui sticky top-0 z-20 print:hidden">
        <div className="max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/"
              aria-label="ResumeBuildr Home"
              className="flex-shrink-0 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <BrandMark size="sm" showText={false} />
            </Link>
            <h1 className="text-[15px] sm:text-[16px] font-bold text-ink truncate">
              {data.title || 'Shared resume'}
            </h1>
          </div>
          <Button
            variant="primary"
            size="sm"
            className="flex-shrink-0 whitespace-nowrap"
            onClick={() => window.print()}
          >
            <Printer className="w-4 h-4 mr-1.5" />
            <span className="sm:hidden">Save PDF</span>
            <span className="hidden sm:inline">Print / Save PDF</span>
          </Button>
        </div>
      </header>

      <main className="py-6 sm:py-10 px-3 sm:px-6 print:p-0">
        <div ref={paperHostRef} className="mx-auto max-w-[794px] flex justify-center print:block print:max-w-none">
          <div
            className="bg-white shadow-[0_6px_28px_rgba(24,33,57,0.08)] ring-1 ring-[#182139]/5 overflow-hidden print:shadow-none print:ring-0 print:!w-full print:!h-auto print:overflow-visible"
            style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
          >
            <div
              ref={paperContentRef}
              className="print:!transform-none print:!w-full"
              style={{
                width: `${A4_WIDTH_PX}px`,
                minHeight: `${A4_HEIGHT_PX}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            >
              <ResumePreview resume={frontendResume} />
            </div>
          </div>
        </div>
      </main>

      <footer className="pb-8 text-center text-[13px] text-ink-muted print:hidden">
        Built with{' '}
        <Link to="/" className="text-accent hover:underline font-semibold">
          ResumeBuildr
        </Link>
      </footer>
    </div>
  );
};

export default PublicResumePage;
