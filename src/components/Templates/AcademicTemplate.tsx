import React, { forwardRef } from "react";
import { TemplateBaseProps } from "./TemplateBase";
import { templateHelpers } from "../../utils/templateHelpers";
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
} from "../../types/resume.types";

/**
 * Academic Template Component
 *
 * Professional academic-style resume template inspired by LaTeX resume.cls.
 * ATS Compliance: 100/100
 */
export const AcademicTemplate = forwardRef<HTMLDivElement, TemplateBaseProps>(
  (props, ref) => {
    const { resume, layout, className = "", printMode = false, hideHeader = false } = props;
    const editCtx = useCanvasEdit();
    const isEditable = Boolean(editCtx?.enabled);

    const enabledSections = resume.sections
      .filter((section) => section.enabled)
      .sort((a, b) => a.order - b.order);

    const primaryColor = layout.colors?.primary || "#000000";
    const textColor = layout.colors?.text || "#000000";

    const containerStyles: React.CSSProperties = {
      fontFamily: layout.fontFamily || "Times New Roman, serif",
      fontSize: `${layout.fontSize.body}pt`,
      lineHeight: layout.lineHeight,
      color: textColor,
      backgroundColor: "white",
      width: "100%",
      maxWidth: printMode ? "none" : "8.5in",
      minHeight: printMode ? "auto" : "11in",
      padding: printMode
        ? 0
        : `${layout.pageMargins.top}in ${layout.pageMargins.right}in ${layout.pageMargins.bottom}in ${layout.pageMargins.left}in`,
      boxShadow: printMode ? "none" : "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
    };

    const headerStyles: React.CSSProperties = {
      textAlign: "center",
      marginBottom: "12px",
    };

    const nameStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.name + 2}pt`,
      fontWeight: "bold",
      color: primaryColor,
      margin: "0 0 6px 0",
      lineHeight: 1.2,
      letterSpacing: "2px",
      textTransform: "uppercase",
    };

    const contactStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.body - 1}pt`,
      color: textColor,
      margin: "2px 0",
      lineHeight: 1.5,
    };

    const linkStyles: React.CSSProperties = {
      textDecoration: "none",
    };

    const sectionHeaderStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.sectionHeader}pt`,
      fontWeight: "bold",
      color: primaryColor,
      textTransform: "uppercase",
      marginBottom: "6px",
      marginTop: `${layout.sectionSpacing - 2}px`,
      letterSpacing: "0.5px",
      borderBottom: `1px solid ${primaryColor}`,
      paddingBottom: "1px",
    };

    const renderContactInfo = () => {
      const info = resume.personalInfo;
      const line1Parts: JSX.Element[] = [];
      const line2Parts: JSX.Element[] = [];

      const pushTo = (
        target: JSX.Element[],
        key: keyof typeof info,
        label: string,
        el: JSX.Element
      ) => {
        if (!info?.[key] && !editCtx?.isFieldRevealed(`header:${key}`)) return;
        target.push(
          <CanvasRemovableBlock
            key={key}
            inline
            removeLabel={`Remove ${label}`}
            onRemove={() => editCtx?.removePersonalInfoField(key, label)}
          >
            {el}
          </CanvasRemovableBlock>
        );
      };

      pushTo(
        line1Parts,
        "phone",
        "phone",
        <InlineEditableText
          as="span"
          value={info?.phone || ""}
          displayValue={info?.phone ? templateHelpers.phone.format(info.phone) : ""}
          placeholder="Phone"
          focusKey="header:phone"
          fieldLabel="Phone"
          onCommit={(val) => editCtx?.updatePersonalInfoField("phone", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:phone")}
        />
      );
      pushTo(
        line1Parts,
        "location",
        "location",
        <InlineEditableText
          as="span"
          value={info?.location || ""}
          placeholder="Location"
          focusKey="header:location"
          fieldLabel="Location"
          onCommit={(val) => editCtx?.updatePersonalInfoField("location", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:location")}
        />
      );

      pushTo(
        line2Parts,
        "email",
        "email",
        <InlineEditableText
          as="a"
          href={`mailto:${info?.email || ""}`}
          style={linkStyles}
          value={info?.email || ""}
          placeholder="email@example.com"
          focusKey="header:email"
          fieldLabel="Email"
          onCommit={(val) => editCtx?.updatePersonalInfoField("email", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:email")}
        />
      );
      pushTo(
        line2Parts,
        "linkedin",
        "LinkedIn",
        <InlineEditableText
          as="a"
          href={info?.linkedin || ""}
          style={linkStyles}
          value={info?.linkedin || ""}
          displayValue={info?.linkedin ? templateHelpers.url.formatForDisplay(info.linkedin) : ""}
          placeholder="LinkedIn URL"
          focusKey="header:linkedin"
          fieldLabel="LinkedIn"
          onCommit={(val) => editCtx?.updatePersonalInfoField("linkedin", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:linkedin")}
        />
      );
      pushTo(
        line2Parts,
        "portfolio",
        "Portfolio",
        <InlineEditableText
          as="a"
          href={info?.portfolio || ""}
          style={linkStyles}
          value={info?.portfolio || ""}
          displayValue={info?.portfolio ? templateHelpers.url.formatForDisplay(info.portfolio) : ""}
          placeholder="Portfolio URL"
          focusKey="header:portfolio"
          fieldLabel="Portfolio"
          onCommit={(val) => editCtx?.updatePersonalInfoField("portfolio", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:portfolio")}
        />
      );
      pushTo(
        line2Parts,
        "github",
        "GitHub",
        <InlineEditableText
          as="a"
          href={info?.github || ""}
          style={linkStyles}
          value={info?.github || ""}
          displayValue={info?.github ? templateHelpers.url.formatForDisplay(info.github) : ""}
          placeholder="GitHub URL"
          focusKey="header:github"
          fieldLabel="GitHub"
          onCommit={(val) => editCtx?.updatePersonalInfoField("github", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:github")}
        />
      );
      pushTo(
        line2Parts,
        "website",
        "Website",
        <InlineEditableText
          as="a"
          href={info?.website || ""}
          style={linkStyles}
          value={info?.website || ""}
          displayValue={info?.website ? templateHelpers.url.formatForDisplay(info.website) : ""}
          placeholder="Website URL"
          focusKey="header:website"
          fieldLabel="Website"
          onCommit={(val) => editCtx?.updatePersonalInfoField("website", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:website")}
        />
      );

      return (
        <>
          {line1Parts.length > 0 && (
            <div style={contactStyles}>
              {line1Parts.map((part, i) => (
                <React.Fragment key={part.key ?? i}>
                  {i > 0 && " ⋄ "}
                  {part}
                </React.Fragment>
              ))}
            </div>
          )}
          {line2Parts.length > 0 && (
            <div style={contactStyles}>
              {line2Parts.map((part, i) => (
                <React.Fragment key={part.key ?? i}>
                  {i > 0 && " ⋄ "}
                  {part}
                </React.Fragment>
              ))}
            </div>
          )}
        </>
      );
    };

    const renderSummary = (content: { summary: string }, sectionId: string) => {
      if (!content.summary && !isEditable) return null;

      return (
        <InlineEditableText
          as="div"
          multiline
          style={{
            fontSize: `${layout.fontSize.body}pt`,
            lineHeight: layout.lineHeight,
            marginBottom: "4px",
          }}
          value={content.summary || ""}
          placeholder="Write a concise professional summary..."
          focusKey={`summary:${sectionId}`}
          fieldLabel="Summary"
          onCommit={(val) => editCtx?.updateSummary(sectionId, val)}
        />
      );
    };

    const renderEducation = (content: { education: Education[] }, sectionId: string) => {
      const education = content.education || [];
      if (education.length === 0) {
        return (
          <CanvasEmptySectionPlaceholder
            label="Add education"
            onAdd={() => editCtx?.addSectionItem(sectionId)}
          />
        );
      }

      return (
        <div>
          {education.map((edu, index) => {
            const showGpa = Boolean(edu.gpa || editCtx?.isFieldRevealed(`edu:${edu.id}:gpa`));
            const showCoursework = Boolean(
              (edu.coursework && edu.coursework.length > 0) ||
                editCtx?.isFieldRevealed(`edu:${edu.id}:coursework`)
            );
            return (
              <CanvasItemWrapper
                key={edu.id || index}
                sectionId={sectionId}
                itemId={edu.id}
                itemLabel={edu.degree || "education"}
                addNextLabel="Add education"
                optionalFields={buildEducationOptionalFields(editCtx, sectionId, edu)}
                style={{
                  marginBottom: index < education.length - 1 ? "10px" : "0",
                  pageBreakInside: "auto",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    marginBottom: "2px",
                    gap: "12px",
                  }}
                >
                  <div>
                    <InlineEditableText
                      as="span"
                      style={{ fontSize: `${layout.fontSize.body}pt`, fontWeight: "bold" }}
                      value={edu.degree || ""}
                      displayValue={edu.degree || "Degree"}
                      placeholder="Degree"
                      focusKey={`edu:${edu.id}:degree`}
                      fieldLabel="Degree"
                      onCommit={(val) =>
                        editCtx?.updateEducationField(sectionId, edu.id, "degree", val)
                      }
                    />
                    <span style={{ fontSize: `${layout.fontSize.body}pt` }}>
                      {", "}
                      <InlineEditableText
                        as="span"
                        value={edu.institution || ""}
                        displayValue={edu.institution || "Institution"}
                        placeholder="Institution"
                        fieldLabel="Institution"
                        onCommit={(val) =>
                          editCtx?.updateEducationField(sectionId, edu.id, "institution", val)
                        }
                      />
                    </span>
                  </div>
                  <InlineEditableDateRange
                    as="span"
                    startDate={edu.startDate}
                    endDate={edu.endDate}
                    displayText={templateHelpers.date.formatDateRange(
                      edu.startDate || "",
                      edu.endDate || ""
                    )}
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      whiteSpace: "nowrap",
                    }}
                    onCommit={(dates) =>
                      editCtx?.updateEducationDates(sectionId, edu.id, {
                        startDate: dates.startDate,
                        endDate: dates.endDate,
                      })
                    }
                  />
                </div>
                {showCoursework && (
                  <CanvasRemovableBlock
                    removeLabel="Remove coursework"
                    onRemove={() =>
                      editCtx?.updateEducationField(
                        sectionId,
                        edu.id,
                        "coursework",
                        [],
                        "Removed coursework"
                      )
                    }
                  >
                    <InlineEditableTagList
                      tags={edu.coursework || []}
                      prefix="Relevant Coursework: "
                      wrapEnd="."
                      addLabel="Course"
                      style={{ fontSize: `${layout.fontSize.body}pt`, marginTop: "2px" }}
                      onCommit={(next) =>
                        editCtx?.updateEducationField(sectionId, edu.id, "coursework", next)
                      }
                    />
                  </CanvasRemovableBlock>
                )}
                {showGpa && (
                  <CanvasRemovableBlock
                    removeLabel="Remove GPA"
                    onRemove={() =>
                      editCtx?.updateEducationField(sectionId, edu.id, "gpa", "", "Removed GPA")
                    }
                  >
                    <div style={{ fontSize: `${layout.fontSize.body}pt`, marginTop: "2px" }}>
                      GPA:{" "}
                      <InlineEditableText
                        as="span"
                        value={edu.gpa || ""}
                        placeholder="3.8/4.0"
                        focusKey={`edu:${edu.id}:gpa`}
                        fieldLabel="GPA"
                        onCommit={(val) =>
                          editCtx?.updateEducationField(sectionId, edu.id, "gpa", val)
                        }
                        onBlurEmpty={() => editCtx?.hideRevealedField(`edu:${edu.id}:gpa`)}
                      />
                    </div>
                  </CanvasRemovableBlock>
                )}
              </CanvasItemWrapper>
            );
          })}
        </div>
      );
    };

    const renderSkills = (
      content: { skills: Skill[]; skillCategories?: Record<string, string> },
      sectionId: string
    ) => {
      return (
        <InlineEditableSkills
          sectionId={sectionId}
          skills={content.skills || []}
          skillCategories={content.skillCategories}
          displayMode="table"
          primaryColor={primaryColor}
          textColor={textColor}
          bodySize={layout.fontSize.body}
          lineHeight={layout.lineHeight}
        />
      );
    };

    const renderExperience = (content: { experiences: WorkExperience[] }, sectionId: string) => {
      const experiences = content.experiences || [];
      if (experiences.length === 0) {
        return (
          <CanvasEmptySectionPlaceholder
            label="Add work experience"
            onAdd={() => editCtx?.addSectionItem(sectionId)}
          />
        );
      }

      return (
        <div>
          {experiences.map((exp, index) => {
            const showDescription = Boolean(
              exp.description || editCtx?.isFieldRevealed(`exp:${exp.id}:description`)
            );
            const showLocation = Boolean(
              exp.location || editCtx?.isFieldRevealed(`exp:${exp.id}:location`)
            );
            return (
              <CanvasItemWrapper
                key={exp.id || index}
                sectionId={sectionId}
                itemId={exp.id}
                itemLabel={exp.jobTitle || "work experience"}
                addNextLabel="Add work experience"
                optionalFields={buildExperienceOptionalFields(editCtx, sectionId, exp)}
                style={{
                  marginBottom: index < experiences.length - 1 ? "12px" : "0",
                  pageBreakInside: "auto",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    marginBottom: "1px",
                    gap: "12px",
                  }}
                >
                  <div>
                    <InlineEditableText
                      as="span"
                      style={{ fontSize: `${layout.fontSize.body}pt`, fontWeight: "bold" }}
                      value={exp.jobTitle || ""}
                      displayValue={exp.jobTitle || "Job Title"}
                      placeholder="Job Title"
                      focusKey={`exp:${exp.id}:jobTitle`}
                      fieldLabel="Job title"
                      onCommit={(val) =>
                        editCtx?.updateExperienceField(sectionId, exp.id, "jobTitle", val)
                      }
                    />
                  </div>
                  <InlineEditableDateRange
                    as="span"
                    startDate={exp.startDate}
                    endDate={exp.endDate}
                    current={exp.current}
                    showCurrentToggle
                    currentLabel="Currently work here (Present)"
                    displayText={templateHelpers.date.formatDateRange(
                      exp.startDate || "",
                      exp.endDate || "",
                      exp.current
                    )}
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      whiteSpace: "nowrap",
                    }}
                    onCommit={(dates) => editCtx?.updateExperienceDates(sectionId, exp.id, dates)}
                  />
                </div>
                <div
                  style={{
                    fontSize: `${layout.fontSize.body}pt`,
                    fontStyle: "italic",
                    marginBottom: "3px",
                  }}
                >
                  <InlineEditableText
                    as="span"
                    value={exp.company || ""}
                    displayValue={exp.company || "Company Name"}
                    placeholder="Company Name"
                    fieldLabel="Company"
                    onCommit={(val) =>
                      editCtx?.updateExperienceField(sectionId, exp.id, "company", val)
                    }
                  />
                  {showLocation && (
                    <span style={{ marginLeft: "0", fontStyle: "italic" }}>
                      {" "}
                      <CanvasRemovableBlock
                        inline
                        removeLabel="Remove location"
                        onRemove={() =>
                          editCtx?.updateExperienceField(
                            sectionId,
                            exp.id,
                            "location",
                            "",
                            "Removed location"
                          )
                        }
                      >
                        <em>
                          <InlineEditableText
                            as="span"
                            value={exp.location || ""}
                            placeholder="Location"
                            focusKey={`exp:${exp.id}:location`}
                            fieldLabel="Location"
                            onCommit={(val) =>
                              editCtx?.updateExperienceField(sectionId, exp.id, "location", val)
                            }
                            onBlurEmpty={() => editCtx?.hideRevealedField(`exp:${exp.id}:location`)}
                          />
                        </em>
                      </CanvasRemovableBlock>
                    </span>
                  )}
                </div>
                {showDescription && (
                  <CanvasRemovableBlock
                    removeLabel="Remove role summary"
                    onRemove={() =>
                      editCtx?.updateExperienceField(
                        sectionId,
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
                        editCtx?.updateExperienceField(sectionId, exp.id, "description", val)
                      }
                      onBlurEmpty={() => editCtx?.hideRevealedField(`exp:${exp.id}:description`)}
                      style={{
                        margin: "2px 0",
                        fontSize: `${layout.fontSize.body}pt`,
                        lineHeight: layout.lineHeight,
                      }}
                    />
                  </CanvasRemovableBlock>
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
                      <CanvasBulletItem
                        key={achIndex}
                        value={achievement}
                        focusKey={`exp-bullet:${exp.id}:${achIndex}`}
                        style={{
                          marginBottom: "2px",
                          fontSize: `${layout.fontSize.body}pt`,
                          lineHeight: layout.lineHeight,
                        }}
                        onCommit={(val) =>
                          editCtx?.updateExperienceBullet(sectionId, exp.id, achIndex, val)
                        }
                        onAddBelow={() =>
                          editCtx?.insertExperienceBullet(sectionId, exp.id, achIndex)
                        }
                        onDelete={() =>
                          editCtx?.deleteExperienceBullet(sectionId, exp.id, achIndex)
                        }
                      />
                    ))}
                  </ul>
                )}
              </CanvasItemWrapper>
            );
          })}
        </div>
      );
    };

    const renderProjects = (content: { projects: Project[] }, sectionId: string) => {
      const projects = content.projects || [];
      if (projects.length === 0) {
        return (
          <CanvasEmptySectionPlaceholder
            label="Add project"
            onAdd={() => editCtx?.addSectionItem(sectionId)}
          />
        );
      }

      return (
        <div>
          <ul
            style={{
              margin: "0 0 0 18px",
              padding: 0,
              listStyleType: "disc",
            }}
          >
            {projects.map((project, index) => {
              const showDescription = Boolean(
                project.description || editCtx?.isFieldRevealed(`proj:${project.id}:description`)
              );
              const showUrl = Boolean(
                project.url || editCtx?.isFieldRevealed(`proj:${project.id}:url`)
              );
              return (
                <CanvasItemWrapper
                  key={project.id || index}
                  as="li"
                  sectionId={sectionId}
                  itemId={project.id}
                  itemLabel={project.name || "project"}
                  addNextLabel="Add project"
                  optionalFields={buildProjectOptionalFields(editCtx, sectionId, project)}
                  style={{
                    marginBottom: index < projects.length - 1 ? "6px" : "0",
                    pageBreakInside: "auto",
                    fontSize: `${layout.fontSize.body}pt`,
                    lineHeight: layout.lineHeight,
                  }}
                >
                  <strong style={{ fontWeight: "bold" }}>
                    <InlineEditableText
                      as="span"
                      value={project.name || ""}
                      displayValue={project.name || "Project Name"}
                      placeholder="Project Name"
                      focusKey={`proj:${project.id}:name`}
                      fieldLabel="Project name"
                      onCommit={(val) =>
                        editCtx?.updateProjectField(sectionId, project.id, "name", val)
                      }
                    />
                    .
                  </strong>{" "}
                  {showDescription && (
                    <CanvasRemovableBlock
                      inline
                      removeLabel="Remove project description"
                      onRemove={() =>
                        editCtx?.updateProjectField(
                          sectionId,
                          project.id,
                          "description",
                          "",
                          "Removed project description"
                        )
                      }
                    >
                      <InlineEditableText
                        as="span"
                        multiline
                        value={project.description || ""}
                        placeholder="Project description..."
                        focusKey={`proj:${project.id}:description`}
                        fieldLabel="Project description"
                        onCommit={(val) =>
                          editCtx?.updateProjectField(sectionId, project.id, "description", val)
                        }
                        onBlurEmpty={() =>
                          editCtx?.hideRevealedField(`proj:${project.id}:description`)
                        }
                      />
                    </CanvasRemovableBlock>
                  )}
                  {project.achievements && project.achievements.length > 0 && (
                    <ul
                      style={{
                        margin: "2px 0 0 18px",
                        padding: 0,
                        listStyleType: "circle",
                      }}
                    >
                      {project.achievements.map((achievement, achIndex) => (
                        <CanvasBulletItem
                          key={achIndex}
                          value={achievement}
                          focusKey={`proj-bullet:${project.id}:${achIndex}`}
                          style={{
                            marginBottom: "1px",
                            fontSize: `${layout.fontSize.body}pt`,
                            lineHeight: layout.lineHeight,
                          }}
                          onCommit={(val) =>
                            editCtx?.updateProjectBullet(sectionId, project.id, achIndex, val)
                          }
                          onAddBelow={() =>
                            editCtx?.insertProjectBullet(sectionId, project.id, achIndex)
                          }
                          onDelete={() =>
                            editCtx?.deleteProjectBullet(sectionId, project.id, achIndex)
                          }
                        />
                      ))}
                    </ul>
                  )}
                  {showUrl && (
                    <CanvasRemovableBlock
                      inline
                      removeLabel="Remove project URL"
                      onRemove={() =>
                        editCtx?.updateProjectField(
                          sectionId,
                          project.id,
                          "url",
                          "",
                          "Removed project URL"
                        )
                      }
                    >
                      <span>
                        {" ("}
                        <InlineEditableText
                          as="a"
                          href={project.url || ""}
                          style={linkStyles}
                          value={project.url || ""}
                          displayValue={project.url ? "Try it here" : ""}
                          placeholder="Project URL"
                          focusKey={`proj:${project.id}:url`}
                          fieldLabel="Project URL"
                          onCommit={(val) =>
                            editCtx?.updateProjectField(sectionId, project.id, "url", val)
                          }
                          onBlurEmpty={() => editCtx?.hideRevealedField(`proj:${project.id}:url`)}
                        />
                        {")"}
                      </span>
                    </CanvasRemovableBlock>
                  )}
                </CanvasItemWrapper>
              );
            })}
          </ul>
        </div>
      );
    };

    const renderCertifications = (
      content: { certifications: Certification[] },
      sectionId: string
    ) => {
      const certifications = content.certifications || [];
      if (certifications.length === 0) {
        return (
          <CanvasEmptySectionPlaceholder
            label="Add certification"
            onAdd={() => editCtx?.addSectionItem(sectionId)}
          />
        );
      }

      return (
        <div>
          {certifications.map((cert, index) => (
            <CanvasItemWrapper
              key={cert.id || index}
              sectionId={sectionId}
              itemId={cert.id}
              itemLabel={cert.name || "certification"}
              addNextLabel="Add certification"
              optionalFields={buildCertificationOptionalFields(editCtx, sectionId, cert)}
              style={{
                marginBottom: index < certifications.length - 1 ? "8px" : "0",
                pageBreakInside: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "12px",
                }}
              >
                <div>
                  <InlineEditableText
                    as="span"
                    style={{ fontSize: `${layout.fontSize.body}pt`, fontWeight: "bold" }}
                    value={cert.name || ""}
                    displayValue={cert.name || "Certification Name"}
                    placeholder="Certification Name"
                    focusKey={`cert:${cert.id}:name`}
                    fieldLabel="Certification"
                    onCommit={(val) =>
                      editCtx?.updateCertificationField(sectionId, cert.id, "name", val)
                    }
                  />
                  <span style={{ fontSize: `${layout.fontSize.body}pt` }}>
                    {", "}
                    <InlineEditableText
                      as="span"
                      value={cert.issuer || ""}
                      displayValue={cert.issuer || "Issuing Organization"}
                      placeholder="Issuing Organization"
                      fieldLabel="Issuer"
                      onCommit={(val) =>
                        editCtx?.updateCertificationField(sectionId, cert.id, "issuer", val)
                      }
                    />
                  </span>
                </div>
                <InlineEditableDateRange
                  as="span"
                  startDate={cert.issueDate}
                  endDate={cert.expiryDate}
                  startLabel="Issue date"
                  endLabel="Expiry date (optional)"
                  displayText={templateHelpers.date.formatDate(cert.issueDate || "")}
                  placeholder="Add date"
                  style={{
                    fontSize: `${layout.fontSize.body}pt`,
                    whiteSpace: "nowrap",
                  }}
                  onCommit={(dates) =>
                    editCtx?.updateCertificationDates(sectionId, cert.id, {
                      issueDate: dates.startDate,
                      expiryDate: dates.endDate,
                    })
                  }
                />
              </div>
            </CanvasItemWrapper>
          ))}
        </div>
      );
    };

    const renderAdditionalInfo = (
      content: { additionalInfo: AdditionalInfoItem[] },
      sectionId: string
    ) => {
      const items = content.additionalInfo || [];
      if (items.length === 0) {
        return (
          <CanvasEmptySectionPlaceholder
            label="Add item"
            onAdd={() => editCtx?.addSectionItem(sectionId)}
          />
        );
      }

      return (
        <div>
          {items.map((item, index) => (
            <CanvasItemWrapper
              key={item.id || index}
              sectionId={sectionId}
              itemId={item.id}
              itemLabel={item.title || "item"}
              addNextLabel="Add item"
              optionalFields={buildAdditionalInfoOptionalFields(editCtx, sectionId, item)}
              style={{
                marginBottom: "12px",
                pageBreakInside: "auto",
              }}
            >
              <InlineEditableText
                as="h3"
                style={{
                  fontSize: `${layout.fontSize.body}pt`,
                  fontWeight: "bold",
                  color: textColor,
                  margin: "0 0 4px 0",
                  textDecoration: "underline",
                }}
                value={item.title}
                placeholder="Category"
                focusKey={`addinfo:${item.id}:title`}
                fieldLabel="Category"
                onCommit={(val) =>
                  editCtx?.updateAdditionalInfoField(sectionId, item.id, "title", val)
                }
              />
              <ul style={{ margin: "0 0 0 16px", padding: 0, listStyle: "disc" }}>
                {(item.content || []).map((line, i) => (
                  <CanvasBulletItem
                    key={i}
                    value={line}
                    focusKey={`addinfo-line:${item.id}:${i}`}
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      color: textColor,
                      marginBottom: "2px",
                    }}
                    onCommit={(val) => {
                      const next = [...item.content];
                      next[i] = val;
                      editCtx?.updateAdditionalInfoField(sectionId, item.id, "content", next);
                    }}
                    onAddBelow={() => editCtx?.insertAdditionalInfoLine(sectionId, item.id, i)}
                    onDelete={() => editCtx?.deleteAdditionalInfoLine(sectionId, item.id, i)}
                  />
                ))}
              </ul>
            </CanvasItemWrapper>
          ))}
        </div>
      );
    };

    const renderCustom = (
      content: { custom: { title: string; content: string } },
      sectionId: string
    ) => {
      if (!content.custom?.content && !isEditable) return null;

      const rawLines = (content.custom?.content ?? "").split("\n");
      const lines = isEditable
        ? rawLines.map((line, rawIndex) => ({ line, rawIndex }))
        : rawLines
            .map((line, rawIndex) => ({ line: line.trim(), rawIndex }))
            .filter(({ line }) => Boolean(line));

      return (
        <div>
          <ul
            style={{
              margin: "0 0 0 18px",
              padding: 0,
              listStyleType: "disc",
            }}
          >
            {lines.map(({ line, rawIndex }) => (
              <CanvasBulletItem
                key={rawIndex}
                value={line}
                focusKey={`custom:${sectionId}:${rawIndex}`}
                placeholder="Write custom section content..."
                style={{
                  marginBottom: "4px",
                  fontSize: `${layout.fontSize.body}pt`,
                  lineHeight: layout.lineHeight,
                }}
                onCommit={(val) => editCtx?.updateCustomSectionItem(sectionId, rawIndex, val)}
                onAddBelow={() => editCtx?.insertCustomSectionLine(sectionId, rawIndex)}
                onDelete={() => editCtx?.deleteCustomSectionLine(sectionId, rawIndex)}
              />
            ))}
          </ul>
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
        className={`academic-template resume-preview ${className}`}
        style={containerStyles}
      >
        {!hideHeader && (
          <CanvasHeaderWrapper personalInfo={resume.personalInfo} style={headerStyles}>
            <InlineEditableText
              as="h1"
              style={nameStyles}
              value={resume.personalInfo?.fullName || ""}
              displayValue={resume.personalInfo?.fullName || "FIRSTNAME LASTNAME"}
              placeholder="FIRSTNAME LASTNAME"
              fieldLabel="Full name"
              onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
            />
            {renderContactInfo()}
          </CanvasHeaderWrapper>
        )}

        {enabledSections.map((section) => {
          const content = renderSectionContent(section);
          if (!content) return null;

          return (
            <CanvasSectionWrapper
              key={section.id}
              section={section}
              visibleItemIds={getSectionVisibleItemIds(section)}
              style={{ pageBreakInside: "auto" }}
            >
              {!section.hideTitle && (
                <InlineEditableText
                  as="h2"
                  style={sectionHeaderStyles}
                  value={section.title}
                  fieldLabel="Section title"
                  onCommit={(val) => editCtx?.updateSectionTitle(section.id, val)}
                />
              )}
              {content}
            </CanvasSectionWrapper>
          );
        })}

        {enabledSections.length === 0 && (
          <CanvasEmptyResumeCTA fallbackColor="#666666" />
        )}
      </div>
    );
  }
);

AcademicTemplate.displayName = "AcademicTemplate";

export default AcademicTemplate;
