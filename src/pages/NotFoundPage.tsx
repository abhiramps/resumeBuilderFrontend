import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { SEO } from "../components/common/SEO";
import { BrandMark } from "../components/UI/BrandMark";
import { Button } from "../components/UI/Button";

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center px-4 py-12">
      <SEO
        title="Page not found"
        description="The page you are looking for could not be found on ResumeBuildr."
        noindex
      />
      <div className="mb-8">
        <Link to="/">
          <BrandMark size="md" />
        </Link>
      </div>
      <div className="max-w-md w-full bg-surface rounded-card border border-border-ui p-8 text-center space-y-5">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-control bg-accent-soft text-accent mx-auto">
          <FileQuestion className="h-6 w-6" />
        </div>
        <div>
          <p className="text-[12px] font-semibold text-accent uppercase tracking-wider mb-1">
            404 error
          </p>
          <h1 className="text-[24px] font-bold text-ink">Page not found</h1>
          <p className="text-[14px] text-ink-muted mt-2 leading-relaxed">
            Sorry, we couldn&apos;t find the page you&apos;re looking for. It may have been moved or removed.
          </p>
        </div>
        <Link to="/" className="inline-block">
          <Button variant="primary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to home
          </Button>
        </Link>
      </div>
    </div>
  );
};
