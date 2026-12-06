import React, { forwardRef, memo } from "react";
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
 * Classic Template Component
 *
 * Traditional, conservative resume template suitable for corporate environments.
 * Features:
 * - Times New Roman font (serif)
 * - Centered header with name and contact info
 * - Uppercase section headers with underline
 * - Traditional bullet points
 * - Single-column chronological layout
 * - Black text on white background
 *
 * ATS Compliance: 95/100
 * Best For: Traditional industries, conservative companies, senior roles
 */
const ClassicTemplateComponent = forwardRef<HTMLDivElement, TemplateBaseProps>(
  (props, ref) => {
    const { resume, layout, className = "", printMode = false, hideHeader = false } = props;
    const editCtx = useCanvasEdit();
    // Get enabled sections in order
    const enabledSections = resume.sections
      .filter((section) => section.enabled)
      .sort((a, b) => a.order - b.order);

    // Use layout colors or fall back to classic black/white
    const primaryColor = layout.colors?.primary || "#000000";
    const secondaryColor = layout.colors?.secondary || "#333333";
    const textColor = layout.colors?.text || "#000000";

    // Classic template uses Times New Roman with conservative styling
    const containerStyles: React.CSSProperties = {
      fontFamily: layout.fontFamily || "Times New Roman, serif",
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
      textAlign: "center",
      marginBottom: `${layout.sectionSpacing}px`,
      borderBottom: `2px solid ${primaryColor}`,
      paddingBottom: "12px",
    };

    const nameStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.name}pt`,
      fontWeight: "bold",
      color: primaryColor,
      marginBottom: "6px",
      lineHeight: 1.2,
      textTransform: "uppercase",
      letterSpacing: "1px",
    };

    const titleStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.title}pt`,
      color: secondaryColor,
      marginBottom: "8px",
      fontStyle: "italic",
    };

    const contactStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.body - 1}pt`,
      color: secondaryColor,
      display: "flex",
      justifyContent: "center",
      flexWrap: "wrap",
      gap: "12px",
    };

    const linkStyles: React.CSSProperties = {
      // color: "#0000EE",
      textDecoration: "none",
    };

    const sectionHeaderStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.sectionHeader}pt`,
      fontWeight: "bold",
      color: primaryColor,
      textTransform: "uppercase",
      borderBottom: `1px solid ${primaryColor}`,
      paddingBottom: "4px",
      marginBottom: "12px",
      marginTop: `${layout.sectionSpacing}px`,
      letterSpacing: "0.5px",
    };

    /**
     * Render contact information
     */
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
        <React.Fragment key={index}>{item}</React.Fragment>
      ));
    };

    /**
     * Render summary section
     */
    const renderSummary = (content: { summary: string }, sectionId: string) => {
      if (!content.summary) return null;

      return (
        <div style={{ marginBottom: `${layout.sectionSpacing}px` }}>
          <InlineEditableText
            as="p"
            multiline
            value={content.summary}
            onCommit={(val) => editCtx?.updateSummary(sectionId, val)}
            style={{
              margin: 0,
              textAlign: "justify",
              fontSize: `${layout.fontSize.body}pt`,
              lineHeight: layout.lineHeight,
            }}
          />
        </div>
      );
    };

    /**
     * Render experience section
     */
    const renderExperience = (content: { experiences: WorkExperience[] }, sectionId: string) => {
      if (!content.experiences || content.experiences.length === 0) return null;

      return (
        <div>
          {content.experiences.map((exp, index) => (
            <div
              key={exp.id || index}
              style={{
                marginBottom:
                  index < content.experiences.length - 1 ? "16px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "4px",
                }}
              >
                <div style={{ flex: 1 }}>
                  <InlineEditableText
                    as="h3"
                    value={exp.jobTitle || ""}
                    displayValue={exp.jobTitle || "Job Title"}
                    placeholder="Job Title"
                    onCommit={(val) =>
                      editCtx?.updateExperienceField(sectionId, exp.id, "jobTitle", val)
                    }
                    style={{
                      fontSize: `${layout.fontSize.body + 1}pt`,
                      fontWeight: "bold",
                      color: primaryColor,
                      margin: 0,
                      lineHeight: 1.2,
                    }}
                  />
                  <p
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      fontStyle: "italic",
                      color: secondaryColor,
                      margin: "2px 0",
                    }}
                  >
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
                        {" • "}
                        <InlineEditableText
                          as="span"
                          value={exp.location}
                          onCommit={(val) =>
                            editCtx?.updateExperienceField(sectionId, exp.id, "location", val)
                          }
                        />
                      </>
                    )}
                  </p>
                </div>
                <span
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  title={editCtx?.enabled ? "Edit dates in sidebar" : undefined}
                  style={{
                    fontSize: `${layout.fontSize.body - 1}pt`,
                    color: secondaryColor,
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
                    margin: "4px 0",
                    textAlign: "justify",
                    fontSize: `${layout.fontSize.body}pt`,
                  }}
                />
              )}
              {exp.achievements && exp.achievements.length > 0 && (
                <ul
                  style={{
                    margin: "4px 0 0 20px",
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
                        marginBottom: "2px",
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

    /**
     * Render education section
     */
    const renderEducation = (content: { education: Education[] }, sectionId: string) => {
      if (!content.education || content.education.length === 0) return null;

      return (
        <div>
          {content.education.map((edu, index) => (
            <div
              key={edu.id || index}
              style={{
                marginBottom:
                  index < content.education.length - 1 ? "12px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <div style={{ flex: 1 }}>
                  <InlineEditableText
                    as="h3"
                    value={edu.degree || ""}
                    displayValue={edu.degree || "Degree"}
                    placeholder="Degree"
                    onCommit={(val) =>
                      editCtx?.updateEducationField(sectionId, edu.id, "degree", val)
                    }
                    style={{
                      fontSize: `${layout.fontSize.body + 1}pt`,
                      fontWeight: "bold",
                      color: primaryColor,
                      margin: 0,
                      lineHeight: 1.2,
                    }}
                  />
                  <p
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      color: secondaryColor,
                      margin: "2px 0",
                    }}
                  >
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
                        {" • "}
                        <InlineEditableText
                          as="span"
                          value={edu.location}
                          onCommit={(val) =>
                            editCtx?.updateEducationField(sectionId, edu.id, "location", val)
                          }
                        />
                      </>
                    )}
                  </p>
                  {edu.gpa && (
                    <p
                      style={{
                        fontSize: `${layout.fontSize.body - 1}pt`,
                        color: secondaryColor,
                        margin: "2px 0",
                      }}
                    >
                      {"GPA: "}
                      <InlineEditableText
                        as="span"
                        value={edu.gpa}
                        onCommit={(val) =>
                          editCtx?.updateEducationField(sectionId, edu.id, "gpa", val)
                        }
                      />
                    </p>
                  )}
                  {edu.coursework && edu.coursework.length > 0 && (
                    <p
                      style={{
                        fontSize: `${layout.fontSize.body - 1}pt`,
                        color: secondaryColor,
                        margin: "2px 0",
                      }}
                    >
                      <strong>Relevant Coursework:</strong>{" "}
                      {edu.coursework.join(", ")}
                    </p>
                  )}
                </div>
                <span
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  title={editCtx?.enabled ? "Edit dates in sidebar" : undefined}
                  style={{
                    fontSize: `${layout.fontSize.body - 1}pt`,
                    color: secondaryColor,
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
            </div>
          ))}
        </div>
      );
    };

    /**
     * Render skills section
     */
    const renderSkills = (content: { skills: Skill[] }, sectionId: string) => {
      if (!content.skills || content.skills.length === 0) return null;

      // Group skills by category
      const skillsByCategory: Record<string, string[]> = {};

      content.skills.forEach((skill) => {
        const categoryName = skill.category || "Other";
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
                      ? "8px"
                      : "0",
                }}
              >
                <span
                  style={{
                    fontWeight: "bold",
                    color: primaryColor,
                    fontSize: `${layout.fontSize.body}pt`,
                  }}
                >
                  {categoryName}:
                </span>
                <span
                  style={{
                    marginLeft: "8px",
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

    /**
     * Render certifications section
     */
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
                  index < content.certifications.length - 1 ? "12px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <div style={{ flex: 1 }}>
                  <InlineEditableText
                    as="h3"
                    value={cert.name || ""}
                    displayValue={cert.name || "Certification Name"}
                    placeholder="Certification Name"
                    onCommit={(val) =>
                      editCtx?.updateCertificationField(sectionId, cert.id, "name", val)
                    }
                    style={{
                      fontSize: `${layout.fontSize.body + 1}pt`,
                      fontWeight: "bold",
                      color: primaryColor,
                      margin: 0,
                      lineHeight: 1.2,
                    }}
                  />
                  <InlineEditableText
                    as="p"
                    value={cert.issuer || ""}
                    displayValue={cert.issuer || "Issuing Organization"}
                    placeholder="Issuing Organization"
                    onCommit={(val) =>
                      editCtx?.updateCertificationField(sectionId, cert.id, "issuer", val)
                    }
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      color: secondaryColor,
                      margin: "2px 0",
                    }}
                  />
                  {cert.credentialId && (
                    <p
                      style={{
                        fontSize: `${layout.fontSize.body - 1}pt`,
                        color: secondaryColor,
                        margin: "2px 0",
                      }}
                    >
                      {"Credential ID: "}
                      <InlineEditableText
                        as="span"
                        value={cert.credentialId}
                        onCommit={(val) =>
                          editCtx?.updateCertificationField(sectionId, cert.id, "credentialId", val)
                        }
                      />
                    </p>
                  )}
                </div>
                <div
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  title={editCtx?.enabled ? "Edit dates in sidebar" : undefined}
                  style={{
                    textAlign: "right",
                    marginLeft: "12px",
                    cursor: editCtx?.enabled ? "pointer" : undefined,
                  }}
                >
                  <span
                    style={{
                      fontSize: `${layout.fontSize.body - 1}pt`,
                      color: secondaryColor,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {templateHelpers.date.formatDate(cert.issueDate || "")}
                  </span>
                  {cert.expiryDate && (
                    <div
                      style={{
                        fontSize: `${layout.fontSize.body - 1}pt`,
                        color: secondaryColor,
                        whiteSpace: "nowrap",
                      }}
                    >
                      Expires:{" "}
                      {templateHelpers.date.formatDate(cert.expiryDate)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      );
    };

    /**
     * Render projects section
     */
    const renderProjects = (content: { projects: Project[] }, sectionId: string) => {
      if (!content.projects || content.projects.length === 0) return null;

      return (
        <div>
          {content.projects.map((project, index) => (
            <div
              key={project.id || index}
              style={{
                marginBottom:
                  index < content.projects.length - 1 ? "16px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "4px",
                }}
              >
                <InlineEditableText
                  as="h3"
                  value={project.name || ""}
                  displayValue={project.name || "Project Name"}
                  placeholder="Project Name"
                  onCommit={(val) =>
                    editCtx?.updateProjectField(sectionId, project.id, "name", val)
                  }
                  style={{
                    fontSize: `${layout.fontSize.body + 1}pt`,
                    fontWeight: "bold",
                    color: primaryColor,
                    margin: 0,
                    lineHeight: 1.2,
                    flex: 1,
                  }}
                />
                <span
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  title={editCtx?.enabled ? "Edit dates in sidebar" : undefined}
                  style={{
                    fontSize: `${layout.fontSize.body - 1}pt`,
                    color: secondaryColor,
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
              {project.techStack && project.techStack.length > 0 && (
                <p
                  style={{
                    fontSize: `${layout.fontSize.body}pt`,
                    fontStyle: "italic",
                    color: secondaryColor,
                    margin: "2px 0",
                  }}
                >
                  <strong>Technologies:</strong> {project.techStack.join(", ")}
                </p>
              )}
              {project.description && (
                <InlineEditableText
                  as="p"
                  multiline
                  value={project.description}
                  onCommit={(val) =>
                    editCtx?.updateProjectField(sectionId, project.id, "description", val)
                  }
                  style={{
                    margin: "4px 0",
                    textAlign: "justify",
                    fontSize: `${layout.fontSize.body}pt`,
                  }}
                />
              )}
              {project.achievements && project.achievements.length > 0 && (
                <ul
                  style={{
                    margin: "4px 0 0 20px",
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
                        marginBottom: "2px",
                        fontSize: `${layout.fontSize.body}pt`,
                      }}
                    />
                  ))}
                </ul>
              )}
              {project.url && (
                <p
                  style={{
                    margin: "4px 0",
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

    /**
     * Render custom section
     */
    const renderAdditionalInfo = (
      content: { additionalInfo: AdditionalInfoItem[] },
      sectionId: string
    ) => {
      if (!content.additionalInfo || content.additionalInfo.length === 0)
        return null;

      return (
        <div>
          {content.additionalInfo.map((item, index) => (
            <div
              key={item.id || index}
              style={{
                marginBottom: "12px",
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
                  fontWeight: "bold",
                  color: layout.colors?.text || "#000",
                  margin: "0 0 4px 0",
                  textDecoration: "underline",
                }}
              />
              <ul style={{ margin: "0 0 0 16px", padding: 0, listStyle: "disc" }}>
                 {item.content.map((line, i) => (
                    <InlineEditableText
                      key={i}
                      as="li"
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
                        color: layout.colors?.text || "#000",
                        marginBottom: "2px",
                      }}
                    />
                 ))}
              </ul>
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
        return (
          <div>
            <p style={textStyle}>{content.custom.content}</p>
          </div>
        );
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

    /**
     * Render section content based on type
     */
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
          return renderSkills(section.content as { skills: Skill[] }, section.id);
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
        className={`classic-template resume-preview ${className}`}
        style={containerStyles}
      >
        {/* Header Section */}
        {!hideHeader && (
          <header style={headerStyles}>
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
                as="p"
                style={titleStyles}
                value={resume.personalInfo.title}
                onCommit={(val) => editCtx?.updatePersonalInfoField("title", val)}
              />
            )}

            <div style={contactStyles}>{renderContactInfo()}</div>
          </header>
        )}

        {/* Resume Sections */}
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

        {/* Empty state */}
        {enabledSections.length === 0 && (
          <div
            style={{
              textAlign: "center",
              padding: "40px 20px",
              color: secondaryColor,
              fontStyle: "italic",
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

ClassicTemplateComponent.displayName = "ClassicTemplate";

// Memoize the template to prevent unnecessary re-renders
export const ClassicTemplate = memo(ClassicTemplateComponent);

export default ClassicTemplate;
