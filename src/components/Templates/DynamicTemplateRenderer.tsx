import React, { forwardRef, memo } from "react";
import { TemplateBaseProps } from "./TemplateBase";
import { TemplateBlueprint } from "../../types/template.types";
import { useCanvasEdit } from "../../contexts/CanvasEditContext";
import { InlineEditableText } from "../Preview/InlineEditableText";
import {
  WorkExperience,
  Education,
  Skill,
  Certification,
  Project,
  AdditionalInfoItem,
  ResumeSection,
} from "../../types/resume.types";

export interface DynamicTemplateRendererProps extends TemplateBaseProps {
  blueprint: TemplateBlueprint;
}

const DEFAULT_SIDEBAR_SECTIONS = ["skills", "education", "certifications", "additional-info"];

const formatDateRange = (start?: string, end?: string, current?: boolean): string => {
  const s = start?.trim() || "";
  const e = current ? "Present" : end?.trim() || "";
  if (s && e) return `${s} – ${e}`;
  return s || e;
};

const cleanUrl = (url: string): string => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/**
 * DynamicTemplateRenderer
 *
 * Schema-driven resume template engine powered by backend TemplateBlueprint JSON.
 * Supports:
 * - Single-column, two-column-left, and two-column-right layouts
 * - Configurable header styles (classic, modern-banner, minimal, split)
 * - Configurable typography, color palettes, section decorations, bullet styles, and skills display
 * - Full InlineEditableText canvas editing & exact Puppeteer PDF export parity
 */
