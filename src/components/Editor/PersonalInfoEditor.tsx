import React, { useState, useEffect, useCallback, useRef } from "react";
import { ChevronDown, ChevronUp, User } from "lucide-react";
import { Input } from "../UI";
import { useResumeContext } from "../../contexts/ResumeContext";
import { useResumeBackend } from "../../contexts/ResumeBackendContext";
import { PersonalInfo } from "../../types/resume.types";
import { frontendResumeToBackendContent } from "../../utils/resumeConverter";

export interface PersonalInfoEditorProps {
  className?: string;
  /** Optional controlled expanded state */
  isExpanded?: boolean;
  /** Optional controlled toggle handler */
  onToggleExpand?: () => void;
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
const phoneRegex = /^[\+]?[\d]{1,16}$/;
const urlRegex =
  /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;

export const PersonalInfoEditor: React.FC<PersonalInfoEditorProps> = ({
  className = "",
  isExpanded: controlledExpanded,
  onToggleExpand,
}) => {
  const { resume, dispatch } = useResumeContext();
  const { currentResume, updateResume } = useResumeBackend();
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>(
    resume.personalInfo
  );
  const [errors, setErrors] = useState<ValidationErrors>({});
  // Default expanded so users can start typing immediately
  const [internalExpanded, setInternalExpanded] = useState(true);

  const isExpanded =
    controlledExpanded !== undefined ? controlledExpanded : internalExpanded;

  const handleToggleExpand = () => {
    if (onToggleExpand) {
      onToggleExpand();
    } else {
      setInternalExpanded((prev) => !prev);
    }
  };

  useEffect(() => {
    setPersonalInfo(resume.personalInfo);
  }, [resume.personalInfo]);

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
    if (!phone.trim()) return "Phone number is required";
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
      }, 600);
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

  const filledRequiredCount = [
    personalInfo.fullName,
    personalInfo.title,
    personalInfo.email,
    personalInfo.phone,
    personalInfo.location,
  ].filter((v) => v && v.trim().length > 0).length;

  return (
    <div
      data-tutorial="personal-info"
      data-section-id="personal-info"
      className={`bg-white rounded-xl border transition-all duration-200 ${
        isExpanded
          ? "border-blue-200 shadow-sm ring-1 ring-blue-50"
          : "border-gray-200 hover:border-gray-300"
      } ${className}`}
    >
      {/* Header */}
      <div
        className={`flex items-center gap-2 px-3.5 py-2.5 transition-colors ${
          isExpanded
            ? "bg-blue-50/40 border-b border-gray-200 rounded-t-xl"
            : "bg-white rounded-xl hover:bg-gray-50/80"
        }`}
      >
        <button
          type="button"
          onClick={handleToggleExpand}
          className="flex-1 min-w-0 text-left flex items-center gap-2 py-0.5"
          aria-expanded={isExpanded}
        >
          <User className={`w-4 h-4 ${isExpanded ? "text-blue-600" : "text-gray-500"}`} />
          <span
            className={`text-xs font-semibold tracking-wide ${
              isExpanded ? "text-blue-900" : "text-gray-800"
            }`}
          >
            Personal Information
          </span>
          <span
            className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full flex-shrink-0 ${
              filledRequiredCount === 5
                ? "bg-emerald-50 text-emerald-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {filledRequiredCount}/5
          </span>
          <span className="ml-auto text-gray-400">
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>
      </div>

      {/* Form Content */}
      {isExpanded && (
        <div className="p-3.5 sm:p-4 space-y-5">
          {/* Basic Information */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Full Name"
                value={personalInfo.fullName || ""}
                onChange={(e) => handleInputChange("fullName", e.target.value)}
                error={errors.fullName}
                required
                placeholder="John Doe"
              />

              <Input
                label="Professional Title"
                value={personalInfo.title || ""}
                onChange={(e) => handleInputChange("title", e.target.value)}
                error={errors.title}
                required
                placeholder="Software Engineer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Email Address"
                type="email"
                value={personalInfo.email || ""}
                onChange={(e) => handleInputChange("email", e.target.value)}
                error={errors.email}
                required
                placeholder="john.doe@email.com"
              />

              <Input
                label="Phone Number"
                type="tel"
                value={personalInfo.phone || ""}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                error={errors.phone}
                required
                placeholder="+1 (555) 123-4567"
              />
            </div>

            <Input
              label="Location"
              value={personalInfo.location || ""}
              onChange={(e) => handleInputChange("location", e.target.value)}
              error={errors.location}
              required
              placeholder="San Francisco, CA"
            />
          </div>

          {/* Social Links */}
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Online Profiles (Optional)
            </h4>

            <div className="space-y-3">
              <Input
                label="LinkedIn URL"
                type="url"
                value={personalInfo.linkedin || ""}
                onChange={(e) => handleInputChange("linkedin", e.target.value)}
                error={errors.linkedin}
                placeholder="https://linkedin.com/in/johndoe"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="GitHub URL"
                  type="url"
                  value={personalInfo.github || ""}
                  onChange={(e) => handleInputChange("github", e.target.value)}
                  error={errors.github}
                  placeholder="https://github.com/johndoe"
                />

                <Input
                  label="Portfolio URL"
                  type="url"
                  value={personalInfo.portfolio || ""}
                  onChange={(e) => handleInputChange("portfolio", e.target.value)}
                  error={errors.portfolio}
                  placeholder="https://johndoe.dev"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PersonalInfoEditor;
