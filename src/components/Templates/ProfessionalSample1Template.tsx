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
 * Professional Sample 1 Template Component
 *
 * ATS-optimized version of the Professional template.
 * 
 * Changes:
 * - Replaced bullet points (•) with hyphens (-) for better ATS parsing.
 * - Enhanced certification display with IDs.
 */
const ProfessionalSample1TemplateComponent = forwardRef<HTMLDivElement, TemplateBaseProps>(
  (props, ref) => {
    const { resume, layout, className = "", printMode = false, hideHeader = false } = props;
    const editCtx = useCanvasEdit();

    const enabledSections = resume.sections
      .filter((section) => section.enabled)
      .sort((a, b) => a.order - b.order);

    // Use layout colors or fall back to original template colors
    const primaryColor = layout.colors?.primary || "#2c3e50";
    const secondaryColor = layout.colors?.secondary || "#555";
    const textColor = layout.colors?.text || "#333";
    const dateColor = secondaryColor;

    const containerStyles: React.CSSProperties = {
      fontFamily: layout.fontFamily || "Arial, Helvetica, sans-serif",
      fontSize: `${layout.fontSize?.body || 10}pt`,
      lineHeight: layout.lineHeight || 1.3,
      color: textColor,
      backgroundColor: "white",
      width: printMode ? "100%" : "100%",
      maxWidth: printMode ? "none" : "8.5in",
      minHeight: printMode ? "auto" : "auto",
      padding: printMode
        ? 0
        : `${layout.pageMargins.top}in ${layout.pageMargins.right}in ${layout.pageMargins.bottom}in ${layout.pageMargins.left}in`,
      boxShadow: printMode ? "none" : "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
    };

    const headerStyles: React.CSSProperties = {
      textAlign: "center",
      marginBottom: `${layout.sectionSpacing || 10}px`,
      paddingBottom: "8px",
      borderBottom: `2px solid ${primaryColor}`,
    };

    const nameStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize?.name || 22}pt`,
      fontWeight: "bold",
      color: primaryColor,
      marginBottom: "6px",
      letterSpacing: "1px",
    };

    const roleStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize?.title || 12}pt`,
      color: secondaryColor,
      fontWeight: 600,
      marginBottom: "8px",
    };

    const contactStyles: React.CSSProperties = {
      fontSize: `${(layout.fontSize?.body || 10) - 1}pt`,
      color: secondaryColor,
      display: "flex",
      justifyContent: "center",
      flexWrap: "wrap",
      gap: "12px",
      lineHeight: layout.lineHeight || 1.5,
    };

    const sectionStyles: React.CSSProperties = {
      marginBottom: `${layout.sectionSpacing || 10}px`,
    };

    const sectionTitleStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize?.sectionHeader || 12}pt`,
      fontWeight: "bold",
      color: primaryColor,
      textTransform: "uppercase",
      borderBottom: `1.5px solid ${primaryColor}`,
      paddingBottom: "2px",
      marginBottom: "6px",
      letterSpacing: "0.5px",
    };

    const linkStyles: React.CSSProperties = {
      textDecoration: "none",
    };

    const renderContactInfo = () => {
      const contactItems: JSX.Element[] = [];

      if (resume.personalInfo?.email) {
        contactItems.push(
          <InlineEditableText
            key="email"
            as="a"
            href={`mailto:${resume.personalInfo.email}`}
            style={linkStyles}
            value={resume.personalInfo.email}
            placeholder="email@example.com"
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
            placeholder="Phone"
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
            placeholder="Location"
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
            placeholder="LinkedIn URL"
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
            placeholder="GitHub URL"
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
            placeholder="Portfolio URL"
            onCommit={(val) => editCtx?.updatePersonalInfoField("portfolio", val)}
          />
        );
      }

      return contactItems.map((item, index) => (
        <React.Fragment key={index}>
          {index > 0 && <span> | </span>}
          {item}
        </React.Fragment>
      ));
    };

    const renderSummary = (content: { summary: string }, sectionId: string) => {
      if (!content.summary) return null;

      return (
        <InlineEditableText
          as="div"
          multiline
          style={{
            textAlign: "justify",
            lineHeight: layout.lineHeight || 1.35,
          }}
          value={content.summary}
          placeholder="Professional summary..."
          onCommit={(val) => editCtx?.updateSummary(sectionId, val)}
        />
      );
    };

    const renderSkills = (
      content: { skills: Skill[]; skillCategories?: Record<string, string> },
      sectionId: string
    ) => {
      if (!content.skills || content.skills.length === 0) return null;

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

      const skillsByCategory: Record<string, string[]> = {};

      content.skills.forEach(skill => {
        const categoryName = content.skillCategories?.[skill.id] || getCategoryDisplayName(skill.category);

        if (!skillsByCategory[categoryName]) {
          skillsByCategory[categoryName] = [];
        }
        skillsByCategory[categoryName].push(skill.name);
      });

      return (
        <div
          style={{
            lineHeight: layout.lineHeight || 1.4,
            cursor: editCtx?.enabled ? "pointer" : undefined,
          }}
          title={editCtx?.enabled ? "Click to edit skills in sidebar" : undefined}
          onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
        >
          {Object.entries(skillsByCategory).map(([categoryName, skillNames]) => (
            <div key={categoryName} style={{ marginBottom: "3px" }}>
              <strong
                style={{
                  color: primaryColor,
                  fontWeight: 600,
                }}
              >
                {categoryName}:
              </strong>{" "}
              {skillNames.join(", ")}
            </div>
          ))}
        </div>
      );
    };

    const renderExperience = (content: { experiences: WorkExperience[] }, sectionId: string) => {
      if (!content.experiences || content.experiences.length === 0) return null;

      return (
        <div>
          {content.experiences.map((exp, index) => (
            <div
              key={exp.id || index}
              className="resume-item"
              style={{
                marginBottom: "8px",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "3px",
                }}
              >
                <div>
                  <InlineEditableText
                    as="div"
                    style={{
                      fontWeight: "bold",
                      color: primaryColor,
                      fontSize: `${(layout.fontSize?.body || 10) + 0.5}pt`,
                    }}
                    value={exp.jobTitle || ""}
                    displayValue={exp.jobTitle || "Job Title"}
                    placeholder="Job Title"
                    onCommit={(val) => editCtx?.updateExperienceField(sectionId, exp.id, "jobTitle", val)}
                  />
                  <div
                    style={{
                      fontStyle: "italic",
                      color: secondaryColor,
                      marginBottom: "2px",
                    }}
                  >
                    <InlineEditableText
                      as="span"
                      value={exp.company || ""}
                      displayValue={exp.company || "Company Name"}
                      placeholder="Company Name"
                      onCommit={(val) => editCtx?.updateExperienceField(sectionId, exp.id, "company", val)}
                    />
                    {exp.location && (
                      <>
                        {", "}
                        <InlineEditableText
                          as="span"
                          value={exp.location}
                          placeholder="Location"
                          onCommit={(val) => editCtx?.updateExperienceField(sectionId, exp.id, "location", val)}
                        />
                      </>
                    )}
                  </div>
                </div>
                <div
                  style={{
                    color: dateColor,
                    fontSize: `${(layout.fontSize?.body || 10) - 1}pt`,
                    whiteSpace: "nowrap",
                    cursor: editCtx?.enabled ? "pointer" : undefined,
                  }}
                  title={editCtx?.enabled ? "Click to edit dates in sidebar" : undefined}
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                >
                  {templateHelpers.date.formatDateRange(
                    exp.startDate || "",
                    exp.endDate || "",
                    exp.current,
                    "month-year"
                  )}
                </div>
              </div>
              {exp.description && (
                <InlineEditableText
                  as="p"
                  multiline
                  style={{
                    margin: "3px 0",
                    lineHeight: layout.lineHeight || 1.3,
                  }}
                  value={exp.description}
                  placeholder="Role description..."
                  onCommit={(val) => editCtx?.updateExperienceField(sectionId, exp.id, "description", val)}
                />
              )}
              {exp.achievements && exp.achievements.length > 0 && (
                <ul
                  style={{
                    marginLeft: "20px",
                    marginTop: "4px",
                    padding: 0,
                    listStyleType: "none",
                  }}
                >
                  {exp.achievements.map((achievement, achIndex) => (
                    <li
                      key={achIndex}
                      style={{
                        marginBottom: "3px",
                        lineHeight: layout.lineHeight || 1.3,
                        position: "relative",
                        paddingLeft: "15px",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          left: 0,
                          color: textColor,
                        }}
                      >
                        -
                      </span>
                      <InlineEditableText
                        as="span"
                        value={achievement}
                        onCommit={(val) =>
                          editCtx?.updateExperienceBullet(sectionId, exp.id, achIndex, val)
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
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
              className="resume-item"
              style={{
                marginBottom: "8px",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "3px",
                }}
              >
                <div style={{ flex: 1 }}>
                  <InlineEditableText
                    as="div"
                    style={{
                      fontWeight: "bold",
                      color: primaryColor,
                      fontSize: `${(layout.fontSize?.body || 10) + 0.5}pt`,
                    }}
                    value={project.name || ""}
                    displayValue={project.name || "Project Name"}
                    placeholder="Project Name"
                    onCommit={(val) => editCtx?.updateProjectField(sectionId, project.id, "name", val)}
                  />
                  {project.techStack && project.techStack.length > 0 && (
                    <div
                      style={{
                        fontStyle: "italic",
                        color: secondaryColor,
                        marginBottom: "2px",
                      }}
                    >
                      {project.techStack.join(", ")}
                    </div>
                  )}
                </div>
                <div
                  style={{
                    color: dateColor,
                    fontSize: `${(layout.fontSize?.body || 10) - 1}pt`,
                    whiteSpace: "nowrap",
                    marginLeft: "12px",
                    cursor: editCtx?.enabled ? "pointer" : undefined,
                  }}
                  title={editCtx?.enabled ? "Click to edit dates in sidebar" : undefined}
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                >
                  {templateHelpers.date.formatDateRange(
                    project.startDate || "",
                    project.endDate || "",
                    project.current
                  )}
                </div>
              </div>
              {project.description && (
                <InlineEditableText
                  as="p"
                  multiline
                  style={{
                    margin: "3px 0",
                    lineHeight: layout.lineHeight || 1.3,
                  }}
                  value={project.description}
                  placeholder="Project description..."
                  onCommit={(val) => editCtx?.updateProjectField(sectionId, project.id, "description", val)}
                />
              )}
              {project.achievements && project.achievements.length > 0 && (
                <ul
                  style={{
                    marginLeft: "20px",
                    marginTop: "4px",
                    padding: 0,
                    listStyleType: "none",
                  }}
                >
                  {project.achievements.map((achievement, achIndex) => (
                    <li
                      key={achIndex}
                      style={{
                        marginBottom: "3px",
                        lineHeight: layout.lineHeight || 1.3,
                        position: "relative",
                        paddingLeft: "15px",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          left: 0,
                          color: textColor,
                        }}
                      >
                        -
                      </span>
                      <InlineEditableText
                        as="span"
                        value={achievement}
                        onCommit={(val) => {
                          const next = [...(project.achievements || [])];
                          next[achIndex] = val;
                          editCtx?.updateProjectField(sectionId, project.id, "achievements", next);
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {project.url && (
                <p
                  style={{
                    margin: "3px 0",
                    fontSize: `${(layout.fontSize?.body || 10) - 0.5}pt`,
                  }}
                >
                  <InlineEditableText
                    as="a"
                    href={project.url}
                    style={linkStyles}
                    value={project.url}
                    displayValue={templateHelpers.url.formatForDisplay(project.url)}
                    placeholder="Project URL"
                    onCommit={(val) => editCtx?.updateProjectField(sectionId, project.id, "url", val)}
                  />
                </p>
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
              className="resume-item"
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
                  marginBottom: "2px",
                }}
              >
                <div>
                  <InlineEditableText
                    as="div"
                    style={{
                      fontWeight: 600,
                      color: primaryColor,
                    }}
                    value={edu.degree || ""}
                    displayValue={edu.degree || "Degree"}
                    placeholder="Degree"
                    onCommit={(val) => editCtx?.updateEducationField(sectionId, edu.id, "degree", val)}
                  />
                  <div style={{ color: secondaryColor }}>
                    <InlineEditableText
                      as="span"
                      value={edu.institution || ""}
                      displayValue={edu.institution || "Institution"}
                      placeholder="Institution"
                      onCommit={(val) => editCtx?.updateEducationField(sectionId, edu.id, "institution", val)}
                    />
                    {edu.location && (
                      <>
                        {", "}
                        <InlineEditableText
                          as="span"
                          value={edu.location}
                          placeholder="Location"
                          onCommit={(val) => editCtx?.updateEducationField(sectionId, edu.id, "location", val)}
                        />
                      </>
                    )}
                  </div>
                </div>
                <div
                  style={{
                    color: dateColor,
                    fontSize: `${(layout.fontSize?.body || 10) - 1}pt`,
                    whiteSpace: "nowrap",
                    cursor: editCtx?.enabled ? "pointer" : undefined,
                  }}
                  title={editCtx?.enabled ? "Click to edit dates in sidebar" : undefined}
                  onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                >
                  {templateHelpers.date.formatDateRange(
                    edu.startDate || "",
                    edu.endDate || ""
                  )}
                </div>
              </div>
              {edu.gpa && (
                <div
                  style={{
                    marginTop: "2px",
                    color: secondaryColor,
                    fontSize: `${(layout.fontSize?.body || 10) - 0.5}pt`,
                  }}
                >
                  GPA:{" "}
                  <InlineEditableText
                    as="span"
                    value={edu.gpa}
                    placeholder="GPA"
                    onCommit={(val) => editCtx?.updateEducationField(sectionId, edu.id, "gpa", val)}
                  />
                </div>
              )}
              {edu.coursework && edu.coursework.length > 0 && (
                <div
                  style={{
                    marginTop: "2px",
                    color: secondaryColor,
                    fontSize: `${(layout.fontSize?.body || 10) - 0.5}pt`,
                  }}
                >
                  Relevant Coursework: {edu.coursework.join(", ")}
                </div>
              )}
            </div>
          ))}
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
              className="resume-item"
              style={{
                marginBottom: "5px",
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
                  <InlineEditableText
                    as="span"
                    style={{
                      fontWeight: 600,
                      color: primaryColor,
                    }}
                    value={cert.name || ""}
                    displayValue={cert.name || "Certification Name"}
                    placeholder="Certification Name"
                    onCommit={(val) => editCtx?.updateCertificationField(sectionId, cert.id, "name", val)}
                  />
                  {" - "}
                  <InlineEditableText
                    as="span"
                    style={{ color: textColor }}
                    value={cert.issuer || ""}
                    displayValue={cert.issuer || "Issuing Organization"}
                    placeholder="Issuing Organization"
                    onCommit={(val) => editCtx?.updateCertificationField(sectionId, cert.id, "issuer", val)}
                  />
                </div>
                {cert.issueDate && (
                  <div
                    style={{
                      color: dateColor,
                      fontSize: `${(layout.fontSize?.body || 10) - 1}pt`,
                      whiteSpace: "nowrap",
                      cursor: editCtx?.enabled ? "pointer" : undefined,
                    }}
                    title={editCtx?.enabled ? "Click to edit dates in sidebar" : undefined}
                    onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                  >
                    {templateHelpers.date.formatDate(cert.issueDate)}
                    {cert.expiryDate &&
                      ` - ${templateHelpers.date.formatDate(cert.expiryDate)}`}
                  </div>
                )}
              </div>
              {cert.credentialId && (
                <div
                  style={{
                    color: secondaryColor,
                    fontSize: `${(layout.fontSize?.body || 10) - 0.5}pt`,
                    fontWeight: 500,
                    marginTop: "1px",
                  }}
                >
                  Credential ID:{" "}
                  <InlineEditableText
                    as="span"
                    value={cert.credentialId}
                    placeholder="Credential ID"
                    onCommit={(val) => editCtx?.updateCertificationField(sectionId, cert.id, "credentialId", val)}
                  />
                </div>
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
        <div>
          {content.additionalInfo.map((item, index) => (
            <div
              key={item.id || index}
              style={{
                marginBottom: "12px",
                pageBreakInside: "auto",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline" }}>
                <InlineEditableText
                  as="h3"
                  style={{
                    fontSize: `${layout.fontSize.body}pt`,
                    fontWeight: "bold",
                    color: layout.colors?.text || "#000",
                    margin: "0 8px 4px 0",
                    width: "140px",
                    flexShrink: 0,
                  }}
                  value={item.title}
                  placeholder="Title"
                  onCommit={(val) => editCtx?.updateAdditionalInfoField(sectionId, item.id, "title", val)}
                />
                <div style={{ flex: 1 }}>
                  {item.content.map((line, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: `${layout.fontSize.body}pt`,
                        color: layout.colors?.text || "#333",
                        marginBottom: "2px",
                      }}
                    >
                      -{" "}
                      <InlineEditableText
                        as="span"
                        value={line}
                        onCommit={(val) => {
                          const next = [...item.content];
                          next[i] = val;
                          editCtx?.updateAdditionalInfoField(sectionId, item.id, "content", next);
                        }}
                      />
                    </div>
                  ))}
                </div>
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

      if (!editCtx?.enabled) {
        return (
          <div
            style={{
              whiteSpace: "pre-wrap",
              lineHeight: layout.lineHeight || 1.3,
            }}
          >
            {content.custom.content}
          </div>
        );
      }

      return (
        <div
          style={{
            whiteSpace: "pre-wrap",
            lineHeight: layout.lineHeight || 1.3,
          }}
        >
          {content.custom.content.split("\n").map((line, i) => (
            <InlineEditableText
              key={i}
              as="div"
              value={line}
              onCommit={(val) => editCtx.updateCustomSectionItem(sectionId, i, val)}
            />
          ))}
        </div>
      );
    };

    const renderSectionContent = (section: (typeof resume.sections)[0]) => {
      switch (section.type) {
        case "summary":
          return renderSummary(section.content as { summary: string }, section.id);
        case "skills":
          return renderSkills(section.content as { skills: Skill[] }, section.id);
        case "experience":
          return renderExperience(
            section.content as { experiences: WorkExperience[] },
            section.id
          );
        case "projects":
          return renderProjects(section.content as { projects: Project[] }, section.id);
        case "additional-info":
          return renderAdditionalInfo(
            section.content as { additionalInfo: AdditionalInfoItem[] },
            section.id
          );
        case "education":
          return renderEducation(section.content as { education: Education[] }, section.id);
        case "certifications":
          return renderCertifications(
            section.content as { certifications: Certification[] },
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
        className={`professional-sample-1-template resume-preview ${className}`}
        style={containerStyles}
      >
        {!hideHeader && (
          <header style={headerStyles}>
            <InlineEditableText
              as="h1"
              style={nameStyles}
              value={resume.personalInfo?.fullName || ""}
              displayValue={resume.personalInfo?.fullName?.toUpperCase() || "YOUR NAME"}
              placeholder="YOUR NAME"
              onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
            />

            {resume.personalInfo?.title && (
              <InlineEditableText
                as="div"
                style={roleStyles}
                value={resume.personalInfo.title}
                displayValue={resume.personalInfo.title.toUpperCase()}
                placeholder="Professional Title"
                onCommit={(val) => editCtx?.updatePersonalInfoField("title", val)}
              />
            )}

            <div style={contactStyles}>{renderContactInfo()}</div>
          </header>
        )}

        {enabledSections.map((section) => {
          const content = renderSectionContent(section);
          if (!content) return null;

          return (
            <section key={section.id} data-section-id={section.id} style={sectionStyles}>
              {!section.hideTitle && (
                <InlineEditableText
                  as="h2"
                  style={sectionTitleStyles}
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
              color: secondaryColor,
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

ProfessionalSample1TemplateComponent.displayName = "ProfessionalSample1Template";

export const ProfessionalSample1Template = memo(ProfessionalSample1TemplateComponent);

export default ProfessionalSample1Template;
