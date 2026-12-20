import React, { useState, useEffect, useCallback, useRef } from "react";
import { ArrowRight, ChevronUp } from "lucide-react";
import { Button, Input } from "../UI";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { PersonalInfo } from "../../types/resume.types";
import { frontendResumeToBackendContent } from "../../utils/resumeConverter";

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

export const PersonalInfoEditor: React.FC<PersonalInfoEditorProps> = ({
  className = "",
  onBackToSections,
  onNextSection,
  nextSectionTitle,
  focusField,
}) => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>(
    resume.personalInfo
  );
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [showLinks, setShowLinks] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPersonalInfo(resume.personalInfo);
  }, [resume.personalInfo]);

  // Focus target field when navigated from ATS Fix link
  useEffect(() => {
    if (!focusField) return;
    const map: Record<string, React.RefObject<HTMLInputElement | null>> = {
      email: emailRef,
      phone: phoneRef,
      fullName: fullNameRef,
      location: locationRef,
    };
    const targetRef = map[focusField];
    if (targetRef?.current) {
      requestAnimationFrame(() => {
        targetRef.current?.focus();
        targetRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }, [focusField]);

  const isPersonalInfoValid = (info: PersonalInfo): boolean => {
    if (info.email && info.email.trim() && !emailRegex.test(info.email)) {
      return false;
    }
    if (info.phone && info.phone.trim()) {
      const cleanPhone = info.phone.replace(/[\s\-\(\)]/g, "");
      if (!phoneRegex.test(cleanPhone)) return false;
    }
    if (info.linkedin && !urlRegex.test(info.linkedin)) return false;
    if (info.github && !urlRegex.test(info.github)) return false;
    if (info.portfolio && !urlRegex.test(info.portfolio)) return false;
    return true;
  };

  const validateEmail = (email: string): string | undefined => {
    if (!email.trim()) return "Email is required";
    if (!emailRegex.test(email)) return "Please enter a valid email address";
    return undefined;
  };

  const validatePhone = (phone: string): string | undefined => {
    if (!phone.trim()) return "Add a phone number for recruiters.";
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, "");
    if (!phoneRegex.test(cleanPhone)) return "Please enter a valid phone number";
    return undefined;
  };

  const validateUrl = (url: string, fieldName: string): string | undefined => {
    if (!url.trim()) return undefined;
    if (!urlRegex.test(url)) return `Please enter a valid ${fieldName} URL`;
    return undefined;
  };

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveToBackend = async (updatedInfo: PersonalInfo) => {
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
  };

  const debouncedSave = useCallback(
    (updatedInfo: PersonalInfo) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        dispatch({
          type: "UPDATE_PERSONAL_INFO",
          payload: updatedInfo,
        });

        if (isPersonalInfoValid(updatedInfo)) {
          saveToBackend(updatedInfo);
        }
      }, 500);
    },
    [dispatch, currentResume, updateResume, resume]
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

    setErrors((prev) => ({
      ...prev,
      [field]: fieldError,
    }));

    debouncedSave(updatedInfo);
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const linksCount = [
    personalInfo.linkedin,
    personalInfo.github,
    personalInfo.portfolio,
  ].filter((v) => v && v.trim().length > 0).length;

  const phoneMissingHint =
    !personalInfo.phone?.trim() && !errors.phone
      ? "Add a phone number for recruiters."
      : errors.phone;

  return (
    <div
      data-tutorial="personal-info"
      data-section-id="personal-info"
      className={`space-y-5 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[24px] font-bold tracking-tight text-ink">
          Personal details
        </h2>
      </div>

      <div className="space-y-4">
        <Input
          ref={fullNameRef}
          label="Full name"
          value={personalInfo.fullName || ""}
          onChange={(e) => handleInputChange("fullName", e.target.value)}
          error={errors.fullName}
          placeholder="Maya Nair"
        />

        <Input
          label="Professional title"
          value={personalInfo.title || ""}
          onChange={(e) => handleInputChange("title", e.target.value)}
          error={errors.title}
          placeholder="Backend Engineer"
        />

        <Input
          ref={emailRef}
          label="Email"
          type="email"
          value={personalInfo.email || ""}
          onChange={(e) => handleInputChange("email", e.target.value)}
          error={errors.email}
          placeholder="maya@example.com"
        />

        <Input
          ref={phoneRef}
          label="Phone number"
          type="tel"
          value={personalInfo.phone || ""}
          onChange={(e) => handleInputChange("phone", e.target.value)}
          error={phoneMissingHint}
          placeholder="+1 (555) 123-4567"
        />

        <Input
          ref={locationRef}
          label="Location"
          value={personalInfo.location || ""}
          onChange={(e) => handleInputChange("location", e.target.value)}
          error={errors.location}
          placeholder="Kochi, India"
        />
      </div>

      {/* Collapsible Online Profiles Disclosure */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowLinks((prev) => !prev)}
          aria-expanded={showLinks}
          className="inline-flex items-center gap-1.5 min-h-[40px] text-[14px] font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-control"
        >
          <span>
            Online profiles · {linksCount} {linksCount === 1 ? "link" : "links"}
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
              label="LinkedIn URL"
              type="url"
              value={personalInfo.linkedin || ""}
              onChange={(e) => handleInputChange("linkedin", e.target.value)}
              error={errors.linkedin}
              placeholder="https://linkedin.com/in/maya"
            />

            <Input
              label="GitHub URL"
              type="url"
              value={personalInfo.github || ""}
              onChange={(e) => handleInputChange("github", e.target.value)}
              error={errors.github}
              placeholder="https://github.com/maya"
            />

            <Input
              label="Portfolio URL"
              type="url"
              value={personalInfo.portfolio || ""}
              onChange={(e) => handleInputChange("portfolio", e.target.value)}
              error={errors.portfolio}
              placeholder="https://maya.dev"
            />
          </div>
        )}
      </div>

      {/* Bottom Navigation: Back to sections + Next section */}
      {(onBackToSections || onNextSection) && (
        <div className="grid grid-cols-2 gap-3 pt-2">
          {onBackToSections && (
            <Button variant="secondary" fullWidth onClick={onBackToSections}>
              Back to sections
            </Button>
          )}
          <Button
            variant="primary"
            fullWidth
            onClick={onNextSection}
            disabled={!onNextSection}
            title={nextSectionTitle ? `Next: ${nextSectionTitle}` : undefined}
          >
            <span>Next section</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default PersonalInfoEditor;
