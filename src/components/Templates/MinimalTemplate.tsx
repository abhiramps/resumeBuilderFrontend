import React, { forwardRef } from "react";
import { TemplateBaseProps } from "./TemplateBase";
import { templateHelpers } from "../../utils/templateHelpers";
import { useCanvasEdit } from "../../contexts/CanvasEditContext";
import { InlineEditableText } from "../Preview/InlineEditableText";
import {
  WorkExperience,
  Education,
  Skill,
  Certification,
  Project,
  AdditionalInfoItem,
} from "../../types/resume.types";

/**
 * Minimal Template Component
 *
 * Ultra-clean, space-efficient resume template.
 * Features:
 * - Maximum content density
 * - Minimal spacing and decorations
 * - Black and white only
 * - No borders or graphics
 * - Compact single-line header
 * - Dense information layout
 *
 * ATS Compliance: 100/100
 * Best For: Experienced candidates, single-page resumes, maximum content
 */
export const MinimalTemplate = forwardRef<HTMLDivElement, TemplateBaseProps>(
  (props, ref) => {
    const { resume, layout, className = "", printMode = false, hideHeader = false } = props;
    const editCtx = useCanvasEdit();
    const enabledSections = resume.sections
      .filter((section) => section.enabled)
      .sort((a, b) => a.order - b.order);

    // Use layout colors or fall back to minimal black/white
    const primaryColor = layout.colors?.primary || "#000000";
    const textColor = layout.colors?.text || "#000000";

    const containerStyles: React.CSSProperties = {
      fontFamily: layout.fontFamily || "Arial, Helvetica, sans-serif",
      fontSize: `${layout.fontSize.body}pt`,
      lineHeight: layout.lineHeight,
      color: textColor,
      backgroundColor: "white",
      width: printMode ? "100%" : "100%",
      maxWidth: printMode ? "none" : "8.5in",
      minHeight: printMode ? "auto" : "auto",
      // Print mode: no padding (wrapper provides margins)
      // Normal mode: apply user-defined padding
      padding: printMode
        ? 0
        : `${layout.pageMargins.top}in ${layout.pageMargins.right}in ${layout.pageMargins.bottom}in ${layout.pageMargins.left}in`,
      boxShadow: printMode ? "none" : "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
    };

    const headerStyles: React.CSSProperties = {
      marginBottom: `${Math.max(layout.sectionSpacing - 4, 8)}px`,
    };

    const nameStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.name}pt`,
      fontWeight: "bold",
      color: primaryColor,
      margin: 0,
      lineHeight: 1.1,
      display: "inline",
    };

    const titleStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.title}pt`,
      color: primaryColor,
      margin: 0,
      display: "inline",
      marginLeft: "12px",
    };

    const contactStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.body - 1}pt`,
      color: primaryColor,
      marginTop: "4px",
    };

    const sectionHeaderStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.sectionHeader}pt`,
      fontWeight: "bold",
      color: primaryColor,
      textTransform: "uppercase",
      marginBottom: "6px",
      marginTop: `${layout.sectionSpacing}px`,
      letterSpacing: "0.5px",
    };

    const linkStyles: React.CSSProperties = {
      // color: "#0000EE",
      textDecoration: "none",
    };

    const renderContactInfo = () => {
      const contactItems = [];

      if (resume.personalInfo?.email) {
        contactItems.push(
          <InlineEditableText
            key="email"
            as="a"
            href={`mailto:${resume.personalInfo.email}`}
            style={linkStyles}
            value={resume.personalInfo.email}
            onCommit={(val) => editCtx?.updatePersonalInfoField("email", val)}
          />
        );
      }
      if (resume.personalInfo?.phone) {
        contactItems.push(
          <InlineEditableText
            key="phone"
            as="span"
            value={resume.personalInfo.phone}
            displayValue={templateHelpers.phone.format(resume.personalInfo.phone)}
            onCommit={(val) => editCtx?.updatePersonalInfoField("phone", val)}
          />
        );
      }
      if (resume.personalInfo?.location) {
        contactItems.push(
          <InlineEditableText
            key="location"
            as="span"
            value={resume.personalInfo.location}
            onCommit={(val) => editCtx?.updatePersonalInfoField("location", val)}
          />
        );
      }
      if (resume.personalInfo?.linkedin) {
        contactItems.push(
          <InlineEditableText
            key="linkedin"
            as="a"
            href={resume.personalInfo.linkedin}
            style={linkStyles}
            value={resume.personalInfo.linkedin}
            displayValue={templateHelpers.url.formatForDisplay(resume.personalInfo.linkedin)}
            onCommit={(val) => editCtx?.updatePersonalInfoField("linkedin", val)}
          />
        );
      }
      if (resume.personalInfo?.github) {
        contactItems.push(
          <InlineEditableText
            key="github"
            as="a"
            href={resume.personalInfo.github}
            style={linkStyles}
            value={resume.personalInfo.github}
            displayValue={templateHelpers.url.formatForDisplay(resume.personalInfo.github)}
            onCommit={(val) => editCtx?.updatePersonalInfoField("github", val)}
          />
        );
      }
      if (resume.personalInfo?.portfolio) {
        contactItems.push(
          <InlineEditableText
            key="portfolio"
            as="a"
            href={resume.personalInfo.portfolio}
            style={linkStyles}
            value={resume.personalInfo.portfolio}
            displayValue={templateHelpers.url.formatForDisplay(resume.personalInfo.portfolio)}
            onCommit={(val) => editCtx?.updatePersonalInfoField("portfolio", val)}
          />
        );
      }

      return contactItems.map((item, index) => (
        <React.Fragment key={index}>
          {index > 0 && " | "}
          {item}
        </React.Fragment>
      ));
    };

    const renderSummary = (content: { summary: string }, sectionId: string) => {
      if (!content.summary) return null;

      return (
        <InlineEditableText
          as="p"
          multiline
          value={content.summary}
          onCommit={(val) => editCtx?.updateSummary(sectionId, val)}
          style={{
            margin: 0,
            fontSize: `${layout.fontSize.body}pt`,
            lineHeight: layout.lineHeight,
          }}
        />
      );
    };

    const renderExperience = (content: { experiences: WorkExperience[] }, sectionId: string) => {
      if (!content.experiences || content.experiences.length === 0) return null;

      return (
        <div>
          {content.experiences.map((exp, index) => (
            <div
              key={exp.id || index}
              style={{
                marginBottom:
                  index < content.experiences.length - 1 ? "10px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  marginBottom: "2px",
                }}
              >
                <div>
                  <strong style={{ fontSize: `${layout.fontSize.body}pt` }}>
                    <InlineEditableText
                      as="span"
                      value={exp.jobTitle || ""}
                      displayValue={exp.jobTitle || "Job Title"}
                      placeholder="Job Title"
                      onCommit={(val) =>
                        editCtx?.updateExperienceField(sectionId, exp.id, "jobTitle", val)
                      }
                    />
                  </strong>
                  <span
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      marginLeft: "6px",
                    }}
                  >
                    {"| "}
                    <InlineEditableText
                      as="span"
                      value={exp.company || ""}
                      displayValue={exp.company || "Company Name"}
                      placeholder="Company Name"
                      onCommit={(val) =>
                        editCtx?.updateExperienceField(sectionId, exp.id, "company", val)
                      }
                    />
                    {exp.location && (
                      <>
                        {" | "}
                        <InlineEditableText
                          as="span"
                          value={exp.location}
                          onCommit={(val) =>
                            editCtx?.updateExperienceField(sectionId, exp.id, "location", val)
                          }
                        />
                      </>
                    )}
                  </span>
                </div>
                <span
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  title={editCtx?.enabled ? "Edit dates in sidebar" : undefined}
                  style={{
                    fontSize: `${layout.fontSize.body - 1}pt`,
                    whiteSpace: "nowrap",
                    marginLeft: "12px",
                    cursor: editCtx?.enabled ? "pointer" : undefined,
                  }}
                >
                  {templateHelpers.date.formatDateRange(
                    exp.startDate || "",
                    exp.endDate || "",
                    exp.current
                  )}
                </span>
              </div>
              {exp.description && (
                <InlineEditableText
                  as="p"
                  multiline
                  value={exp.description}
                  onCommit={(val) =>
                    editCtx?.updateExperienceField(sectionId, exp.id, "description", val)
                  }
                  style={{
                    margin: "2px 0",
                    fontSize: `${layout.fontSize.body}pt`,
                  }}
                />
              )}
              {exp.achievements && exp.achievements.length > 0 && (
                <ul
                  style={{
                    margin: "2px 0 0 18px",
                    padding: 0,
                    listStyleType: "disc",
                  }}
                >
                  {exp.achievements.map((achievement, achIndex) => (
                    <InlineEditableText
                      key={achIndex}
                      as="li"
                      value={achievement}
                      onCommit={(val) =>
                        editCtx?.updateExperienceBullet(sectionId, exp.id, achIndex, val)
                      }
                      style={{
                        marginBottom: "1px",
                        fontSize: `${layout.fontSize.body}pt`,
                      }}
                    />
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      );
    };

    const renderEducation = (content: { education: Education[] }, sectionId: string) => {
      if (!content.education || content.education.length === 0) return null;

      return (
        <div>
          {content.education.map((edu, index) => (
            <div
              key={edu.id || index}
              style={{
                marginBottom:
                  index < content.education.length - 1 ? "8px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <div>
                  <strong style={{ fontSize: `${layout.fontSize.body}pt` }}>
                    <InlineEditableText
                      as="span"
                      value={edu.degree || ""}
                      displayValue={edu.degree || "Degree"}
                      placeholder="Degree"
                      onCommit={(val) =>
                        editCtx?.updateEducationField(sectionId, edu.id, "degree", val)
                      }
                    />
                  </strong>
                  <span
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      marginLeft: "6px",
                    }}
                  >
                    {"| "}
                    <InlineEditableText
                      as="span"
                      value={edu.institution || ""}
                      displayValue={edu.institution || "Institution"}
                      placeholder="Institution"
                      onCommit={(val) =>
                        editCtx?.updateEducationField(sectionId, edu.id, "institution", val)
                      }
                    />
                    {edu.location && (
                      <>
                        {" | "}
                        <InlineEditableText
                          as="span"
                          value={edu.location}
                          onCommit={(val) =>
                            editCtx?.updateEducationField(sectionId, edu.id, "location", val)
                          }
                        />
                      </>
                    )}
                    {edu.gpa && (
                      <>
                        {" | GPA: "}
                        <InlineEditableText
                          as="span"
                          value={edu.gpa}
                          onCommit={(val) =>
                            editCtx?.updateEducationField(sectionId, edu.id, "gpa", val)
                          }
                        />
                      </>
                    )}
                  </span>
                </div>
                <span
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  title={editCtx?.enabled ? "Edit dates in sidebar" : undefined}
                  style={{
                    fontSize: `${layout.fontSize.body - 1}pt`,
                    whiteSpace: "nowrap",
                    marginLeft: "12px",
                    cursor: editCtx?.enabled ? "pointer" : undefined,
                  }}
                >
                  {templateHelpers.date.formatDateRange(
                    edu.startDate || "",
                    edu.endDate || ""
                  )}
                </span>
              </div>
              {edu.coursework && edu.coursework.length > 0 && (
                <p
                  style={{
                    fontSize: `${layout.fontSize.body - 1}pt`,
                    margin: "2px 0 0 0",
                  }}
                >
                  Coursework: {edu.coursework.join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
      );
    };

    const renderSkills = (
      content: { skills: Skill[]; skillCategories?: Record<string, string> },
      sectionId: string
    ) => {
      if (!content.skills || content.skills.length === 0) return null;

      // Helper function to get category display name
      const getCategoryDisplayName = (categoryKey: string): string => {
        const defaultNames: Record<string, string> = {
          languages: "Programming Languages",
          frameworks: "Frameworks & Libraries",
          databases: "Databases",
          tools: "Tools & Software",
          cloud: "Cloud & DevOps",
          other: "Other"
        };
        return defaultNames[categoryKey] || categoryKey;
      };

      // Group skills by their custom category name
      const skillsByCategory: Record<string, string[]> = {};

      content.skills.forEach(skill => {
        // Get the custom category name from the mapping, or use default
        const categoryName = content.skillCategories?.[skill.id] || getCategoryDisplayName(skill.category);

        if (!skillsByCategory[categoryName]) {
          skillsByCategory[categoryName] = [];
        }
        skillsByCategory[categoryName].push(skill.name);
      });

      return (
        <div
          onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
          title={editCtx?.enabled ? "Click to edit skills in sidebar" : undefined}
          style={{ cursor: editCtx?.enabled ? "pointer" : undefined }}
        >
          {Object.entries(skillsByCategory).map(
            ([categoryName, skillNames], index) => (
              <div
                key={categoryName}
                style={{
                  marginBottom:
                    index < Object.keys(skillsByCategory).length - 1
                      ? "4px"
                      : "0",
                }}
              >
                <strong
                  style={{
                    fontSize: `${layout.fontSize.body}pt`,
                  }}
                >
                  {categoryName}:
                </strong>
                <span
                  style={{
                    marginLeft: "6px",
                    fontSize: `${layout.fontSize.body}pt`,
                  }}
                >
                  {skillNames.join(", ")}
                </span>
              </div>
            )
          )}
        </div>
      );
    };

    const renderCertifications = (
      content: { certifications: Certification[] },
      sectionId: string
    ) => {
      if (!content.certifications || content.certifications.length === 0)
        return null;

      return (
        <div>
          {content.certifications.map((cert, index) => (
            <div
              key={cert.id || index}
              style={{
                marginBottom:
                  index < content.certifications.length - 1 ? "8px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <div>
                  <strong style={{ fontSize: `${layout.fontSize.body}pt` }}>
                    <InlineEditableText
                      as="span"
                      value={cert.name || ""}
                      displayValue={cert.name || "Certification Name"}
                      placeholder="Certification Name"
                      onCommit={(val) =>
                        editCtx?.updateCertificationField(sectionId, cert.id, "name", val)
                      }
                    />
                  </strong>
                  <span
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      marginLeft: "6px",
                    }}
                  >
                    {"| "}
                    <InlineEditableText
                      as="span"
                      value={cert.issuer || ""}
                      displayValue={cert.issuer || "Issuing Organization"}
                      placeholder="Issuing Organization"
                      onCommit={(val) =>
                        editCtx?.updateCertificationField(sectionId, cert.id, "issuer", val)
                      }
                    />
                    {cert.credentialId && (
                      <>
                        {" | ID: "}
                        <InlineEditableText
                          as="span"
                          value={cert.credentialId}
                          onCommit={(val) =>
                            editCtx?.updateCertificationField(sectionId, cert.id, "credentialId", val)
                          }
                        />
                      </>
                    )}
                  </span>
                </div>
                <span
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  title={editCtx?.enabled ? "Edit dates in sidebar" : undefined}
                  style={{
                    fontSize: `${layout.fontSize.body - 1}pt`,
                    whiteSpace: "nowrap",
                    marginLeft: "12px",
                    cursor: editCtx?.enabled ? "pointer" : undefined,
                  }}
                >
                  {templateHelpers.date.formatDate(cert.issueDate || "")}
                  {cert.expiryDate &&
                    ` - ${templateHelpers.date.formatDate(cert.expiryDate)}`}
                </span>
              </div>
            </div>
          ))}
        </div>
      );
    };

    const renderProjects = (content: { projects: Project[] }, sectionId: string) => {
      if (!content.projects || content.projects.length === 0) return null;

      return (
        <div>
          {content.projects.map((project, index) => (
            <div
              key={project.id || index}
              style={{
                marginBottom:
                  index < content.projects.length - 1 ? "10px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  marginBottom: "2px",
                }}
              >
                <div>
                  <strong style={{ fontSize: `${layout.fontSize.body}pt` }}>
                    <InlineEditableText
                      as="span"
                      value={project.name || ""}
                      displayValue={project.name || "Project Name"}
                      placeholder="Project Name"
                      onCommit={(val) =>
                        editCtx?.updateProjectField(sectionId, project.id, "name", val)
                      }
                    />
                  </strong>
                  {project.techStack && project.techStack.length > 0 && (
                    <span
                      style={{
                        fontSize: `${layout.fontSize.body - 1}pt`,
                        marginLeft: "6px",
                      }}
                    >
                      | {project.techStack.join(", ")}
                    </span>
                  )}
                </div>
                <span
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  title={editCtx?.enabled ? "Edit dates in sidebar" : undefined}
                  style={{
                    fontSize: `${layout.fontSize.body - 1}pt`,
                    whiteSpace: "nowrap",
                    marginLeft: "12px",
                    cursor: editCtx?.enabled ? "pointer" : undefined,
                  }}
                >
                  {templateHelpers.date.formatDateRange(
                    project.startDate || "",
                    project.endDate || "",
                    project.current
                  )}
                </span>
              </div>
              {project.description && (
                <InlineEditableText
                  as="p"
                  multiline
                  value={project.description}
                  onCommit={(val) =>
                    editCtx?.updateProjectField(sectionId, project.id, "description", val)
                  }
                  style={{
                    margin: "2px 0 0 0",
                    fontSize: `${layout.fontSize.body}pt`,
                  }}
                />
              )}
              {project.achievements && project.achievements.length > 0 && (
                <ul
                  style={{
                    margin: "2px 0 0 18px",
                    padding: 0,
                    listStyleType: "disc",
                  }}
                >
                  {project.achievements.map((achievement, achIndex) => (
                    <InlineEditableText
                      key={achIndex}
                      as="li"
                      value={achievement}
                      onCommit={(val) =>
                        editCtx?.updateProjectField(
                          sectionId,
                          project.id,
                          "achievements",
                          (project.achievements || []).map((a, idx) =>
                            idx === achIndex ? val : a
                          )
                        )
                      }
                      style={{
                        marginBottom: "1px",
                        fontSize: `${layout.fontSize.body}pt`,
                      }}
                    />
                  ))}
                </ul>
              )}
              {project.url && (
                <p
                  style={{
                    margin: "2px 0 0 0",
                    fontSize: `${layout.fontSize.body - 1}pt`,
                  }}
                >
                  <InlineEditableText
                    as="a"
                    href={project.url}
                    style={linkStyles}
                    value={project.url}
                    displayValue={templateHelpers.url.formatForDisplay(project.url)}
                    onCommit={(val) =>
                      editCtx?.updateProjectField(sectionId, project.id, "url", val)
                    }
                  />
                </p>
              )}
            </div>
          ))}
        </div>
      );
    };

    const renderAdditionalInfo = (
      content: { additionalInfo: AdditionalInfoItem[] },
      sectionId: string
    ) => {
      if (!content.additionalInfo || content.additionalInfo.length === 0)
        return null;

      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "24px" }}>
          {content.additionalInfo.map((item, index) => (
            <div
              key={item.id || index}
              style={{
                 minWidth: "200px",
                 flex: 1,
                 pageBreakInside: "auto",
              }}
            >
              <InlineEditableText
                as="h3"
                value={item.title}
                onCommit={(val) =>
                  editCtx?.updateAdditionalInfoField(sectionId, item.id, "title", val)
                }
                style={{
                  fontSize: `${layout.fontSize.body}pt`,
                  fontWeight: 600,
                  color: layout.colors?.text || "#000",
                  margin: "0 0 6px 0",
                  letterSpacing: "0.5px",
                  textTransform: "uppercase",
                  borderBottom: "1px solid #eee",
                  paddingBottom: "4px"
                }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                 {item.content.map((line, i) => (
                    <InlineEditableText
                      key={i}
                      as="span"
                      value={line}
                      onCommit={(val) =>
                        editCtx?.updateAdditionalInfoField(
                          sectionId,
                          item.id,
                          "content",
                          item.content.map((l, idx) => (idx === i ? val : l))
                        )
                      }
                      style={{
                        fontSize: `${layout.fontSize.body}pt`,
                        color: layout.colors?.secondary || "#555",
                      }}
                    />
                 ))}
              </div>
            </div>
          ))}
        </div>
      );
    };

    const renderCustom = (
      content: { custom: { title: string; content: string } },
      sectionId: string
    ) => {
      if (!content.custom || !content.custom.content) return null;

      const textStyle: React.CSSProperties = {
        margin: 0,
        whiteSpace: "pre-wrap",
        fontSize: `${layout.fontSize.body}pt`,
        lineHeight: layout.lineHeight,
      };

      if (!editCtx?.enabled) {
        return <p style={textStyle}>{content.custom.content}</p>;
      }

      const lines = content.custom.content.split("\n");
      return (
        <div>
          {lines.map((line, lineIndex) => (
            <InlineEditableText
              key={lineIndex}
              as="p"
              value={line}
              onCommit={(val) => editCtx.updateCustomSectionItem(sectionId, lineIndex, val)}
              style={{ ...textStyle, minHeight: "1em" }}
            />
          ))}
        </div>
      );
    };

    const renderSectionContent = (section: (typeof resume.sections)[0]) => {
      switch (section.type) {
        case "summary":
          return renderSummary(section.content as { summary: string }, section.id);
        case "experience":
          return renderExperience(
            section.content as { experiences: WorkExperience[] },
            section.id
          );
        case "education":
          return renderEducation(
            section.content as { education: Education[] },
            section.id
          );
        case "skills":
          return renderSkills(
            section.content as { skills: Skill[]; skillCategories?: Record<string, string> },
            section.id
          );
        case "certifications":
          return renderCertifications(
            section.content as { certifications: Certification[] },
            section.id
          );
        case "projects":
          return renderProjects(
            section.content as { projects: Project[] },
            section.id
          );
        case "additional-info":
          return renderAdditionalInfo(
            section.content as { additionalInfo: AdditionalInfoItem[] },
            section.id
          );
        case "custom":
          return renderCustom(
            section.content as { custom: { title: string; content: string } },
            section.id
          );
        default:
          return null;
      }
    };

    return (
      <div
        ref={ref}
        className={`minimal-template resume-preview ${className}`}
        style={containerStyles}
      >
        {!hideHeader && (
          <header style={headerStyles}>
            <div>
              <InlineEditableText
                as="h1"
                style={nameStyles}
                value={resume.personalInfo?.fullName || ""}
                displayValue={resume.personalInfo?.fullName || "Your Name"}
                placeholder="Your Name"
                onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
              />
              {resume.personalInfo?.title && (
                <InlineEditableText
                  as="span"
                  style={titleStyles}
                  value={resume.personalInfo.title}
                  onCommit={(val) => editCtx?.updatePersonalInfoField("title", val)}
                />
              )}
            </div>
            <div style={contactStyles}>{renderContactInfo()}</div>
          </header>
        )}

        {enabledSections.map((section) => {
          const content = renderSectionContent(section);
          if (!content) return null;

          return (
            <section key={section.id} data-section-id={section.id} style={{ pageBreakInside: "auto" }}>
              {!section.hideTitle && (
                <InlineEditableText
                  as="h2"
                  style={sectionHeaderStyles}
                  value={section.title}
                  onCommit={(val) => editCtx?.updateSectionTitle(section.id, val)}
                />
              )}
              {content}
            </section>
          );
        })}

        {enabledSections.length === 0 && (
          <div
            style={{
              textAlign: "center",
              padding: "40px 20px",
              color: "#666666",
            }}
          >
            <p>
              No sections enabled. Enable sections from the sidebar to see your
              resume content.
            </p>
          </div>
        )}
      </div>
    );
  }
);

MinimalTemplate.displayName = "MinimalTemplate";

export default MinimalTemplate;
