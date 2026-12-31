import React, { useState, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { Resume, TemplateType } from "../../types/resume.types";
import { useNavigate } from "react-router-dom";
import { Check, Lock, X, ArrowRight, Crown } from "lucide-react";
import {
  LiveResumeThumbnail,
  getTemplateBackdropColor,
  getSamplePreviewResume,
} from "../Templates/LiveResumeThumbnail";
import { useTemplates, usePublicConfig } from "../../hooks/useTemplates";
import { useAuth } from "../../contexts/AuthContext";
import { useResumePagination } from "../../hooks/useResumePagination";
import { useModalA11y } from "../../utils/modalA11y";
import { Button } from "./Button";

interface TemplateSelectorProps {
  currentTemplate: TemplateType;
  onTemplateChange: (template: TemplateType) => void;
  /** Optional live resume so every template card previews the user's real document */
  resume?: Resume;
  isOpen?: boolean;
  onClose?: () => void;
  hideTrigger?: boolean;
}

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  currentTemplate,
  onTemplateChange,
  resume,
  isOpen: controlledIsOpen,
  onClose,
  hideTrigger = false,
}) => {
  const navigate = useNavigate();
  const { templates } = useTemplates();
  const { data: publicConfig } = usePublicConfig();
  const { user } = useAuth();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType | null>(null);

  const premiumGatingEnabled = publicConfig?.settings?.enable_premium_templates === true;
  const billingEnabled = Boolean(publicConfig?.billing?.enabled);
  const userTier = user?.subscriptionTier || "free";
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  const isTemplateLocked = (requiredTier?: string) =>
    premiumGatingEnabled &&
    !isAdmin &&
    Boolean(requiredTier) &&
    requiredTier !== "free" &&
    userTier === "free";

  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;
  const dialogRef = useRef<HTMLDivElement>(null);

  const closeModal = useCallback(() => {
    setSelectedTemplate(null);
    if (isControlled) onClose?.();
    else setInternalIsOpen(false);
  }, [isControlled, onClose]);

  useModalA11y(isOpen, dialogRef, { onClose: closeModal });

  const previewBaseResume = useMemo(
    () => resume || getSamplePreviewResume(),
    [resume]
  );

  const candidateResume = useMemo(
    () => ({
      ...previewBaseResume,
      template: selectedTemplate || currentTemplate,
    }),
    [previewBaseResume, selectedTemplate, currentTemplate]
  );

  const { paginatedResumes } = useResumePagination(candidateResume, {
    paused: !isOpen,
  });
  const candidatePageCount = Math.max(1, paginatedResumes.length);

  const currentInfo = useMemo(
    () => templates.find((t) => t.slug === currentTemplate) || templates[0],
    [templates, currentTemplate]
  );

  const selectedInfo = useMemo(
    () => (selectedTemplate ? templates.find((t) => t.slug === selectedTemplate) : null),
    [templates, selectedTemplate]
  );

  const handleApply = () => {
    if (selectedTemplate) {
      onTemplateChange(selectedTemplate);
    }
    closeModal();
  };

  return (
    <div className={hideTrigger ? undefined : "w-full"}>
      {!hideTrigger && (
        <div className="flex items-center justify-between gap-3 p-3.5 bg-surface border border-border-ui rounded-card">
          <div>
            <p className="text-[12px] text-ink-muted">Current template</p>
            <p className="text-[16px] font-bold text-ink">{currentInfo?.name || "Professional"}</p>
          </div>
          <Button variant="soft" size="sm" onClick={() => setInternalIsOpen(true)}>
            Templates
          </Button>
        </div>
      )}

      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9998] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Choose a template"
          >
            <div
              className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
              onClick={closeModal}
            />

            <div
              ref={dialogRef}
              tabIndex={-1}
              className="relative z-10 bg-surface border border-border-ui rounded-card shadow-2xl max-w-5xl w-full max-h-[90dvh] flex flex-col overflow-hidden focus:outline-none"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border-ui flex-shrink-0">
                <div className="min-w-0">
                  <h2 className="text-[20px] sm:text-[22px] font-bold text-ink">Templates</h2>
                  <p className="text-[13px] sm:text-[14px] text-ink-muted mt-0.5">
                    Compare layouts with your content. Cancel keeps your current resume unchanged.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close templates"
                  className="w-10 h-10 -mr-1.5 flex-shrink-0 rounded-control flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Grid */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-canvas">
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
                  {templates.map((template, idx) => {
                    const isSelected = selectedTemplate === template.slug;
                    const isCurrent = currentTemplate === template.slug;
                    const locked = isTemplateLocked(template.requiredTier);
                    const tint = getTemplateBackdropColor(template.slug, idx);

                    return (
                      <button
                        key={template.id}
                        type="button"
                        disabled={locked && !billingEnabled}
                        onClick={() => {
                          if (locked) {
                            if (billingEnabled) {
                              closeModal();
                              navigate("/pricing");
                            }
                            return;
                          }
                          setSelectedTemplate(template.slug);
                        }}
                        className={`text-left bg-surface rounded-card p-2.5 sm:p-3 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          locked
                            ? billingEnabled
                              ? "border border-warning/35 hover:border-warning/60 opacity-90"
                              : "border border-border-ui opacity-70 cursor-not-allowed"
                            : isSelected || (!selectedTemplate && isCurrent)
                            ? "border-2 border-accent-border shadow-[0_6px_24px_rgba(87,66,206,0.10)]"
                            : "border border-border-ui hover:border-border-ui-strong"
                        }`}
                      >
                        <LiveResumeThumbnail
                          resume={previewBaseResume}
                          templateOverride={template.slug}
                          backdropColor={tint}
                          className="w-full h-[180px] sm:h-[235px]"
                        />

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 pt-2.5 sm:pt-3 pb-0.5 px-1">
                          <span className="text-[14px] sm:text-[15px] font-bold text-ink truncate">
                            {template.name}
                          </span>
                          {locked ? (
                            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-warning flex-shrink-0">
                              {billingEnabled ? (
                                <>
                                  <Crown className="w-3.5 h-3.5" />
                                  Upgrade
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3.5 h-3.5" />
                                  Pro
                                </>
                              )}
                            </span>
                          ) : isCurrent ? (
                            <span className="inline-flex items-center gap-1 text-[12.5px] sm:text-[13px] font-semibold text-accent flex-shrink-0">
                              <Check className="w-3.5 h-3.5" />
                              Current
                            </span>
                          ) : isSelected ? (
                            <span className="text-[12.5px] sm:text-[13px] font-semibold text-accent flex-shrink-0">
                              Selected
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[12.5px] sm:text-[13px] font-semibold text-accent flex-shrink-0">
                              Select
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer with live page count before applying */}
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-surface border-t border-border-ui flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 flex-shrink-0">
                <div className="text-[13px] text-ink-muted">
                  {selectedInfo ? (
                    <>
                      <span className="font-semibold text-ink">{selectedInfo.name}</span> ·{" "}
                      <span>
                        {candidatePageCount === 1
                          ? "1 page"
                          : `${candidatePageCount} pages`}
                      </span>{" "}
                      with your content
                    </>
                  ) : (
                    <>
                      Currently using{" "}
                      <span className="font-semibold text-ink">
                        {currentInfo?.name || "Professional"}
                      </span>{" "}
                      ({candidatePageCount === 1 ? "1 page" : `${candidatePageCount} pages`})
                    </>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5">
                  <Button variant="secondary" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleApply}
                    disabled={!selectedTemplate || selectedTemplate === currentTemplate}
                  >
                    Apply template
                  </Button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
