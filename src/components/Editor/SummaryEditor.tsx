import React, { useState, useCallback, useRef, useEffect } from "react";
import { Textarea, Button } from "../UI";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { frontendResumeToBackendContent } from "../../utils/resumeConverter";

/**
 * Summary Editor Component Props
 */
export interface SummaryEditorProps {
  className?: string;
}

/**
 * ATS Keywords by category for suggestions
 */
const ATS_KEYWORDS = {
  technical: [
    "software development",
    "full-stack",
    "agile",
    "cloud computing",
    "microservices",
    "API development",
    "database design",
    "DevOps",
    "CI/CD",
    "testing",
    "debugging",
    "optimization",
    "scalable",
    "architecture",
  ],
  leadership: [
    "team leadership",
    "project management",
    "mentoring",
    "cross-functional",
    "stakeholder management",
    "strategic planning",
    "process improvement",
    "collaboration",
  ],
  achievements: [
    "increased efficiency",
    "reduced costs",
    "improved performance",
    "delivered projects",
    "exceeded targets",
    "streamlined processes",
    "enhanced user experience",
  ],
};

/**
 * Sample summaries for inspiration
 */
const SAMPLE_SUMMARIES = [
  "Experienced software engineer with 5+ years developing scalable web applications using React, Node.js, and cloud technologies. Proven track record of leading cross-functional teams and delivering high-quality solutions that improve user experience and business outcomes.",

  "Full-stack developer specializing in modern JavaScript frameworks and cloud-native architectures. Strong background in agile methodologies, API development, and database optimization. Passionate about mentoring junior developers and implementing best practices.",

  "Results-driven software engineer with expertise in microservices architecture and DevOps practices. Successfully delivered 15+ projects on time and under budget while maintaining 99.9% system uptime. Experienced in leading technical initiatives and process improvements.",
];

/**
 * Tips for writing effective summaries
 */
const SUMMARY_TIPS = [
  "Keep it concise: 3-5 sentences, 150-300 characters",
  "Start with your years of experience and main expertise",
  "Include 2-3 key technical skills or technologies",
  "Mention leadership or collaboration experience",
  "End with what you're passionate about or seeking",
  "Use action words and quantifiable achievements",
  "Avoid first-person pronouns (I, me, my)",
  "Include industry-specific keywords for ATS",
];

/**
 * Professional Summary Editor Component
 *
 * Provides a comprehensive editor for the professional summary section with:
 * - Large textarea with auto-resize
 * - Character and word count tracking
 * - ATS keyword suggestions
 * - Real-time validation
 * - Sample summaries
 * - Writing tips
 * - Collapsible interface
 */