const DynamicTemplateRendererComponent = forwardRef<HTMLDivElement, DynamicTemplateRendererProps>(
  ({ resume, layout, blueprint, className = "", printMode = false, hideHeader = false }, ref) => {
    const editCtx = useCanvasEdit();

    const enabledSections = resume.sections
      .filter((section) => section.enabled)
      .sort((a, b) => a.order - b.order);

    const primaryColor = layout.colors?.primary || blueprint.colors.primary || "#2c3e50";
    const secondaryColor = layout.colors?.secondary || blueprint.colors.secondary || "#555555";
    const textColor = layout.colors?.text || blueprint.colors.text || "#333333";
    const mutedColor = blueprint.colors.muted || secondaryColor;
    const bgColor = blueprint.colors.background || "#ffffff";
    const sidebarBg = blueprint.colors.sidebarBg || "#f8fafc";

    const fontFamily = layout.fontFamily || blueprint.typography.fontFamily || "Arial, Helvetica, sans-serif";
    const bodySize = layout.fontSize?.body || blueprint.typography.bodySize || 10;
    const nameSize = layout.fontSize?.name || blueprint.typography.nameSize || 22;
    const titleSize = layout.fontSize?.title || blueprint.typography.titleSize || 12;
    const sectionHeaderSize = layout.fontSize?.sectionHeader || blueprint.typography.sectionHeaderSize || 12;
    const lineHeight = layout.lineHeight || blueprint.typography.lineHeight || 1.35;
    const sectionSpacing = layout.sectionSpacing ?? blueprint.layout.sectionSpacing ?? 16;

    const containerStyles: React.CSSProperties = {
      fontFamily,
      fontSize: `${bodySize}pt`,
      lineHeight,
      color: textColor,
      backgroundColor: bgColor,
      width: "100%",
      maxWidth: printMode ? "none" : `${blueprint.layout.maxWidth || 816}px`,
      padding: printMode
        ? 0
        : `${layout.pageMargins.top}in ${layout.pageMargins.right}in ${layout.pageMargins.bottom}in ${layout.pageMargins.left}in`,
      boxShadow: printMode ? "none" : "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
    };

    const getSectionHeaderStyle = (): React.CSSProperties => {
      const base: React.CSSProperties = {
        fontSize: `${sectionHeaderSize}pt`,
        fontWeight: 700,
        color: primaryColor,
        textTransform:
          blueprint.sections.headerTransform === "none"
            ? "none"
            : blueprint.sections.headerTransform,
        letterSpacing: blueprint.sections.headerTransform === "uppercase" ? "0.6px" : "0.2px",
        marginBottom: "8px",
        marginTop: `${sectionSpacing}px`,
      };

      switch (blueprint.sections.headerDecoration) {
        case "border-bottom":
          return {
            ...base,
            borderBottom: `1.5px solid ${primaryColor}`,
            paddingBottom: "3px",
          };
        case "left-accent":
          return {
            ...base,
            borderLeft: `3px solid ${primaryColor}`,
            paddingLeft: "8px",
          };
        case "background-pill":
          return {
            ...base,
            backgroundColor: `${primaryColor}14`,
            padding: "4px 8px",
            borderRadius: "4px",
          };
        case "none":
        default:
          return base;
      }
    };

    const sectionHeaderStyle = getSectionHeaderStyle();

    const renderContactItems = () => {
      const info = resume.personalInfo;
      if (!info) return null;

      const items: React.ReactNode[] = [];
      const pushField = (
        key: string,
        field: keyof typeof info,
        value?: string,
        asLink?: boolean
      ) => {
        if (!value && !editCtx?.enabled) return;
        if (!value) return;
        const formatted = asLink ? cleanUrl(value) : value;
        items.push(
          <InlineEditableText
            key={key}
            as={asLink ? "a" : "span"}
            href={asLink ? (value.startsWith("http") ? value : `https://${value}`) : undefined}
            target={asLink ? "_blank" : undefined}
            rel={asLink ? "noopener noreferrer" : undefined}
            value={value}
            displayValue={formatted}
            onCommit={(val) => editCtx?.updatePersonalInfoField(field, val)}
            style={{ color: "inherit", textDecoration: "none" }}
          />
        );
      };

      pushField("email", "email", info.email);
      pushField("phone", "phone", info.phone);
      pushField("location", "location", info.location);
      pushField("linkedin", "linkedin", info.linkedin, true);
      pushField("github", "github", info.github, true);
      pushField("portfolio", "portfolio", info.portfolio, true);
      pushField("website", "website", info.website, true);

      const sepChar =
        blueprint.header.contactSeparator === "dot"
          ? "•"
          : blueprint.header.contactSeparator === "pipe"
          ? "|"
          : null;

      return (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent:
              blueprint.header.alignment === "center"
                ? "center"
                : blueprint.header.alignment === "right"
                ? "flex-end"
                : "flex-start",
            gap: sepChar ? "6px" : "12px",
            fontSize: `${Math.max(bodySize - 1, 8)}pt`,
            color:
              blueprint.header.style === "modern-banner" && blueprint.header.backgroundColor
                ? "#f8fafc"
                : secondaryColor,
          }}
        >
          {items.map((item, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && sepChar && <span style={{ opacity: 0.6 }}>{sepChar}</span>}
              {item}
            </React.Fragment>
          ))}
        </div>
      );
    };

    const renderHeader = () => {
      if (hideHeader) return null;
      const isBanner = blueprint.header.style === "modern-banner";
      const bannerBg = isBanner ? blueprint.header.backgroundColor || primaryColor : undefined;
      const isDarkBanner = Boolean(isBanner && bannerBg);

      const headerWrapperStyle: React.CSSProperties = {
        textAlign: blueprint.header.alignment,
        marginBottom: `${Math.max(sectionSpacing - 4, 8)}px`,
        padding: isBanner ? "16px 20px" : "0 0 10px 0",
        backgroundColor: bannerBg,
        color: isDarkBanner ? "#ffffff" : textColor,
        borderRadius: isBanner ? "6px" : undefined,
        borderBottom:
          !isBanner && blueprint.header.showBottomBorder
            ? `${blueprint.header.borderThickness || 2}px solid ${primaryColor}`
            : undefined,
      };

      const nameStyle: React.CSSProperties = {
        fontSize: `${nameSize}pt`,
        fontWeight: 700,
        color: isDarkBanner ? "#ffffff" : primaryColor,
        textTransform:
          blueprint.header.nameTransform === "none" ? "none" : blueprint.header.nameTransform,
        letterSpacing: blueprint.header.nameTransform === "uppercase" ? "1px" : "0px",
        lineHeight: 1.2,
        margin: "0 0 4px 0",
      };

      const titleStyle: React.CSSProperties = {
        fontSize: `${titleSize}pt`,
        color: isDarkBanner ? "#e2e8f0" : secondaryColor,
        margin: "0 0 8px 0",
        fontWeight: 500,
      };

      if (blueprint.header.style === "split") {
        return (
          <header
            style={{
              ...headerWrapperStyle,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: "12px",
              textAlign: "left",
            }}
          >
            <div>
              <InlineEditableText
                as="h1"
                value={resume.personalInfo?.fullName || ""}
                placeholder="Your Name"
                onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
                style={nameStyle}
              />
              {(resume.personalInfo?.title || editCtx?.enabled) && (
                <InlineEditableText
                  as="div"
                  value={resume.personalInfo?.title || ""}
                  placeholder="Professional Title"
                  onCommit={(val) => editCtx?.updatePersonalInfoField("title", val)}
                  style={{ ...titleStyle, marginBottom: 0 }}
                />
              )}
            </div>
            <div style={{ maxWidth: "55%" }}>{renderContactItems()}</div>
          </header>
        );
      }

      return (
        <header style={headerWrapperStyle}>
          <InlineEditableText
            as="h1"
            value={resume.personalInfo?.fullName || ""}
            placeholder="Your Name"
            onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
            style={nameStyle}
          />
          {(resume.personalInfo?.title || editCtx?.enabled) && (
            <InlineEditableText
              as="div"
              value={resume.personalInfo?.title || ""}
              placeholder="Professional Title"
              onCommit={(val) => editCtx?.updatePersonalInfoField("title", val)}
              style={titleStyle}
            />
          )}
          {renderContactItems()}
        </header>
      );
    };

    const renderBullets = (
      bullets: string[] | undefined,
      onCommitBullet: (idx: number, val: string) => void
    ) => {
      if (!bullets || bullets.length === 0) return null;
      const styleType = blueprint.sections.bulletStyle;

      return (
        <ul
          style={{
            margin: "4px 0 0 0",
            paddingLeft: styleType === "none" ? "0" : "16px",
            listStyleType:
              styleType === "disc"
                ? "disc"
                : styleType === "square"
                ? "square"
                : "none",
          }}
        >
          {bullets.map((bullet, idx) => (
            <li key={idx} style={{ marginBottom: "2px" }}>
              {styleType === "hyphen" && <span style={{ marginRight: "6px" }}>-</span>}
              <InlineEditableText
                as="span"
                value={bullet}
                onCommit={(val) => onCommitBullet(idx, val)}
              />
            </li>
          ))}
        </ul>
      );
    };

    const renderSection = (section: ResumeSection) => {
      const content = section.content as any;
      if (!content) return null;

      const headerEl = (
        <InlineEditableText
          as="h2"
          value={section.title}
          onCommit={(val) => editCtx?.updateSectionTitle(section.id, val)}
          style={sectionHeaderStyle}
        />
      );

      switch (section.type) {
        case "summary": {
          const text: string = content.summary || "";
          if (!text.trim() && !editCtx?.enabled) return null;
          return (
            <section key={section.id} data-section-id={section.id}>
              {headerEl}
              <InlineEditableText
                as="p"
                multiline
                value={text}
                placeholder="Write a brief professional summary..."
                onCommit={(val) => editCtx?.updateSummary(section.id, val)}
                style={{ margin: 0, textAlign: "left" }}
              />
            </section>
          );
        }

        case "experience": {
          const experiences: WorkExperience[] = content.experiences || [];
          if (experiences.length === 0) return null;
          return (
            <section key={section.id} data-section-id={section.id}>
              {headerEl}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {experiences.map((exp) => (
                  <div key={exp.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent:
                          blueprint.sections.dateAlignment === "right"
                            ? "space-between"
                            : "flex-start",
                        alignItems: "baseline",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      <div style={{ fontWeight: 700, color: textColor }}>
                        <InlineEditableText
                          value={exp.jobTitle || ""}
                          onCommit={(val) =>
                            editCtx?.updateExperienceField(section.id, exp.id, "jobTitle", val)
                          }
                        />
                        {exp.company && (
                          <>
                            <span style={{ fontWeight: 400, color: mutedColor }}> | </span>
                            <InlineEditableText
                              value={exp.company}
                              onCommit={(val) =>
                                editCtx?.updateExperienceField(section.id, exp.id, "company", val)
                              }
                              style={{ fontWeight: 600, color: secondaryColor }}
                            />
                          </>
                        )}
                      </div>
                      <div style={{ fontSize: `${Math.max(bodySize - 1, 8)}pt`, color: mutedColor }}>
                        {formatDateRange(exp.startDate, exp.endDate, exp.current)}
                        {exp.location ? ` • ${exp.location}` : ""}
                      </div>
                    </div>
                    {exp.description && (
                      <InlineEditableText
                        as="p"
                        multiline
                        value={exp.description}
                        onCommit={(val) =>
                          editCtx?.updateExperienceField(section.id, exp.id, "description", val)
                        }
                        style={{ margin: "3px 0 0 0" }}
                      />
                    )}
                    {renderBullets(exp.achievements, (idx, val) =>
                      editCtx?.updateExperienceBullet(section.id, exp.id, idx, val)
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        }

        case "projects": {
          const projects: Project[] = content.projects || [];
          if (projects.length === 0) return null;
          return (
            <section key={section.id} data-section-id={section.id}>
              {headerEl}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {projects.map((proj) => (
                  <div key={proj.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>
                        <InlineEditableText
                          value={proj.name || ""}
                          onCommit={(val) =>
                            editCtx?.updateProjectField(section.id, proj.id, "name", val)
                          }
                        />
                        {proj.techStack && proj.techStack.length > 0 && (
                          <span style={{ fontWeight: 400, color: mutedColor, marginLeft: "6px" }}>
                            ({proj.techStack.join(", ")})
                          </span>
                        )}
                      </div>
                      {(proj.startDate || proj.endDate) && (
                        <div style={{ fontSize: `${Math.max(bodySize - 1, 8)}pt`, color: mutedColor }}>
                          {formatDateRange(proj.startDate, proj.endDate)}
                        </div>
                      )}
                    </div>
                    {proj.description && (
                      <InlineEditableText
                        as="p"
                        multiline
                        value={proj.description}
                        onCommit={(val) =>
                          editCtx?.updateProjectField(section.id, proj.id, "description", val)
                        }
                        style={{ margin: "3px 0 0 0" }}
                      />
                    )}
                    {renderBullets(proj.achievements, (idx, val) =>
                      editCtx?.updateProjectBullet(section.id, proj.id, idx, val)
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        }

        case "education": {
          const education: Education[] = content.education || [];
          if (education.length === 0) return null;
          return (
            <section key={section.id} data-section-id={section.id}>
              {headerEl}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {education.map((edu) => (
                  <div key={edu.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        flexWrap: "wrap",
                        gap: "6px",
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>
                        <InlineEditableText
                          value={edu.degree || ""}
                          onCommit={(val) =>
                            editCtx?.updateEducationField(section.id, edu.id, "degree", val)
                          }
                        />
                      </div>
                      <div style={{ fontSize: `${Math.max(bodySize - 1, 8)}pt`, color: mutedColor }}>
                        {formatDateRange(edu.startDate, edu.endDate)}
                      </div>
                    </div>
                    <div style={{ color: secondaryColor }}>
                      <InlineEditableText
                        value={edu.institution || ""}
                        onCommit={(val) =>
                          editCtx?.updateEducationField(section.id, edu.id, "institution", val)
                        }
                      />
                      {edu.location ? ` — ${edu.location}` : ""}
                      {edu.gpa ? ` • GPA: ${edu.gpa}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        case "skills": {
          const skills: Skill[] = content.skills || [];
          if (skills.length === 0) return null;
          const display = blueprint.sections.skillsDisplay;

          if (display === "pills") {
            return (
              <section key={section.id} data-section-id={section.id}>
                {headerEl}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {skills.map((skill) => (
                    <span
                      key={skill.id}
                      style={{
                        backgroundColor: `${primaryColor}14`,
                        color: primaryColor,
                        padding: "2px 8px",
                        borderRadius: "4px",
                        fontSize: `${Math.max(bodySize - 1, 8)}pt`,
                        fontWeight: 500,
                      }}
                    >
                      {skill.name}
                    </span>
                  ))}
                </div>
              </section>
            );
          }

          if (display === "inline") {
            return (
              <section key={section.id} data-section-id={section.id}>
                {headerEl}
                <div>{skills.map((s) => s.name).join(", ")}</div>
              </section>
            );
          }

          // Group by category for "categorized" or "grid"
          const grouped = skills.reduce<Record<string, string[]>>((acc, s) => {
            const cat = s.category?.trim() || "General";
            if (!acc[cat]) acc[cat] = [];
            acc[cat].push(s.name);
            return acc;
          }, {});

          return (
            <section key={section.id} data-section-id={section.id}>
              {headerEl}
              <div
                style={{
                  display: display === "grid" ? "grid" : "flex",
                  gridTemplateColumns: display === "grid" ? "repeat(2, minmax(0, 1fr))" : undefined,
                  flexDirection: display === "grid" ? undefined : "column",
                  gap: "4px 16px",
                }}
              >
                {Object.entries(grouped).map(([category, names]) => (
                  <div key={category}>
                    <strong style={{ color: textColor }}>{category}:</strong>{" "}
                    <span>{names.join(", ")}</span>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        case "certifications": {
          const certifications: Certification[] = content.certifications || [];
          if (certifications.length === 0) return null;
          return (
            <section key={section.id} data-section-id={section.id}>
              {headerEl}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {certifications.map((cert) => (
                  <div
                    key={cert.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      flexWrap: "wrap",
                      gap: "6px",
                    }}
                  >
                    <div>
                      <InlineEditableText
                        value={cert.name || ""}
                        onCommit={(val) =>
                          editCtx?.updateCertificationField(section.id, cert.id, "name", val)
                        }
                        style={{ fontWeight: 600 }}
                      />
                      {cert.issuer ? ` — ${cert.issuer}` : ""}
                      {cert.credentialId ? ` (ID: ${cert.credentialId})` : ""}
                    </div>
                    {cert.issueDate && (
                      <span style={{ fontSize: `${Math.max(bodySize - 1, 8)}pt`, color: mutedColor }}>
                        {cert.issueDate}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        }

        case "additional-info": {
          const items: AdditionalInfoItem[] = content.additionalInfo || [];
          if (items.length === 0) return null;
          return (
            <section key={section.id} data-section-id={section.id}>
              {headerEl}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {items.map((item) => (
                  <div key={item.id}>
                    {item.title && (
                      <InlineEditableText
                        value={item.title}
                        onCommit={(val) =>
                          editCtx?.updateAdditionalInfoField(section.id, item.id, "title", val)
                        }
                        style={{ fontWeight: 600 }}
                      />
                    )}
                    {item.title && item.content?.length ? ": " : ""}
                    {item.content?.join(", ")}
                  </div>
                ))}
              </div>
            </section>
          );
        }

        case "custom": {
          const custom = content.custom;
          if (!custom?.content?.trim()) return null;
          const lines = custom.content.split("\n").filter((l: string) => l.trim().length > 0);
          return (
            <section key={section.id} data-section-id={section.id}>
              {headerEl}
              {renderBullets(lines, (idx, val) =>
                editCtx?.updateCustomSectionItem(section.id, idx, val)
              )}
            </section>
          );
        }

        default:
          return null;
      }
    };

    const isTwoColumn =
      blueprint.layout.type === "two-column-left" ||
      blueprint.layout.type === "two-column-right";

    const sidebarSet = new Set(blueprint.layout.sidebarSections || DEFAULT_SIDEBAR_SECTIONS);
    const sidebarSections = enabledSections.filter((s) => sidebarSet.has(s.type));
    const mainSections = enabledSections.filter((s) => !sidebarSet.has(s.type));
    const sidebarWidth = blueprint.layout.sidebarWidth || "32%";

    return (
      <div
        ref={ref}
        className={`dynamic-template resume-preview ${className}`.trim()}
        style={containerStyles}
      >
        {renderHeader()}

        {isTwoColumn ? (
          <div
            style={{
              display: "flex",
              flexDirection: blueprint.layout.type === "two-column-left" ? "row" : "row-reverse",
              gap: "20px",
              alignItems: "flex-start",
            }}
          >
            <aside
              style={{
                width: sidebarWidth,
                flexShrink: 0,
                backgroundColor: sidebarBg,
                padding: "12px",
                borderRadius: "4px",
              }}
            >
              {sidebarSections.map(renderSection)}
            </aside>
            <main style={{ flex: 1, minWidth: 0 }}>{mainSections.map(renderSection)}</main>
          </div>
        ) : (
          <div>{enabledSections.map(renderSection)}</div>
        )}
      </div>
    );
  }
);

DynamicTemplateRendererComponent.displayName = "DynamicTemplateRenderer";

export const DynamicTemplateRenderer = memo(DynamicTemplateRendererComponent);
export default DynamicTemplateRenderer;
