import React, { forwardRef, memo } from "react";
import { TemplateBaseProps } from "./TemplateBase";
import { TemplateBlueprint } from "../../types/template.types";
import { useCanvasEdit } from "../../contexts/CanvasEditContext";
import { InlineEditableText } from "../Preview/InlineEditableText";
import {
  CanvasHeaderWrapper,
  CanvasSectionWrapper,
  CanvasItemWrapper,
  CanvasRemovableBlock,
  CanvasBulletItem,
  InlineEditableDateRange,
  InlineEditableSkills,
  InlineEditableTagList,
  CanvasEmptySectionPlaceholder,
  CanvasEmptyResumeCTA,
  getSectionVisibleItemIds,
  buildExperienceOptionalFields,
  buildEducationOptionalFields,
  buildProjectOptionalFields,
  buildCertificationOptionalFields,
  buildAdditionalInfoOptionalFields,
} from "../Preview/canvas";
import {
  WorkExperience,
  Education,
  Skill,
  Certification,
  Project,
  AdditionalInfoItem,
  ResumeSection,
} from "../../types/resume.types";

import { templateHelpers } from "../../utils/templateHelpers";

export interface DynamicTemplateRendererProps extends TemplateBaseProps {
  blueprint: TemplateBlueprint;
}

const DEFAULT_SIDEBAR_SECTIONS = ["skills", "education", "certifications", "additional-info"];

const formatDateRange = (start?: string, end?: string, current?: boolean): string => {
  return templateHelpers.date.formatDateRange(start || "", end || "", Boolean(current), "month-year");
};

const cleanUrl = (url: string): string => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/**
 * DynamicTemplateRenderer
 *
 * Schema-driven resume template engine powered by backend TemplateBlueprint JSON.
 * Supports full Canva-grade always-editable canvas controls & exact Puppeteer PDF export parity.
 */
