import React from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../UI/BrandMark';
import { LiveResumeThumbnail } from '../Templates/LiveResumeThumbnail';

interface AuthSplitLayoutProps {
  children: React.ReactNode;
  /** Hide the right showcase panel (e.g. for compact confirmation states) */
  singleColumn?: boolean;
}

/**
 * Unified split-screen auth layout matching Web-Sign-in & Mobile-Sign-in.
 */
export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  children,
  singleColumn = false,
}) => {
  if (singleColumn) {
    return (
      <div className="min-h-[100dvh] bg-canvas flex flex-col items-center justify-center px-4 py-10">
        <main className="w-full max-w-[440px]">
          <Link
            to="/"
            className="inline-block mb-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-control"
          >
            <BrandMark size="md" />
          </Link>
          <div className="bg-surface border border-border-ui rounded-card p-6 sm:p-8 shadow-xs">
            {children}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-canvas grid lg:grid-cols-2 overflow-x-hidden">
      {/* Left: Brand + Form */}
      <main className="min-w-0 flex flex-col justify-center px-5 py-10 sm:px-12 lg:px-16 xl:px-24">
        <div className="w-full max-w-[420px] mx-auto">
          <Link
            to="/"
            className="inline-block mb-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-control"
          >
            <BrandMark size="md" />
          </Link>
          {children}
        </div>
      </main>

      {/* Right: Soft accent-tinted live resume preview panel (desktop only) */}
      <div className="hidden lg:flex items-center justify-center p-6 xl:p-10">
        <LiveResumeThumbnail
          variant="showcase"
          templateOverride="modern"
          backdropColor="#EEEBFF"
          className="w-full h-full max-h-[840px] min-h-[600px]"
        />
      </div>
    </div>
  );
};

export default AuthSplitLayout;
