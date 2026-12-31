import { useRef, useCallback, useState } from 'react';
import { Resume } from '../types/resume.types';
import { resumeService } from '../services/resume.service';
import { useToast } from '../contexts/ToastContext';
import { useUpgradePrompt } from '../contexts/UpgradePromptContext';
import { isUpgradeError } from '../utils/apiError';

export interface PDFExportOptions {
  fileName?: string;
}

export interface UsePDFExportReturn {
  componentRef: React.RefObject<HTMLDivElement>;
  handleExport: (options?: PDFExportOptions, additionalStyles?: string) => Promise<void>;
  isExporting: boolean;
}

export const formatExportFileName = (fullName?: string, extension?: string): string => {
  const name = (fullName || 'Resume').trim().replace(/\s+/g, '_');
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
  return `${name}_Resume_${date}_${time}${extension ? `.${extension}` : ''}`;
};

/**
 * Custom hook for PDF export functionality using Server-Side Generation
 * 
 * Captures the current HTML and CSS of the resume preview and sends it to the backend
 * for high-quality PDF generation via Puppeteer.
 */
export const usePDFExport = (resume: Resume, externalRef?: React.RefObject<HTMLDivElement>): UsePDFExportReturn => {
  const localRef = useRef<HTMLDivElement>(null);
  const componentRef = externalRef || localRef;
  const [isExporting, setIsExporting] = useState(false);
  const toast = useToast();
  const { showUpgradePrompt } = useUpgradePrompt();

  // Generate filename based on resume data and current timestamp
  const generateFileName = useCallback((customName?: string): string => {
    if (customName) return customName;

    return formatExportFileName(resume.personalInfo.fullName, 'pdf');
  }, [resume.personalInfo.fullName]);

  // Extract all stylesheets including Tailwind styles
  const extractStyles = useCallback((): string => {
    let cssString = '';

    // Add explicit font-family override for the resume
    // This ensures the user's selected font is applied in server-side PDF generation
    const fontFamily = resume.layout.fontFamily || 'Arial';
    const isSerif = /times|georgia|serif/i.test(fontFamily);
    const quotedFont =
      fontFamily.includes(',') || fontFamily.includes("'") || fontFamily.includes('"')
        ? fontFamily
        : `'${fontFamily}'`;
    const fallback = isSerif
      ? 'serif'
      : "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const fontOverride = `
      /* Force font-family for PDF generation */
      body, * {
        font-family: ${quotedFont}, ${fallback} !important;
      }
    `;

    cssString += fontOverride;

    const styleSheets = Array.from(document.styleSheets);

    styleSheets.forEach((sheet) => {
      try {
        if (sheet.cssRules) {
          const rules = Array.from(sheet.cssRules);
          rules.forEach((rule) => {
            cssString += rule.cssText;
          });
        }
      } catch (e) {
        console.warn('Could not read stylesheet rule', e);
      }
    });

    return cssString;
  }, [resume.layout.fontFamily]);

  // Export handler
  const handleExport = useCallback(async (options?: PDFExportOptions, additionalStyles?: string) => {
    if (!componentRef.current) {
      toast.warning('Resume preview is not ready yet. Switch to Preview and try again.', {
        title: 'Preview not ready',
      });
      return;
    }

    try {
      setIsExporting(true);

      // 1. Capture clean HTML content (strip live editor highlight, canvas chrome & direct-edit attributes)
      const exportClone = componentRef.current.cloneNode(true) as HTMLElement;
      exportClone
        .querySelectorAll('[data-canvas-ui]')
        .forEach((node) => {
          node.remove();
        });
      exportClone
        .querySelectorAll('.preview-section-active, .preview-section-pulse')
        .forEach((node) => {
          node.classList.remove('preview-section-active', 'preview-section-pulse');
        });
      exportClone
        .querySelectorAll(
          '.canvas-section-frame, .canvas-item-frame, .canvas-header-frame, .canvas-bullet-row, .canvas-removable-block, .is-canvas-selected'
        )
        .forEach((node) => {
          node.classList.remove(
            'canvas-section-frame',
            'canvas-item-frame',
            'canvas-header-frame',
            'canvas-bullet-row',
            'canvas-removable-block',
            'is-canvas-selected'
          );
        });
      exportClone
        .querySelectorAll('[contenteditable], .canvas-editable')
        .forEach((node) => {
          node.removeAttribute('contenteditable');
          node.removeAttribute('data-placeholder');
          node.removeAttribute('data-canvas-editable');
          node.removeAttribute('spellcheck');
          node.classList.remove('canvas-editable');
        });
      const htmlContent = exportClone.outerHTML;

      // 2. Capture Styles
      let cssContent = extractStyles();

      // Append additional styles (like @page rules)
      if (additionalStyles) {
        cssContent += `\n${additionalStyles}`;
      }

      // 3. Send to Backend
      const fileName = generateFileName(options?.fileName);
      const documentTitle = fileName.replace(/\.pdf$/i, '');
      const pdfBlob = await resumeService.exportResume(htmlContent, cssContent, documentTitle);

      // 4. Trigger Download
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();

      // Defer revoking Blob URL so Safari/WebKit finishes reading the download stream
      document.body.removeChild(link);
      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 10_000);

      toast.success('PDF downloaded.', 'Export complete');

    } catch (error) {
      console.error('PDF Export failed:', error);
      if (isUpgradeError(error)) {
        showUpgradePrompt(error);
      } else {
        toast.fromError(error, {
          fallbackMessage: 'Failed to generate PDF. Please try again or use Print / Save as PDF.',
          onRetry: () => {
            void handleExport(options, additionalStyles);
          },
        });
      }
    } finally {
      setIsExporting(false);
    }
  }, [resume, generateFileName, extractStyles, componentRef, toast, showUpgradePrompt]);

  return {
    componentRef,
    handleExport,
    isExporting,
  };
};
