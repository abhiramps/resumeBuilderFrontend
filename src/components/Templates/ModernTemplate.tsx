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
 * Modern Template Component
 *
 * Clean, contemporary resume template with visual accents.
 * ATS Compliance: 92/100
 */
export const ModernTemplate = forwardRef<HTMLDivElement, TemplateBaseProps>(
  (props, ref) => {
    const { resume, layout, className = "", printMode = false, hideHeader = false } = props;
    const editCtx = useCanvasEdit();
    const isEditable = Boolean(editCtx?.enabled);

    const enabledSections = resume.sections
      .filter((section) => section.enabled)
      .sort((a, b) => a.order - b.order);

    const accentColor = layout.colors?.primary || "#3b82f6";
    const secondaryColor = layout.colors?.secondary || "#6b7280";
    const textColor = layout.colors?.text || "#1f2937";

    const containerStyles: React.CSSProperties = {
      fontFamily: layout.fontFamily || "Arial, Helvetica, sans-serif",
      fontSize: `${layout.fontSize.body}pt`,
      lineHeight: layout.lineHeight,
      color: textColor,
      backgroundColor: "white",
      width: "100%",
      maxWidth: printMode ? "none" : "8.5in",
      minHeight: "auto",
      padding: printMode
        ? 0
        : `${layout.pageMargins.top}in ${layout.pageMargins.right}in ${layout.pageMargins.bottom}in ${layout.pageMargins.left}in`,
      boxShadow: printMode ? "none" : "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
    };

    const headerStyles: React.CSSProperties = {
      borderLeft: `4px solid ${accentColor}`,
      paddingLeft: "16px",
      marginBottom: `${layout.sectionSpacing + 8}px`,
    };

    const nameStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.name}pt`,
      fontWeight: "bold",
      color: accentColor,
      marginBottom: "4px",
      lineHeight: 1.2,
    };

    const titleStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.title}pt`,
      color: secondaryColor,
      marginBottom: "8px",
      fontWeight: 500,
    };

    const contactStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.body - 1}pt`,
      color: secondaryColor,
      display: "flex",
      flexWrap: "wrap",
      gap: "16px",
    };

    const sectionHeaderStyles: React.CSSProperties = {
      fontSize: `${layout.fontSize.sectionHeader}pt`,
      fontWeight: "bold",
      color: accentColor,
      borderBottom: `2px solid ${accentColor}`,
      paddingBottom: "6px",
      marginBottom: "14px",
      marginTop: `${layout.sectionSpacing}px`,
      letterSpacing: "0.5px",
    };

    const linkStyles: React.CSSProperties = {
      textDecoration: "none",
    };

    const renderContactInfo = () => {
      const contactItems: JSX.Element[] = [];
      const info = resume.personalInfo;

      const pushContact = (key: keyof typeof info, label: string, el: JSX.Element) => {
        if (!info?.[key] && !editCtx?.isFieldRevealed(`header:${key}`)) return;
        contactItems.push(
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

      pushContact(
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
      pushContact(
        "phone",
        "phone",
        <InlineEditableText
          as="span"
          value={info?.phone || ""}
          displayValue={info?.phone ? templateHelpers.phone.format(info.phone) : ""}
          placeholder="Phone number"
          focusKey="header:phone"
          fieldLabel="Phone"
          onCommit={(val) => editCtx?.updatePersonalInfoField("phone", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:phone")}
        />
      );
      pushContact(
        "location",
        "location",
        <InlineEditableText
          as="span"
          value={info?.location || ""}
          placeholder="City, Country"
          focusKey="header:location"
          fieldLabel="Location"
          onCommit={(val) => editCtx?.updatePersonalInfoField("location", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:location")}
        />
      );
      pushContact(
        "linkedin",
        "LinkedIn",
        <InlineEditableText
          as="a"
          href={info?.linkedin || ""}
          style={linkStyles}
          value={info?.linkedin || ""}
          displayValue={info?.linkedin ? templateHelpers.url.formatForDisplay(info.linkedin) : ""}
          placeholder="linkedin.com/in/username"
          focusKey="header:linkedin"
          fieldLabel="LinkedIn"
          onCommit={(val) => editCtx?.updatePersonalInfoField("linkedin", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:linkedin")}
        />
      );
      pushContact(
        "github",
        "GitHub",
        <InlineEditableText
          as="a"
          href={info?.github || ""}
          style={linkStyles}
          value={info?.github || ""}
          displayValue={info?.github ? templateHelpers.url.formatForDisplay(info.github) : ""}
          placeholder="github.com/username"
          focusKey="header:github"
          fieldLabel="GitHub"
          onCommit={(val) => editCtx?.updatePersonalInfoField("github", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:github")}
        />
      );
      pushContact(
        "portfolio",
        "Portfolio",
        <InlineEditableText
          as="a"
          href={info?.portfolio || ""}
          style={linkStyles}
          value={info?.portfolio || ""}
          displayValue={info?.portfolio ? templateHelpers.url.formatForDisplay(info.portfolio) : ""}
          placeholder="yourportfolio.com"
          focusKey="header:portfolio"
          fieldLabel="Portfolio"
          onCommit={(val) => editCtx?.updatePersonalInfoField("portfolio", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:portfolio")}
        />
      );
      pushContact(
        "website",
        "Website",
        <InlineEditableText
          as="a"
          href={info?.website || ""}
          style={linkStyles}
          value={info?.website || ""}
          displayValue={info?.website ? templateHelpers.url.formatForDisplay(info.website) : ""}
          placeholder="yourwebsite.com"
          focusKey="header:website"
          fieldLabel="Website"
          onCommit={(val) => editCtx?.updatePersonalInfoField("website", val)}
          onBlurEmpty={() => editCtx?.hideRevealedField("header:website")}
        />
      );

      return contactItems.map((item, index) => (
        <React.Fragment key={item.key ?? index}>{item}</React.Fragment>
      ));
    };

    const renderSummary = (content: { summary: string }, sectionId: string) => {
      if (!content.summary && !isEditable) return null;

      return (
        <div
          style={{
            backgroundColor: "#f9fafb",
            padding: "12px 16px",
            borderRadius: "4px",
            borderLeft: `3px solid ${accentColor}`,
          }}
        >
          <InlineEditableText
            as="p"
            multiline
            value={content.summary || ""}
            placeholder="Write a concise professional summary..."
            focusKey={`summary:${sectionId}`}
            fieldLabel="Summary"
            onCommit={(val) => editCtx?.updateSummary(sectionId, val)}
            style={{
              margin: 0,
              fontSize: `${layout.fontSize.body}pt`,
              lineHeight: layout.lineHeight,
              color: textColor,
            }}
          />
        </div>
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
                  marginBottom: index < experiences.length - 1 ? "18px" : "0",
                  pageBreakInside: "auto",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "6px",
                    gap: "12px",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <InlineEditableText
                      as="h3"
                      value={exp.jobTitle || ""}
                      displayValue={exp.jobTitle || "Job Title"}
                      placeholder="Job Title"
                      focusKey={`exp:${exp.id}:jobTitle`}
                      fieldLabel="Job title"
                      onCommit={(val) =>
                        editCtx?.updateExperienceField(sectionId, exp.id, "jobTitle", val)
                      }
                      style={{
                        fontSize: `${layout.fontSize.body + 1}pt`,
                        fontWeight: "bold",
                        color: textColor,
                        margin: 0,
                        lineHeight: 1.3,
                      }}
                    />
                    <p
                      style={{
                        fontSize: `${layout.fontSize.body}pt`,
                        fontWeight: 600,
                        color: accentColor,
                        margin: "2px 0",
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
                        <span
                          style={{
                            fontWeight: "normal",
                            color: secondaryColor,
                            marginLeft: "8px",
                          }}
                        >
                          {"• "}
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
                          </CanvasRemovableBlock>
                        </span>
                      )}
                    </p>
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
                      fontSize: `${layout.fontSize.body - 1}pt`,
                      color: secondaryColor,
                      whiteSpace: "nowrap",
                      fontWeight: 500,
                    }}
                    onCommit={(dates) => editCtx?.updateExperienceDates(sectionId, exp.id, dates)}
                  />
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
                        margin: "6px 0",
                        fontSize: `${layout.fontSize.body}pt`,
                        color: textColor,
                      }}
                    />
                  </CanvasRemovableBlock>
                )}
                {exp.achievements && exp.achievements.length > 0 && (
                  <ul
                    style={{
                      margin: "6px 0 0 20px",
                      padding: 0,
                      listStyleType: "none",
                    }}
                  >
                    {exp.achievements.map((achievement, achIndex) => (
                      <CanvasBulletItem
                        key={achIndex}
                        value={achievement}
                        focusKey={`exp-bullet:${exp.id}:${achIndex}`}
                        style={{
                          marginBottom: "4px",
                          fontSize: `${layout.fontSize.body}pt`,
                          paddingLeft: "12px",
                        }}
                        marker={
                          <span
                            style={{
                              position: "absolute",
                              left: 0,
                              color: accentColor,
                              fontWeight: "bold",
                            }}
                          >
                            ▸
                          </span>
                        }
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
            const showLocation = Boolean(
              edu.location || editCtx?.isFieldRevealed(`edu:${edu.id}:location`)
            );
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
                  marginBottom: index < education.length - 1 ? "14px" : "0",
                  pageBreakInside: "auto",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "12px",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <InlineEditableText
                      as="h3"
                      value={edu.degree || ""}
                      displayValue={edu.degree || "Degree"}
                      placeholder="Degree"
                      focusKey={`edu:${edu.id}:degree`}
                      fieldLabel="Degree"
                      onCommit={(val) =>
                        editCtx?.updateEducationField(sectionId, edu.id, "degree", val)
                      }
                      style={{
                        fontSize: `${layout.fontSize.body + 1}pt`,
                        fontWeight: "bold",
                        color: textColor,
                        margin: 0,
                        lineHeight: 1.3,
                      }}
                    />
                    <p
                      style={{
                        fontSize: `${layout.fontSize.body}pt`,
                        color: accentColor,
                        fontWeight: 600,
                        margin: "2px 0",
                      }}
                    >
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
                      {showLocation && (
                        <span
                          style={{
                            fontWeight: "normal",
                            color: secondaryColor,
                            marginLeft: "8px",
                          }}
                        >
                          {"• "}
                          <CanvasRemovableBlock
                            inline
                            removeLabel="Remove location"
                            onRemove={() =>
                              editCtx?.updateEducationField(
                                sectionId,
                                edu.id,
                                "location",
                                "",
                                "Removed location"
                              )
                            }
                          >
                            <InlineEditableText
                              as="span"
                              value={edu.location || ""}
                              placeholder="Location"
                              focusKey={`edu:${edu.id}:location`}
                              fieldLabel="Location"
                              onCommit={(val) =>
                                editCtx?.updateEducationField(sectionId, edu.id, "location", val)
                              }
                              onBlurEmpty={() => editCtx?.hideRevealedField(`edu:${edu.id}:location`)}
                            />
                          </CanvasRemovableBlock>
                        </span>
                      )}
                    </p>
                    {showGpa && (
                      <CanvasRemovableBlock
                        removeLabel="Remove GPA"
                        onRemove={() =>
                          editCtx?.updateEducationField(sectionId, edu.id, "gpa", "", "Removed GPA")
                        }
                      >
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
                            value={edu.gpa || ""}
                            placeholder="3.8/4.0"
                            focusKey={`edu:${edu.id}:gpa`}
                            fieldLabel="GPA"
                            onCommit={(val) =>
                              editCtx?.updateEducationField(sectionId, edu.id, "gpa", val)
                            }
                            onBlurEmpty={() => editCtx?.hideRevealedField(`edu:${edu.id}:gpa`)}
                          />
                        </p>
                      </CanvasRemovableBlock>
                    )}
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
                          as="p"
                          tags={edu.coursework || []}
                          prefix={<strong>Coursework: </strong>}
                          addLabel="Course"
                          style={{
                            fontSize: `${layout.fontSize.body - 1}pt`,
                            color: secondaryColor,
                            margin: "4px 0 0 0",
                          }}
                          onCommit={(next) =>
                            editCtx?.updateEducationField(sectionId, edu.id, "coursework", next)
                          }
                        />
                      </CanvasRemovableBlock>
                    )}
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
                      fontSize: `${layout.fontSize.body - 1}pt`,
                      color: secondaryColor,
                      whiteSpace: "nowrap",
                      fontWeight: 500,
                    }}
                    onCommit={(dates) =>
                      editCtx?.updateEducationDates(sectionId, edu.id, {
                        startDate: dates.startDate,
                        endDate: dates.endDate,
                      })
                    }
                  />
                </div>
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
          displayMode="modern-grid"
          primaryColor={accentColor}
          textColor={textColor}
          bodySize={layout.fontSize.body}
          lineHeight={1.6}
          separator=" • "
        />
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
          {certifications.map((cert, index) => {
            const showCredId = Boolean(
              cert.credentialId || editCtx?.isFieldRevealed(`cert:${cert.id}:credentialId`)
            );
            const dateDisplay = cert.issueDate
              ? `${templateHelpers.date.formatDate(cert.issueDate)}${
                  cert.expiryDate
                    ? ` · Exp: ${templateHelpers.date.formatDate(cert.expiryDate)}`
                    : ""
                }`
              : "";
            return (
              <CanvasItemWrapper
                key={cert.id || index}
                sectionId={sectionId}
                itemId={cert.id}
                itemLabel={cert.name || "certification"}
                addNextLabel="Add certification"
                optionalFields={buildCertificationOptionalFields(editCtx, sectionId, cert)}
                style={{
                  marginBottom: index < certifications.length - 1 ? "14px" : "0",
                  pageBreakInside: "auto",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "12px",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <InlineEditableText
                      as="h3"
                      value={cert.name || ""}
                      displayValue={cert.name || "Certification Name"}
                      placeholder="Certification Name"
                      focusKey={`cert:${cert.id}:name`}
                      fieldLabel="Certification"
                      onCommit={(val) =>
                        editCtx?.updateCertificationField(sectionId, cert.id, "name", val)
                      }
                      style={{
                        fontSize: `${layout.fontSize.body + 1}pt`,
                        fontWeight: "bold",
                        color: textColor,
                        margin: 0,
                        lineHeight: 1.3,
                      }}
                    />
                    <InlineEditableText
                      as="p"
                      value={cert.issuer || ""}
                      displayValue={cert.issuer || "Issuing Organization"}
                      placeholder="Issuing Organization"
                      fieldLabel="Issuer"
                      onCommit={(val) =>
                        editCtx?.updateCertificationField(sectionId, cert.id, "issuer", val)
                      }
                      style={{
                        fontSize: `${layout.fontSize.body}pt`,
                        color: accentColor,
                        fontWeight: 600,
                        margin: "2px 0",
                      }}
                    />
                    {showCredId && (
                      <CanvasRemovableBlock
                        removeLabel="Remove credential ID"
                        onRemove={() =>
                          editCtx?.updateCertificationField(
                            sectionId,
                            cert.id,
                            "credentialId",
                            "",
                            "Removed credential ID"
                          )
                        }
                      >
                        <p
                          style={{
                            fontSize: `${layout.fontSize.body - 1}pt`,
                            color: secondaryColor,
                            margin: "2px 0",
                          }}
                        >
                          {"ID: "}
                          <InlineEditableText
                            as="span"
                            value={cert.credentialId || ""}
                            placeholder="Credential ID"
                            focusKey={`cert:${cert.id}:credentialId`}
                            fieldLabel="Credential ID"
                            onCommit={(val) =>
                              editCtx?.updateCertificationField(
                                sectionId,
                                cert.id,
                                "credentialId",
                                val
                              )
                            }
                            onBlurEmpty={() =>
                              editCtx?.hideRevealedField(`cert:${cert.id}:credentialId`)
                            }
                          />
                        </p>
                      </CanvasRemovableBlock>
                    )}
                  </div>
                  <InlineEditableDateRange
                    startDate={cert.issueDate}
                    endDate={cert.expiryDate}
                    startLabel="Issue date"
                    endLabel="Expiry date (optional)"
                    displayText={dateDisplay}
                    displayNode={
                      cert.issueDate ? (
                        <>
                          <span
                            style={{
                              fontSize: `${layout.fontSize.body - 1}pt`,
                              color: secondaryColor,
                              whiteSpace: "nowrap",
                              fontWeight: 500,
                            }}
                          >
                            {templateHelpers.date.formatDate(cert.issueDate)}
                          </span>
                          {cert.expiryDate && (
                            <div
                              style={{
                                fontSize: `${layout.fontSize.body - 1}pt`,
                                color: secondaryColor,
                                whiteSpace: "nowrap",
                              }}
                            >
                              Exp: {templateHelpers.date.formatDate(cert.expiryDate)}
                            </div>
                          )}
                        </>
                      ) : undefined
                    }
                    placeholder="Add date"
                    style={{
                      textAlign: "right",
                      marginLeft: "12px",
                      fontSize: `${layout.fontSize.body - 1}pt`,
                      color: secondaryColor,
                      whiteSpace: "nowrap",
                      fontWeight: 500,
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
          {projects.map((project, index) => {
            const showDescription = Boolean(
              project.description || editCtx?.isFieldRevealed(`proj:${project.id}:description`)
            );
            const showTech = Boolean(
              (project.techStack && project.techStack.length > 0) ||
                editCtx?.isFieldRevealed(`proj:${project.id}:techStack`)
            );
            const showUrl = Boolean(
              project.url || editCtx?.isFieldRevealed(`proj:${project.id}:url`)
            );
            return (
              <CanvasItemWrapper
                key={project.id || index}
                sectionId={sectionId}
                itemId={project.id}
                itemLabel={project.name || "project"}
                addNextLabel="Add project"
                optionalFields={buildProjectOptionalFields(editCtx, sectionId, project)}
                style={{
                  marginBottom: index < projects.length - 1 ? "18px" : "0",
                  pageBreakInside: "auto",
                  backgroundColor: "#f9fafb",
                  padding: "12px",
                  borderRadius: "4px",
                  borderLeft: `3px solid ${accentColor}`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "6px",
                    gap: "12px",
                  }}
                >
                  <InlineEditableText
                    as="h3"
                    value={project.name || ""}
                    displayValue={project.name || "Project Name"}
                    placeholder="Project Name"
                    focusKey={`proj:${project.id}:name`}
                    fieldLabel="Project name"
                    onCommit={(val) =>
                      editCtx?.updateProjectField(sectionId, project.id, "name", val)
                    }
                    style={{
                      fontSize: `${layout.fontSize.body + 1}pt`,
                      fontWeight: "bold",
                      color: textColor,
                      margin: 0,
                      lineHeight: 1.3,
                      flex: 1,
                    }}
                  />
                  <InlineEditableDateRange
                    as="span"
                    startDate={project.startDate}
                    endDate={project.endDate}
                    current={project.current}
                    showCurrentToggle
                    currentLabel="Ongoing (Present)"
                    displayText={templateHelpers.date.formatDateRange(
                      project.startDate || "",
                      project.endDate || "",
                      project.current
                    )}
                    style={{
                      fontSize: `${layout.fontSize.body - 1}pt`,
                      color: secondaryColor,
                      whiteSpace: "nowrap",
                      fontWeight: 500,
                    }}
                    onCommit={(dates) => editCtx?.updateProjectDates(sectionId, project.id, dates)}
                  />
                </div>
                {showTech && (
                  <CanvasRemovableBlock
                    removeLabel="Remove tech stack"
                    onRemove={() =>
                      editCtx?.updateProjectField(
                        sectionId,
                        project.id,
                        "techStack",
                        [],
                        "Removed tech stack"
                      )
                    }
                  >
                    <InlineEditableTagList
                      tags={project.techStack || []}
                      separator=" • "
                      addLabel="Tech"
                      style={{
                        fontSize: `${layout.fontSize.body - 1}pt`,
                        color: accentColor,
                        fontWeight: 600,
                        margin: "4px 0",
                      }}
                      onCommit={(next) =>
                        editCtx?.updateProjectField(sectionId, project.id, "techStack", next)
                      }
                    />
                  </CanvasRemovableBlock>
                )}
                {showDescription && (
                  <CanvasRemovableBlock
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
                      as="p"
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
                      style={{
                        margin: "6px 0 0 0",
                        fontSize: `${layout.fontSize.body}pt`,
                        color: textColor,
                        lineHeight: layout.lineHeight,
                      }}
                    />
                  </CanvasRemovableBlock>
                )}
                {project.achievements && project.achievements.length > 0 && (
                  <ul
                    style={{
                      margin: "6px 0 0 20px",
                      padding: 0,
                      listStyleType: "none",
                    }}
                  >
                    {project.achievements.map((achievement, achIndex) => (
                      <CanvasBulletItem
                        key={achIndex}
                        value={achievement}
                        focusKey={`proj-bullet:${project.id}:${achIndex}`}
                        style={{
                          marginBottom: "4px",
                          fontSize: `${layout.fontSize.body}pt`,
                          paddingLeft: "12px",
                        }}
                        marker={
                          <span
                            style={{
                              position: "absolute",
                              left: 0,
                              color: accentColor,
                              fontWeight: "bold",
                            }}
                          >
                            ▸
                          </span>
                        }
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
                    <p
                      style={{
                        margin: "6px 0 0 0",
                        fontSize: `${layout.fontSize.body - 1}pt`,
                      }}
                    >
                      <InlineEditableText
                        as="a"
                        href={project.url || ""}
                        style={linkStyles}
                        value={project.url || ""}
                        displayValue={
                          project.url ? templateHelpers.url.formatForDisplay(project.url) : ""
                        }
                        placeholder="https://project-url.com"
                        focusKey={`proj:${project.id}:url`}
                        fieldLabel="Project URL"
                        onCommit={(val) =>
                          editCtx?.updateProjectField(sectionId, project.id, "url", val)
                        }
                        onBlurEmpty={() => editCtx?.hideRevealedField(`proj:${project.id}:url`)}
                      />
                    </p>
                  </CanvasRemovableBlock>
                )}
              </CanvasItemWrapper>
            );
          })}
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
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: "12px",
          }}
        >
          {items.map((item, index) => (
            <CanvasItemWrapper
              key={item.id || index}
              sectionId={sectionId}
              itemId={item.id}
              itemLabel={item.title || "item"}
              addNextLabel="Add item"
              optionalFields={buildAdditionalInfoOptionalFields(editCtx, sectionId, item)}
              style={{
                marginBottom: "8px",
                pageBreakInside: "auto",
              }}
            >
              <InlineEditableText
                as="h3"
                value={item.title}
                placeholder="Category"
                focusKey={`addinfo:${item.id}:title`}
                fieldLabel="Category"
                onCommit={(val) =>
                  editCtx?.updateAdditionalInfoField(sectionId, item.id, "title", val)
                }
                style={{
                  fontSize: `${layout.fontSize.body}pt`,
                  fontWeight: "bold",
                  color: accentColor,
                  margin: "0 0 4px 0",
                  lineHeight: 1.3,
                }}
              />
              <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
                {(item.content || []).map((line, i) => (
                  <CanvasBulletItem
                    key={i}
                    value={line}
                    focusKey={`addinfo-line:${item.id}:${i}`}
                    style={{
                      fontSize: `${layout.fontSize.body}pt`,
                      color: textColor,
                      marginBottom: "2px",
                      whiteSpace: "pre-wrap",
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

      const textStyle: React.CSSProperties = {
        margin: 0,
        whiteSpace: "pre-wrap",
        fontSize: `${layout.fontSize.body}pt`,
        lineHeight: layout.lineHeight,
        color: textColor,
      };

      if (!isEditable) {
        return (
          <div>
            <p style={textStyle}>{content.custom.content}</p>
          </div>
        );
      }

      const lines = (content.custom?.content ?? "").split("\n");
      return (
        <div>
          {lines.map((line, lineIndex) => (
            <CanvasBulletItem
              key={lineIndex}
              as="div"
              value={line}
              focusKey={`custom:${sectionId}:${lineIndex}`}
              placeholder="Write custom section content..."
              style={{ ...textStyle, minHeight: "1em", marginBottom: "2px" }}
              onCommit={(val) => editCtx?.updateCustomSectionItem(sectionId, lineIndex, val)}
              onAddBelow={() => editCtx?.insertCustomSectionLine(sectionId, lineIndex)}
              onDelete={() => editCtx?.deleteCustomSectionLine(sectionId, lineIndex)}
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

    const showTitle = Boolean(
      resume.personalInfo?.title || editCtx?.isFieldRevealed("header:title")
    );

    return (
      <div
        ref={ref}
        className={`modern-template resume-preview ${className}`}
        style={containerStyles}
      >
        {!hideHeader && (
          <CanvasHeaderWrapper personalInfo={resume.personalInfo} style={headerStyles}>
            <InlineEditableText
              as="h1"
              style={nameStyles}
              value={resume.personalInfo?.fullName || ""}
              displayValue={resume.personalInfo?.fullName || "Your Name"}
              placeholder="Your Name"
              fieldLabel="Full name"
              onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
            />

            {showTitle && (
              <CanvasRemovableBlock
                removeLabel="Remove professional title"
                onRemove={() =>
                  editCtx?.removePersonalInfoField("title", "professional title")
                }
              >
                <InlineEditableText
                  as="p"
                  style={titleStyles}
                  value={resume.personalInfo?.title || ""}
                  placeholder="Professional Title"
                  focusKey="header:title"
                  fieldLabel="Professional title"
                  onCommit={(val) => editCtx?.updatePersonalInfoField("title", val)}
                  onBlurEmpty={() => editCtx?.hideRevealedField("header:title")}
                />
              </CanvasRemovableBlock>
            )}

            <div style={contactStyles}>{renderContactInfo()}</div>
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
          <CanvasEmptyResumeCTA fallbackColor={secondaryColor} />
        )}
      </div>
    );
  }
);

ModernTemplate.displayName = "ModernTemplate";

export default ModernTemplate;