const DynamicTemplateRendererComponent = forwardRef<HTMLDivElement, DynamicTemplateRendererProps>(
  ({ resume, layout, blueprint, className = "", printMode = false, hideHeader = false }, ref) => {
    const editCtx = useCanvasEdit();
    const isEditable = Boolean(editCtx?.enabled);

    const enabledSections = resume.sections
      .filter((section) => section.enabled)
      .sort((a, b) => a.order - b.order);

    const primaryColor = layout.colors?.primary || blueprint.colors.primary || "#2c3e50";
    const secondaryColor = layout.colors?.secondary || blueprint.colors.secondary || "#555555";
    const textColor = layout.colors?.text || blueprint.colors.text || "#333333";
    const mutedColor = blueprint.colors.muted || secondaryColor;
    const bgColor = blueprint.colors.background || "#ffffff";
    const sidebarBg = blueprint.colors.sidebarBg || "#f8fafc";

    const fontFamily =
      layout.fontFamily || blueprint.typography.fontFamily || "Arial, Helvetica, sans-serif";
    const bodySize = layout.fontSize?.body || blueprint.typography.bodySize || 10;
    const nameSize = layout.fontSize?.name || blueprint.typography.nameSize || 22;
    const titleSize = layout.fontSize?.title || blueprint.typography.titleSize || 12;
    const sectionHeaderSize =
      layout.fontSize?.sectionHeader || blueprint.typography.sectionHeaderSize || 12;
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
        key: keyof typeof info,
        label: string,
        placeholder: string,
        asLink?: boolean
      ) => {
        const value = info[key];
        if (!value && !editCtx?.isFieldRevealed(`header:${key}`)) return;
        const formatted = asLink && value ? cleanUrl(value) : value || "";
        items.push(
          <CanvasRemovableBlock
            key={key}
            inline
            removeLabel={`Remove ${label}`}
            onRemove={() => editCtx?.removePersonalInfoField(key, label)}
          >
            <InlineEditableText
              as={asLink ? "a" : "span"}
              href={
                asLink && value
                  ? value.startsWith("http")
                    ? value
                    : `https://${value}`
                  : undefined
              }
              target={asLink ? "_blank" : undefined}
              rel={asLink ? "noopener noreferrer" : undefined}
              value={value || ""}
              displayValue={formatted}
              placeholder={placeholder}
              focusKey={`header:${key}`}
              fieldLabel={label}
              onCommit={(val) => editCtx?.updatePersonalInfoField(key, val)}
              onBlurEmpty={() => editCtx?.hideRevealedField(`header:${key}`)}
              style={{ color: "inherit", textDecoration: "none" }}
            />
          </CanvasRemovableBlock>
        );
      };

      pushField("email", "email", "email@example.com");
      pushField("phone", "phone", "Phone");
      pushField("location", "location", "Location");
      pushField("linkedin", "LinkedIn", "linkedin.com/in/...", true);
      pushField("github", "GitHub", "github.com/...", true);
      pushField("portfolio", "Portfolio", "portfolio.com", true);
      pushField("website", "Website", "website.com", true);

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

      const showTitle = Boolean(
        resume.personalInfo?.title || editCtx?.isFieldRevealed("header:title")
      );

      if (blueprint.header.style === "split") {
        return (
          <CanvasHeaderWrapper
            personalInfo={resume.personalInfo}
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
                fieldLabel="Full name"
                onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
                style={nameStyle}
              />
              {showTitle && (
                <CanvasRemovableBlock
                  removeLabel="Remove professional title"
                  onRemove={() =>
                    editCtx?.removePersonalInfoField("title", "professional title")
                  }
                >
                  <InlineEditableText
                    as="div"
                    value={resume.personalInfo?.title || ""}
                    placeholder="Professional Title"
                    focusKey="header:title"
                    fieldLabel="Professional title"
                    onCommit={(val) => editCtx?.updatePersonalInfoField("title", val)}
                    onBlurEmpty={() => editCtx?.hideRevealedField("header:title")}
                    style={{ ...titleStyle, marginBottom: 0 }}
                  />
                </CanvasRemovableBlock>
              )}
            </div>
            <div style={{ maxWidth: "55%" }}>{renderContactItems()}</div>
          </CanvasHeaderWrapper>
        );
      }

      return (
        <CanvasHeaderWrapper personalInfo={resume.personalInfo} style={headerWrapperStyle}>
          <InlineEditableText
            as="h1"
            value={resume.personalInfo?.fullName || ""}
            placeholder="Your Name"
            fieldLabel="Full name"
            onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
            style={nameStyle}
          />
          {showTitle && (
            <CanvasRemovableBlock
              removeLabel="Remove professional title"
              onRemove={() =>
                editCtx?.removePersonalInfoField("title", "professional title")
              }
            >
              <InlineEditableText
                as="div"
                value={resume.personalInfo?.title || ""}
                placeholder="Professional Title"
                focusKey="header:title"
                fieldLabel="Professional title"
                onCommit={(val) => editCtx?.updatePersonalInfoField("title", val)}
                onBlurEmpty={() => editCtx?.hideRevealedField("header:title")}
                style={titleStyle}
              />
            </CanvasRemovableBlock>
          )}
          {renderContactItems()}
        </CanvasHeaderWrapper>
      );
    };

    const renderBullets = (
      bullets: string[] | undefined,
      focusPrefix: string,
      onCommitBullet: (idx: number, val: string) => void,
      onAddBelow: (idx: number) => void,
      onDelete: (idx: number) => void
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
            <CanvasBulletItem
              key={idx}
              value={bullet}
              focusKey={`${focusPrefix}:${idx}`}
              style={{ marginBottom: "2px" }}
              marker={
                styleType === "hyphen" ? <span style={{ marginRight: "6px" }}>-</span> : undefined
              }
              onCommit={(val) => onCommitBullet(idx, val)}
              onAddBelow={() => onAddBelow(idx)}
              onDelete={() => onDelete(idx)}
            />
          ))}
        </ul>
      );
    };

    const renderSection = (section: ResumeSection) => {
      const content = section.content as any;
      if (!content) return null;

      const headerEl = !section.hideTitle ? (
        <InlineEditableText
          as="h2"
          value={section.title}
          fieldLabel="Section title"
          onCommit={(val) => editCtx?.updateSectionTitle(section.id, val)}
          style={sectionHeaderStyle}
        />
      ) : null;

      switch (section.type) {
        case "summary": {
          const text: string = content.summary || "";
          if (!text.trim() && !isEditable) return null;
          return (
            <CanvasSectionWrapper key={section.id} section={section}>
              {headerEl}
              <InlineEditableText
                as="p"
                multiline
                value={text}
                placeholder="Write a brief professional summary..."
                focusKey={`summary:${section.id}`}
                fieldLabel="Summary"
                onCommit={(val) => editCtx?.updateSummary(section.id, val)}
                style={{ margin: 0, textAlign: "left" }}
              />
            </CanvasSectionWrapper>
          );
        }

        case "experience": {
          const experiences: WorkExperience[] = content.experiences || [];
          if (experiences.length === 0 && !isEditable) return null;
          return (
            <CanvasSectionWrapper
              key={section.id}
              section={section}
              visibleItemIds={getSectionVisibleItemIds(section)}
            >
              {headerEl}
              {experiences.length === 0 ? (
                <CanvasEmptySectionPlaceholder
                  label="Add work experience"
                  onAdd={() => editCtx?.addSectionItem(section.id)}
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {experiences.map((exp) => {
                    const showDesc = Boolean(
                      exp.description || editCtx?.isFieldRevealed(`exp:${exp.id}:description`)
                    );
                    const showLoc = Boolean(
                      exp.location || editCtx?.isFieldRevealed(`exp:${exp.id}:location`)
                    );
                    return (
                      <CanvasItemWrapper
                        key={exp.id}
                        sectionId={section.id}
                        itemId={exp.id}
                        itemLabel={exp.jobTitle || "work experience"}
                        addNextLabel="Add work experience"
                        optionalFields={buildExperienceOptionalFields(editCtx, section.id, exp)}
                      >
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
                              placeholder="Job Title"
                              focusKey={`exp:${exp.id}:jobTitle`}
                              fieldLabel="Job title"
                              onCommit={(val) =>
                                editCtx?.updateExperienceField(section.id, exp.id, "jobTitle", val)
                              }
                            />
                            {(exp.company || isEditable) && (
                              <>
                                <span style={{ fontWeight: 400, color: mutedColor }}> | </span>
                                <InlineEditableText
                                  value={exp.company || ""}
                                  placeholder="Company"
                                  fieldLabel="Company"
                                  onCommit={(val) =>
                                    editCtx?.updateExperienceField(section.id, exp.id, "company", val)
                                  }
                                  style={{ fontWeight: 600, color: secondaryColor }}
                                />
                              </>
                            )}
                          </div>
                          <div
                            style={{
                              fontSize: `${Math.max(bodySize - 1, 8)}pt`,
                              color: mutedColor,
                              display: "inline-flex",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "4px",
                            }}
                          >
                            <InlineEditableDateRange
                              as="span"
                              startDate={exp.startDate}
                              endDate={exp.endDate}
                              current={exp.current}
                              showCurrentToggle
                              currentLabel="Currently work here (Present)"
                              displayText={formatDateRange(exp.startDate, exp.endDate, exp.current)}
                              onCommit={(dates) =>
                                editCtx?.updateExperienceDates(section.id, exp.id, dates)
                              }
                            />
                            {showLoc && (
                              <>
                                <span>•</span>
                                <CanvasRemovableBlock
                                  inline
                                  removeLabel="Remove location"
                                  onRemove={() =>
                                    editCtx?.updateExperienceField(
                                      section.id,
                                      exp.id,
                                      "location",
                                      "",
                                      "Removed location"
                                    )
                                  }
                                >
                                  <InlineEditableText
                                    as="span"
                                    value={exp.location || ""}
                                    placeholder="Location"
                                    focusKey={`exp:${exp.id}:location`}
                                    fieldLabel="Location"
                                    onCommit={(val) =>
                                      editCtx?.updateExperienceField(
                                        section.id,
                                        exp.id,
                                        "location",
                                        val
                                      )
                                    }
                                    onBlurEmpty={() =>
                                      editCtx?.hideRevealedField(`exp:${exp.id}:location`)
                                    }
                                  />
                                </CanvasRemovableBlock>
                              </>
                            )}
                          </div>
                        </div>

                        {showDesc && (
                          <CanvasRemovableBlock
                            removeLabel="Remove role summary"
                            onRemove={() =>
                              editCtx?.updateExperienceField(
                                section.id,
                                exp.id,
                                "description",
                                "",
                                "Removed role summary"
                              )
                            }
                          >
                            <InlineEditableText
                              as="p"
                              multiline
                              value={exp.description || ""}
                              placeholder="Brief role summary..."
                              focusKey={`exp:${exp.id}:description`}
                              fieldLabel="Role summary"
                              onCommit={(val) =>
                                editCtx?.updateExperienceField(section.id, exp.id, "description", val)
                              }
                              onBlurEmpty={() =>
                                editCtx?.hideRevealedField(`exp:${exp.id}:description`)
                              }
                              style={{ margin: "3px 0 0 0" }}
                            />
                          </CanvasRemovableBlock>
                        )}

                        {renderBullets(
                          exp.achievements,
                          `exp-bullet:${exp.id}`,
                          (idx, val) => editCtx?.updateExperienceBullet(section.id, exp.id, idx, val),
                          (idx) => editCtx?.insertExperienceBullet(section.id, exp.id, idx),
                          (idx) => editCtx?.deleteExperienceBullet(section.id, exp.id, idx)
                        )}
                      </CanvasItemWrapper>
                    );
                  })}
                </div>
              )}
            </CanvasSectionWrapper>
          );
        }

        case "projects": {
          const projects: Project[] = content.projects || [];
          if (projects.length === 0 && !isEditable) return null;
          return (
            <CanvasSectionWrapper
              key={section.id}
              section={section}
              visibleItemIds={getSectionVisibleItemIds(section)}
            >
              {headerEl}
              {projects.length === 0 ? (
                <CanvasEmptySectionPlaceholder
                  label="Add project"
                  onAdd={() => editCtx?.addSectionItem(section.id)}
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {projects.map((proj) => {
                    const showDesc = Boolean(
                      proj.description || editCtx?.isFieldRevealed(`proj:${proj.id}:description`)
                    );
                    const showTech = Boolean(
                      (proj.techStack && proj.techStack.length > 0) ||
                        editCtx?.isFieldRevealed(`proj:${proj.id}:techStack`)
                    );
                    const showUrl = Boolean(
                      proj.url || editCtx?.isFieldRevealed(`proj:${proj.id}:url`)
                    );
                    return (
                      <CanvasItemWrapper
                        key={proj.id}
                        sectionId={section.id}
                        itemId={proj.id}
                        itemLabel={proj.name || "project"}
                        addNextLabel="Add project"
                        optionalFields={buildProjectOptionalFields(editCtx, section.id, proj)}
                      >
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
                              placeholder="Project Name"
                              focusKey={`proj:${proj.id}:name`}
                              fieldLabel="Project name"
                              onCommit={(val) =>
                                editCtx?.updateProjectField(section.id, proj.id, "name", val)
                              }
                            />
                            {showTech && (
                              <InlineEditableTagList
                                as="span"
                                tags={proj.techStack || []}
                                wrapStart="("
                                wrapEnd=")"
                                addLabel="Tech"
                                style={{ fontWeight: 400, color: mutedColor, marginLeft: "6px" }}
                                onCommit={(next) =>
                                  editCtx?.updateProjectField(section.id, proj.id, "techStack", next)
                                }
                              />
                            )}
                          </div>
                          <InlineEditableDateRange
                            startDate={proj.startDate}
                            endDate={proj.endDate}
                            current={proj.current}
                            showCurrentToggle
                            currentLabel="Ongoing (Present)"
                            displayText={formatDateRange(proj.startDate, proj.endDate, proj.current)}
                            style={{ fontSize: `${Math.max(bodySize - 1, 8)}pt`, color: mutedColor }}
                            onCommit={(dates) =>
                              editCtx?.updateProjectDates(section.id, proj.id, dates)
                            }
                          />
                        </div>
                        {showDesc && (
                          <CanvasRemovableBlock
                            removeLabel="Remove project description"
                            onRemove={() =>
                              editCtx?.updateProjectField(
                                section.id,
                                proj.id,
                                "description",
                                "",
                                "Removed project description"
                              )
                            }
                          >
                            <InlineEditableText
                              as="p"
                              multiline
                              value={proj.description || ""}
                              placeholder="Project description..."
                              focusKey={`proj:${proj.id}:description`}
                              fieldLabel="Project description"
                              onCommit={(val) =>
                                editCtx?.updateProjectField(section.id, proj.id, "description", val)
                              }
                              onBlurEmpty={() =>
                                editCtx?.hideRevealedField(`proj:${proj.id}:description`)
                              }
                              style={{ margin: "3px 0 0 0" }}
                            />
                          </CanvasRemovableBlock>
                        )}
                        {renderBullets(
                          proj.achievements,
                          `proj-bullet:${proj.id}`,
                          (idx, val) => editCtx?.updateProjectBullet(section.id, proj.id, idx, val),
                          (idx) => editCtx?.insertProjectBullet(section.id, proj.id, idx),
                          (idx) => editCtx?.deleteProjectBullet(section.id, proj.id, idx)
                        )}
                        {showUrl && (
                          <CanvasRemovableBlock
                            removeLabel="Remove project URL"
                            onRemove={() =>
                              editCtx?.updateProjectField(
                                section.id,
                                proj.id,
                                "url",
                                "",
                                "Removed project URL"
                              )
                            }
                          >
                            <div
                              style={{
                                marginTop: "3px",
                                fontSize: `${Math.max(bodySize - 1, 8)}pt`,
                                color: secondaryColor,
                              }}
                            >
                              <InlineEditableText
                                as="a"
                                href={proj.url || ""}
                                value={proj.url || ""}
                                displayValue={proj.url ? cleanUrl(proj.url) : ""}
                                placeholder="https://project-url.com"
                                focusKey={`proj:${proj.id}:url`}
                                fieldLabel="Project URL"
                                onCommit={(val) =>
                                  editCtx?.updateProjectField(section.id, proj.id, "url", val)
                                }
                                onBlurEmpty={() => editCtx?.hideRevealedField(`proj:${proj.id}:url`)}
                              />
                            </div>
                          </CanvasRemovableBlock>
                        )}
                      </CanvasItemWrapper>
                    );
                  })}
                </div>
              )}
            </CanvasSectionWrapper>
          );
        }

        case "education": {
          const education: Education[] = content.education || [];
          if (education.length === 0 && !isEditable) return null;
          return (
            <CanvasSectionWrapper
              key={section.id}
              section={section}
              visibleItemIds={getSectionVisibleItemIds(section)}
            >
              {headerEl}
              {education.length === 0 ? (
                <CanvasEmptySectionPlaceholder
                  label="Add education"
                  onAdd={() => editCtx?.addSectionItem(section.id)}
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {education.map((edu) => {
                    const showLoc = Boolean(
                      edu.location || editCtx?.isFieldRevealed(`edu:${edu.id}:location`)
                    );
                    const showGpa = Boolean(
                      edu.gpa || editCtx?.isFieldRevealed(`edu:${edu.id}:gpa`)
                    );
                    return (
                      <CanvasItemWrapper
                        key={edu.id}
                        sectionId={section.id}
                        itemId={edu.id}
                        itemLabel={edu.degree || "education"}
                        addNextLabel="Add education"
                        optionalFields={buildEducationOptionalFields(editCtx, section.id, edu)}
                      >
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
                              placeholder="Degree"
                              focusKey={`edu:${edu.id}:degree`}
                              fieldLabel="Degree"
                              onCommit={(val) =>
                                editCtx?.updateEducationField(section.id, edu.id, "degree", val)
                              }
                            />
                          </div>
                          <InlineEditableDateRange
                            startDate={edu.startDate}
                            endDate={edu.endDate}
                            displayText={formatDateRange(edu.startDate, edu.endDate)}
                            style={{ fontSize: `${Math.max(bodySize - 1, 8)}pt`, color: mutedColor }}
                            onCommit={(dates) =>
                              editCtx?.updateEducationDates(section.id, edu.id, {
                                startDate: dates.startDate,
                                endDate: dates.endDate,
                              })
                            }
                          />
                        </div>
                        <div style={{ color: secondaryColor }}>
                          <InlineEditableText
                            value={edu.institution || ""}
                            placeholder="Institution"
                            fieldLabel="Institution"
                            onCommit={(val) =>
                              editCtx?.updateEducationField(section.id, edu.id, "institution", val)
                            }
                          />
                          {showLoc && (
                            <>
                              {" — "}
                              <CanvasRemovableBlock
                                inline
                                removeLabel="Remove location"
                                onRemove={() =>
                                  editCtx?.updateEducationField(
                                    section.id,
                                    edu.id,
                                    "location",
                                    "",
                                    "Removed location"
                                  )
                                }
                              >
                                <InlineEditableText
                                  value={edu.location || ""}
                                  placeholder="Location"
                                  focusKey={`edu:${edu.id}:location`}
                                  fieldLabel="Location"
                                  onCommit={(val) =>
                                    editCtx?.updateEducationField(
                                      section.id,
                                      edu.id,
                                      "location",
                                      val
                                    )
                                  }
                                  onBlurEmpty={() =>
                                    editCtx?.hideRevealedField(`edu:${edu.id}:location`)
                                  }
                                />
                              </CanvasRemovableBlock>
                            </>
                          )}
                          {showGpa && (
                            <>
                              {" • GPA: "}
                              <CanvasRemovableBlock
                                inline
                                removeLabel="Remove GPA"
                                onRemove={() =>
                                  editCtx?.updateEducationField(
                                    section.id,
                                    edu.id,
                                    "gpa",
                                    "",
                                    "Removed GPA"
                                  )
                                }
                              >
                                <InlineEditableText
                                  value={edu.gpa || ""}
                                  placeholder="3.8/4.0"
                                  focusKey={`edu:${edu.id}:gpa`}
                                  fieldLabel="GPA"
                                  onCommit={(val) =>
                                    editCtx?.updateEducationField(section.id, edu.id, "gpa", val)
                                  }
                                  onBlurEmpty={() =>
                                    editCtx?.hideRevealedField(`edu:${edu.id}:gpa`)
                                  }
                                />
                              </CanvasRemovableBlock>
                            </>
                          )}
                        </div>
                      </CanvasItemWrapper>
                    );
                  })}
                </div>
              )}
            </CanvasSectionWrapper>
          );
        }

        case "skills": {
          const skills: Skill[] = content.skills || [];
          if (skills.length === 0 && !isEditable) return null;
          const display = blueprint.sections.skillsDisplay;
          return (
            <CanvasSectionWrapper key={section.id} section={section}>
              {headerEl}
              <InlineEditableSkills
                sectionId={section.id}
                skills={skills}
                skillCategories={content.skillCategories}
                displayMode={display}
                primaryColor={primaryColor}
                textColor={textColor}
                bodySize={bodySize}
                lineHeight={lineHeight}
                categoryLabelStyle={{ color: textColor }}
              />
            </CanvasSectionWrapper>
          );
        }

        case "certifications": {
          const certifications: Certification[] = content.certifications || [];
          if (certifications.length === 0 && !isEditable) return null;
          return (
            <CanvasSectionWrapper
              key={section.id}
              section={section}
              visibleItemIds={getSectionVisibleItemIds(section)}
            >
              {headerEl}
              {certifications.length === 0 ? (
                <CanvasEmptySectionPlaceholder
                  label="Add certification"
                  onAdd={() => editCtx?.addSectionItem(section.id)}
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {certifications.map((cert) => {
                    const showCredId = Boolean(
                      cert.credentialId || editCtx?.isFieldRevealed(`cert:${cert.id}:credentialId`)
                    );
                    return (
                      <CanvasItemWrapper
                        key={cert.id}
                        sectionId={section.id}
                        itemId={cert.id}
                        itemLabel={cert.name || "certification"}
                        addNextLabel="Add certification"
                        optionalFields={buildCertificationOptionalFields(editCtx, section.id, cert)}
                      >
                        <div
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
                              placeholder="Certification Name"
                              focusKey={`cert:${cert.id}:name`}
                              fieldLabel="Certification"
                              onCommit={(val) =>
                                editCtx?.updateCertificationField(section.id, cert.id, "name", val)
                              }
                              style={{ fontWeight: 600 }}
                            />
                            {(cert.issuer || isEditable) && (
                              <>
                                {" — "}
                                <InlineEditableText
                                  value={cert.issuer || ""}
                                  placeholder="Issuer"
                                  fieldLabel="Issuer"
                                  onCommit={(val) =>
                                    editCtx?.updateCertificationField(
                                      section.id,
                                      cert.id,
                                      "issuer",
                                      val
                                    )
                                  }
                                />
                              </>
                            )}
                            {showCredId && (
                              <CanvasRemovableBlock
                                inline
                                removeLabel="Remove credential ID"
                                onRemove={() =>
                                  editCtx?.updateCertificationField(
                                    section.id,
                                    cert.id,
                                    "credentialId",
                                    "",
                                    "Removed credential ID"
                                  )
                                }
                              >
                                {" (ID: "}
                                <InlineEditableText
                                  value={cert.credentialId || ""}
                                  placeholder="ID"
                                  focusKey={`cert:${cert.id}:credentialId`}
                                  fieldLabel="Credential ID"
                                  onCommit={(val) =>
                                    editCtx?.updateCertificationField(
                                      section.id,
                                      cert.id,
                                      "credentialId",
                                      val
                                    )
                                  }
                                  onBlurEmpty={() =>
                                    editCtx?.hideRevealedField(`cert:${cert.id}:credentialId`)
                                  }
                                />
                                {")"}
                              </CanvasRemovableBlock>
                            )}
                          </div>
                          <InlineEditableDateRange
                            as="span"
                            startDate={cert.issueDate}
                            endDate={cert.expiryDate}
                            startLabel="Issue date"
                            endLabel="Expiry date (optional)"
                            displayText={formatDateRange(cert.issueDate, cert.expiryDate)}
                            placeholder="Add date"
                            style={{ fontSize: `${Math.max(bodySize - 1, 8)}pt`, color: mutedColor }}
                            onCommit={(dates) =>
                              editCtx?.updateCertificationDates(section.id, cert.id, {
                                issueDate: dates.startDate,
                                expiryDate: dates.endDate,
                              })
                            }
                          />
                        </div>
                      </CanvasItemWrapper>
                    );
                  })}
                </div>
              )}
            </CanvasSectionWrapper>
          );
        }

        case "additional-info": {
          const items: AdditionalInfoItem[] = content.additionalInfo || [];
          if (items.length === 0 && !isEditable) return null;
          return (
            <CanvasSectionWrapper
              key={section.id}
              section={section}
              visibleItemIds={getSectionVisibleItemIds(section)}
            >
              {headerEl}
              {items.length === 0 ? (
                <CanvasEmptySectionPlaceholder
                  label="Add item"
                  onAdd={() => editCtx?.addSectionItem(section.id)}
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  {items.map((item) => (
                    <CanvasItemWrapper
                      key={item.id}
                      sectionId={section.id}
                      itemId={item.id}
                      itemLabel={item.title || "item"}
                      addNextLabel="Add item"
                      optionalFields={buildAdditionalInfoOptionalFields(editCtx, section.id, item)}
                    >
                      <div>
                        <InlineEditableText
                          value={item.title}
                          placeholder="Category"
                          focusKey={`addinfo:${item.id}:title`}
                          fieldLabel="Category"
                          onCommit={(val) =>
                            editCtx?.updateAdditionalInfoField(section.id, item.id, "title", val)
                          }
                          style={{ fontWeight: 600 }}
                        />
                        {item.title && item.content?.length ? ": " : ""}
                        <InlineEditableTagList
                          as="span"
                          tags={item.content || []}
                          addLabel="Detail"
                          onCommit={(next) =>
                            editCtx?.updateAdditionalInfoField(section.id, item.id, "content", next)
                          }
                        />
                      </div>
                    </CanvasItemWrapper>
                  ))}
                </div>
              )}
            </CanvasSectionWrapper>
          );
        }

        case "custom": {
          const custom = content.custom;
          if (!custom?.content?.trim() && !isEditable) return null;
          const lines = isEditable
            ? (custom?.content ?? "").split("\n")
            : (custom?.content || "").split("\n").filter((l: string) => l.trim().length > 0);
          return (
            <CanvasSectionWrapper key={section.id} section={section}>
              {headerEl}
              {renderBullets(
                lines,
                `custom:${section.id}`,
                (idx, val) => editCtx?.updateCustomSectionItem(section.id, idx, val),
                (idx) => editCtx?.insertCustomSectionLine(section.id, idx),
                (idx) => editCtx?.deleteCustomSectionLine(section.id, idx)
              )}
            </CanvasSectionWrapper>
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

        {enabledSections.length === 0 ? (
          <CanvasEmptyResumeCTA fallbackColor={secondaryColor} />
        ) : isTwoColumn ? (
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