export const SummaryEditor: React.FC<SummaryEditorProps> = ({
  className = "",
}) => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();
  const [showTips, setShowTips] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const [showKeywords, setShowKeywords] = useState(false);

  // Find the summary section
  const summarySection = (resume.sections || []).find(
    (section) => section.type === "summary"
  );

  const propsSummary = summarySection?.content
    ? (summarySection.content as { summary: string }).summary
    : "";

  // Local state for immediate UI updates
  const [localSummary, setLocalSummary] = useState(propsSummary);
  const lastDispatchedSummaryRef = useRef(propsSummary);

  // Sync local state when props change externally (e.g., loading saved data, undo/redo)
  useEffect(() => {
    if (propsSummary !== lastDispatchedSummaryRef.current) {
      setLocalSummary(propsSummary);
      lastDispatchedSummaryRef.current = propsSummary;
    }
  }, [propsSummary, summarySection?.id, resume.id]);

  // Character and word counts (use local state)
  const charCount = localSummary.length;
  const wordCount = localSummary.trim() ? localSummary.trim().split(/\s+/).length : 0;

  // Validation states (allow standard resume punctuation like +, /, %, &, ', ", #, @)
  const isOptimalLength = charCount >= 150 && charCount <= 300;
  const hasSpecialChars = /[^\w\s.,;:!?()'"\/+&%#@\-–—]/.test(localSummary);
  const isValidFormat = !hasSpecialChars;

  // Ref to store the debounce timer
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * Save to backend helper
   */
  const saveToBackend = async (updatedValue: string) => {
    if (!currentResume) return;

    try {
      const content = frontendResumeToBackendContent(resume);
      content.summary = updatedValue;
      await updateResume({ content });
    } catch (err) {
      console.error("Autosave failed:", err);
    }
  };

  const pendingUpdateRef = useRef<(() => void) | null>(null);

  /**
   * Debounced update function
   */
  const debouncedUpdate = useCallback(
    (value: string) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      const commit = () => {
        pendingUpdateRef.current = null;
        debounceTimerRef.current = null;
        if (summarySection) {
          lastDispatchedSummaryRef.current = value;
          // 1. Update local context
          dispatch({
            type: "UPDATE_SECTION",
            payload: {
              id: summarySection.id,
              updates: {
                content: { summary: value },
              },
            },
          });

          // 2. Persist to backend
          saveToBackend(value);
        }
      };

      pendingUpdateRef.current = commit;
      debounceTimerRef.current = setTimeout(commit, 1000); // 1 second debounce for backend
    },
    [dispatch, summarySection, resume, currentResume, updateResume]
  );

  // Flush pending summary edits on unmount so navigating away never loses text
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        pendingUpdateRef.current?.();
      }
    };
  }, []);

  /**
   * Handle summary text change
   */
  const handleSummaryChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    // Update local state immediately
    setLocalSummary(value);
    // Debounce parent update
    debouncedUpdate(value);
  };

  /**
   * Insert sample summary
   */
  const insertSample = (sample: string) => {
    // Update local state immediately
    setLocalSummary(sample);
    lastDispatchedSummaryRef.current = sample;

    // Update parent
    if (summarySection) {
      dispatch({
        type: "UPDATE_SECTION",
        payload: {
          id: summarySection.id,
          updates: {
            content: { summary: sample },
          },
        },
      });
      
      // Save to backend immediately for selection
      saveToBackend(sample);
    }
    setShowSamples(false);
  };

  /**
   * Insert keyword at cursor position
   */
  const insertKeyword = (keyword: string) => {
    const textarea = document.querySelector('textarea[data-summary-editor]') as HTMLTextAreaElement;
    if (textarea && summarySection) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentText = localSummary;
      const newText = currentText.substring(0, start) + keyword + currentText.substring(end);

      // Update local state immediately
      setLocalSummary(newText);
      lastDispatchedSummaryRef.current = newText;

      // Update parent
      dispatch({
        type: "UPDATE_SECTION",
        payload: {
          id: summarySection.id,
          updates: {
            content: { summary: newText },
          },
        },
      });
      
      // Save to backend
      saveToBackend(newText);

      // Restore cursor position
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + keyword.length, start + keyword.length);
      }, 0);
    }
  };

  /**
   * Get character count color based on length
   */
  const getCharCountColor = () => {
    if (charCount < 150) return "text-warning";
    if (charCount > 300) return "text-danger";
    return "text-success";
  };

  // Don't render if no summary section exists
  if (!summarySection) {
    return null;
  }

  return (
    <div className={className}>
      {/* Editor Content */}
      <div className="space-y-4">
        {/* Main Editor */}
        <div className="space-y-4">
          <Textarea
            data-summary-editor
            value={localSummary}
            onChange={handleSummaryChange}
            placeholder="Write a compelling 3-5 sentence summary highlighting your experience, key skills, and career objectives..."
            autoResize
            maxLength={500}
            showCharCount={false}
            rows={6}
            className="text-sm leading-relaxed"
            helperText={
              !isValidFormat
                ? "Avoid special characters for ATS compatibility"
                : isOptimalLength
                  ? "Perfect length for ATS scanning"
                  : charCount < 150
                    ? "Consider adding more detail (150-300 characters recommended)"
                    : "Consider shortening for better readability"
            }
            error={!isValidFormat ? "Contains special characters that may not be ATS-friendly" : undefined}
          />

          {/* Stats */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-ink-muted">
                Words: <span className="font-semibold text-ink">{wordCount}</span>
              </span>
              <span className="text-ink-muted">
                Characters: <span className={`font-semibold ${getCharCountColor()}`}>{charCount}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {isOptimalLength && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-success-soft text-success">
                  ✓ Optimal length
                </span>
              )}
              {isValidFormat && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-soft text-accent">
                  ✓ ATS-friendly
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={showSamples ? "soft" : "secondary"}
              size="sm"
              onClick={() => setShowSamples(!showSamples)}
              leftIcon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              }
            >
              Sample summaries
            </Button>
            <Button
              variant={showKeywords ? "soft" : "secondary"}
              size="sm"
              onClick={() => setShowKeywords(!showKeywords)}
              leftIcon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              }
            >
              ATS keywords
            </Button>
            <Button
              variant={showTips ? "soft" : "secondary"}
              size="sm"
              onClick={() => setShowTips(!showTips)}
              leftIcon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
            >
              Writing tips
            </Button>
          </div>
        </div>

        {/* Collapsible Sections */}
        <div className="space-y-3">
          {/* Writing Tips */}
          {showTips && (
            <div className="bg-canvas border border-border-ui rounded-card p-3.5">
              <h4 className="text-[12px] font-semibold text-ink mb-2 flex items-center">
                <svg className="w-3.5 h-3.5 mr-1.5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Writing tips
              </h4>
              <ul className="space-y-1.5 text-[12px] text-ink-muted">
                {SUMMARY_TIPS.map((tip, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-accent mr-1.5 flex-shrink-0">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ATS Keywords */}
          {showKeywords && (
            <div className="bg-canvas border border-border-ui rounded-card p-3.5">
              <h4 className="text-[12px] font-semibold text-ink mb-2 flex items-center">
                <svg className="w-3.5 h-3.5 mr-1.5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
                ATS keywords
              </h4>
              <div className="space-y-2.5">
                {Object.entries(ATS_KEYWORDS).map(([category, keywords]) => (
                  <div key={category}>
                    <h5 className="text-[11px] font-semibold text-ink-muted mb-1.5 capitalize">
                      {category}
                    </h5>
                    <div className="flex flex-wrap gap-1.5">
                      {keywords.slice(0, 6).map((keyword) => (
                        <button
                          type="button"
                          key={keyword}
                          onClick={() => insertKeyword(keyword)}
                          className="inline-flex items-center px-2 py-0.5 rounded-control text-[12px] font-medium bg-surface border border-border-ui text-ink hover:border-accent-border hover:bg-accent-soft hover:text-accent transition-colors"
                        >
                          {keyword}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sample Summaries */}
          {showSamples && (
            <div className="bg-accent-soft/50 border border-accent-border rounded-card p-3.5">
              <h4 className="text-[12px] font-semibold text-ink mb-2.5 flex items-center">
                <svg className="w-3.5 h-3.5 mr-1.5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Sample summaries
              </h4>
              <div className="space-y-2.5">
                {SAMPLE_SUMMARIES.map((sample, index) => (
                  <div key={index} className="bg-surface rounded-control p-3 border border-border-ui">
                    <p className="text-[12px] text-ink-muted mb-2 leading-relaxed">
                      {sample}
                    </p>
                    <Button
                      variant="soft"
                      size="sm"
                      onClick={() => insertSample(sample)}
                    >
                      Use this sample
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SummaryEditor;