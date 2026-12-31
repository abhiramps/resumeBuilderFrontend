import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { ArrowRight, ChevronUp } from "lucide-react";
import { Input } from "../UI";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { PersonalInfo } from "../../types/resume.types";
import { frontendResumeToBackendContent } from "../../utils/resumeConverter";
import { extractFieldErrors } from "../../utils/apiError";
import { humanizeValidationMessage } from "../../utils/errorMessages";

export interface PersonalInfoEditorProps {
  className?: string;
  /** Optional controlled expanded state (legacy compat) */
  isExpanded?: boolean;
  /** Optional controlled toggle handler (legacy compat) */
  onToggleExpand?: () => void;
  /** Callback to return to the Resume outline */
  onBackToSections?: () => void;
  /** Callback to advance to the next section in outline order */
  onNextSection?: () => void;
  /** Optional label for the next section (for tooltip/aria) */
  nextSectionTitle?: string;
  /** Optional field key to auto-focus (e.g. from ATS Fix link) */
  focusField?: string | null;
  /** Optional nonce to re-trigger focus on repeated clicks to the same field */
  focusNonce?: number;
}

interface ValidationErrors {
  fullName?: string;
  title?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[\+]?[\d]{7,16}$/;
const urlRegex =
  /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;

const URL_EXAMPLES: Record<string, string> = {
  LinkedIn: "https://linkedin.com/in/yourprofile",
  GitHub: "https://github.com/username",
  Portfolio: "https://yourportfolio.com",
};

const LINK_FIELDS = new Set(["linkedin", "github", "portfolio"]);

export const PersonalInfoEditor: React.FC<PersonalInfoEditorProps> = ({
  className = "",
  focusField,
  focusNonce,
}) => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume, lastError } = useResumeBackend();
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>(
    resume.personalInfo
  );
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [clearedBackendFields, setClearedBackendFields] = useState<
    Partial<Record<keyof ValidationErrors, boolean>>
  >({});
  const [showLinks, setShowLinks] = useState(false);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);
  const linkedinRef = useRef<HTMLInputElement>(null);
  const githubRef = useRef<HTMLInputElement>(null);
  const portfolioRef = useRef<HTMLInputElement>(null);

  const backendFieldErrors = useMemo<ValidationErrors>(() => {
    if (!lastError || lastError.code !== "VALIDATION_ERROR") return {};
    const raw = extractFieldErrors(lastError);
    const mapped: ValidationErrors = {};
    for (const [path, msg] of Object.entries(raw)) {
      const match = path.match(/^(?:content\.)?personalInfo\.(\w+)$/i);
      if (!match) continue;
      const rawKey = match[1];
      const normalizedKey = (
        rawKey === "website" ? "portfolio" : rawKey
      ) as keyof ValidationErrors;
      mapped[normalizedKey] = humanizeValidationMessage(msg, path);
    }
    return mapped;
  }, [lastError]);

  useEffect(() => {
    setClearedBackendFields({});
    if (
      backendFieldErrors.linkedin ||
      backendFieldErrors.github ||
      backendFieldErrors.portfolio
    ) {
      setShowLinks(true);
    }
  }, [lastError, backendFieldErrors]);

  useEffect(() => {
    setPersonalInfo(resume.personalInfo);
  }, [resume.personalInfo]);

  // Expand Online profiles when focusing a link field
  useEffect(() => {
    if (focusField && LINK_FIELDS.has(focusField)) {
      setShowLinks(true);
    }
  }, [focusField, focusNonce]);

  // Focus target field when navigated from ATS Fix link or Save Error Banner
  useEffect(() => {
    if (!focusField) return;
    if (LINK_FIELDS.has(focusField) && !showLinks) return;

    const map: Record<string, React.RefObject<HTMLInputElement | null>> = {
      fullName: fullNameRef,
      title: titleRef,
      email: emailRef,
      phone: phoneRef,
      location: locationRef,
      linkedin: linkedinRef,
      github: githubRef,
      portfolio: portfolioRef,
    };
    const targetRef = map[focusField];
    if (targetRef?.current) {
      requestAnimationFrame(() => {
        targetRef.current?.focus();
        targetRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }, [focusField, focusNonce, showLinks]);

  const validateEmail = (email: string): string | undefined => {
    if (!email.trim()) return "Email is required";
    if (!emailRegex.test(email)) return "Please enter a valid email address";
    return undefined;
  };

  const validatePhone = (phone: string): string | undefined => {
    if (!phone.trim()) return undefined;
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, "");
    if (!phoneRegex.test(cleanPhone)) return "Please enter a valid phone number";
    return undefined;
  };

  const validateUrl = (url: string, fieldName: string): string | undefined => {
    const trimmed = url.trim();
    if (!trimmed) return undefined;
    if (!/^https?:\/\//i.test(trimmed)) {
      const example = URL_EXAMPLES[fieldName];
      return example
        ? `Please enter a valid ${fieldName} URL starting with https:// (e.g. ${example})`
        : `Please enter a valid ${fieldName} URL starting with https://`;
    }
    if (!urlRegex.test(trimmed)) return `Please enter a valid ${fieldName} URL`;
    return undefined;
  };

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCommitRef = useRef<(() => void) | null>(null);

  const saveToBackend = useCallback(
    async (updatedInfo: PersonalInfo) => {
      if (!currentResume) return;
      try {
        const content = frontendResumeToBackendContent({
          ...resume,
          personalInfo: updatedInfo,
        });
        await updateResume({ content });
      } catch (err) {
        console.error("Autosave failed:", err);
      }
    },
    [currentResume, resume, updateResume]
  );

  const debouncedSave = useCallback(
    (updatedInfo: PersonalInfo) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      const commit = () => {
        pendingCommitRef.current = null;
        debounceTimerRef.current = null;
        dispatch({
          type: "UPDATE_PERSONAL_INFO",
          payload: updatedInfo,
        });
        saveToBackend(updatedInfo);
      };

      pendingCommitRef.current = commit;
      debounceTimerRef.current = setTimeout(commit, 500);
    },
    [dispatch, saveToBackend]
  );

  const handleInputChange = (field: keyof PersonalInfo, value: string) => {
    const updatedInfo = { ...personalInfo, [field]: value };
    setPersonalInfo(updatedInfo);

    let fieldError: string | undefined;
    switch (field) {
      case "email":
        fieldError = validateEmail(value);
        break;
      case "phone":
        fieldError = validatePhone(value);
        break;
      case "linkedin":
        fieldError = validateUrl(value, "LinkedIn");
        break;
      case "github":
        fieldError = validateUrl(value, "GitHub");
        break;
      case "portfolio":
        fieldError = validateUrl(value, "Portfolio");
        break;
      default:
        fieldError = undefined;
    }

    const nextErrors = {
      ...errors,
      [field]: fieldError,
    };
    setErrors(nextErrors);
    setClearedBackendFields((prev) => ({
      ...prev,
      [field]: true,
    }));

    const hasClientValidationError = Object.values(nextErrors).some(Boolean);
    if (hasClientValidationError) {
      dispatch({
        type: "UPDATE_PERSONAL_INFO",
        payload: updatedInfo,
      });
      return;
    }

    debouncedSave(updatedInfo);
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        pendingCommitRef.current?.();
      }
    };
  }, []);

  const fieldError = (key: keyof ValidationErrors): string | undefined =>
    errors[key] || (!clearedBackendFields[key] ? backendFieldErrors[key] : undefined);

  const hasLinksError = Boolean(
    fieldError("linkedin") || fieldError("github") || fieldError("portfolio")
  );

  const linksCount = [
    personalInfo.linkedin,
    personalInfo.github,
    personalInfo.portfolio,
  ].filter((v) => v && v.trim().length > 0).length;

  const phoneMissingHelper = !personalInfo.phone?.trim()
    ? "Recommended · Add a phone number for recruiters."
    : undefined;

  return (
    <div
      data-tutorial="personal-info"
      data-section-id="personal-info"
      className={`space-y-4 ${className}`}
    >
      <div className="space-y-4">
        <Input
          ref={fullNameRef}
          label="Full name"
          value={personalInfo.fullName || ""}
          onChange={(e) => handleInputChange("fullName", e.target.value)}
          error={fieldError("fullName")}
          placeholder="Maya Nair"
        />

        <Input
          ref={titleRef}
          label="Professional title"
          value={personalInfo.title || ""}
          onChange={(e) => handleInputChange("title", e.target.value)}
          error={fieldError("title")}
          placeholder="Backend Engineer"
        />

        <Input
          ref={emailRef}
          label="Email"
          type="email"
          value={personalInfo.email || ""}
          onChange={(e) => handleInputChange("email", e.target.value)}
          error={fieldError("email")}
          placeholder="maya@example.com"
        />

        <Input
          ref={phoneRef}
          label="Phone number"
          type="tel"
          value={personalInfo.phone || ""}
          onChange={(e) => handleInputChange("phone", e.target.value)}
          error={fieldError("phone")}
          helperText={phoneMissingHelper}
          placeholder="+1 (555) 123-4567"
        />

        <Input
          ref={locationRef}
          label="Location"
          value={personalInfo.location || ""}
          onChange={(e) => handleInputChange("location", e.target.value)}
          error={fieldError("location")}
          placeholder="Kochi, India"
        />
      </div>

      {/* Collapsible Online Profiles Disclosure */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowLinks((prev) => !prev)}
          aria-expanded={showLinks}
          className={`inline-flex items-center gap-1.5 min-h-[40px] text-[14px] font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-control ${
            hasLinksError ? "text-danger" : "text-accent"
          }`}
        >
          <span>
            Online profiles · {linksCount} {linksCount === 1 ? "link" : "links"}
            {hasLinksError ? " · Needs attention" : ""}
          </span>
          {showLinks ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
        </button>

        {showLinks && (
          <div className="mt-3 p-4 rounded-card bg-canvas border border-border-ui space-y-4">
            <Input
              ref={linkedinRef}
              label="LinkedIn URL"
              type="url"
              value={personalInfo.linkedin || ""}
              onChange={(e) => handleInputChange("linkedin", e.target.value)}
              error={fieldError("linkedin")}
              placeholder="https://linkedin.com/in/maya"
            />

            <Input
              ref={githubRef}
              label="GitHub URL"
              type="url"
              value={personalInfo.github || ""}
              onChange={(e) => handleInputChange("github", e.target.value)}
              error={fieldError("github")}
              placeholder="https://github.com/maya"
            />

            <Input
              ref={portfolioRef}
              label="Portfolio URL"
              type="url"
              value={personalInfo.portfolio || ""}
              onChange={(e) => handleInputChange("portfolio", e.target.value)}
              error={fieldError("portfolio")}
              placeholder="https://maya.dev"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default PersonalInfoEditor;
