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
 * Academic Template Component
 *
 * Professional academic-style resume template inspired by LaTeX resume.cls
 * Features:
 * - Clean, traditional academic layout
 * - Centered header with name and contact info
 * - Section headers with underlines
 * - Table-based skills layout
 * - Optimized for single-page resumes
 * - Professional typography matching LaTeX output
 *
 * ATS Compliance: 100/100
 * Best For: Academic positions, research roles, FAANG applications
 */
export const AcademicTemplate = forwardRef<HTMLDivElement, TemplateBaseProps>(
    (props, ref) => {
        const { resume, layout, className = "", printMode = false, hideHeader = false } = props;
        const editCtx = useCanvasEdit();
        const enabledSections = resume.sections
            .filter((section) => section.enabled)
            .sort((a, b) => a.order - b.order);

        // LaTeX-inspired colors
        const primaryColor = layout.colors?.primary || "#000000";
        const textColor = layout.colors?.text || "#000000";

        const containerStyles: React.CSSProperties = {
            fontFamily: layout.fontFamily || "Times New Roman, serif",
            fontSize: `${layout.fontSize.body}pt`,
            lineHeight: layout.lineHeight,
            color: textColor,
            backgroundColor: "white",
            width: printMode ? "100%" : "100%",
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
            // color: linkColor,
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
            const line1Parts: JSX.Element[] = [];
            const line2Parts: JSX.Element[] = [];

            // First line: phone and location
            if (resume.personalInfo?.phone) {
                line1Parts.push(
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
                line1Parts.push(
                    <InlineEditableText
                        key="location"
                        as="span"
                        value={resume.personalInfo.location}
                        placeholder="Location"
                        onCommit={(val) => editCtx?.updatePersonalInfoField("location", val)}
                    />
                );
            }

            // Second line: email, linkedin, portfolio, github (as links)
            if (resume.personalInfo?.email) {
                line2Parts.push(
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
            if (resume.personalInfo?.linkedin) {
                line2Parts.push(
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
            if (resume.personalInfo?.portfolio) {
                line2Parts.push(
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
            if (resume.personalInfo?.github) {
                line2Parts.push(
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

            return (
                <>
                    {line1Parts.length > 0 && (
                        <div style={contactStyles}>
                            {line1Parts.map((part, i) => (
                                <React.Fragment key={i}>
                                    {i > 0 && " ⋄ "}
                                    {part}
                                </React.Fragment>
                            ))}
                        </div>
                    )}
                    {line2Parts.length > 0 && (
                        <div style={contactStyles}>
                            {line2Parts.map((part, i) => (
                                <React.Fragment key={i}>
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
            if (!content.summary) return null;

            return (
                <InlineEditableText
                    as="div"
                    multiline
                    style={{
                        fontSize: `${layout.fontSize.body}pt`,
                        lineHeight: layout.lineHeight,
                        marginBottom: "4px",
                    }}
                    value={content.summary}
                    placeholder="Professional summary..."
                    onCommit={(val) => editCtx?.updateSummary(sectionId, val)}
                />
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
                                marginBottom: index < content.education.length - 1 ? "10px" : "0",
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
                                    <InlineEditableText
                                        as="span"
                                        style={{ fontSize: `${layout.fontSize.body}pt`, fontWeight: "bold" }}
                                        value={edu.degree || ""}
                                        displayValue={edu.degree || "Degree"}
                                        placeholder="Degree"
                                        onCommit={(val) => editCtx?.updateEducationField(sectionId, edu.id, "degree", val)}
                                    />
                                    <span style={{ fontSize: `${layout.fontSize.body}pt` }}>
                                        {", "}
                                        <InlineEditableText
                                            as="span"
                                            value={edu.institution || ""}
                                            displayValue={edu.institution || "Institution"}
                                            placeholder="Institution"
                                            onCommit={(val) => editCtx?.updateEducationField(sectionId, edu.id, "institution", val)}
                                        />
                                    </span>
                                </div>
                                <span
                                    style={{
                                        fontSize: `${layout.fontSize.body}pt`,
                                        whiteSpace: "nowrap",
                                        marginLeft: "12px",
                                        cursor: editCtx?.enabled ? "pointer" : undefined,
                                    }}
                                    title={editCtx?.enabled ? "Click to edit dates in sidebar" : undefined}
                                    onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                                >
                                    {templateHelpers.date.formatDateRange(
                                        edu.startDate || "",
                                        edu.endDate || ""
                                    )}
                                </span>
                            </div>
                            {edu.coursework && edu.coursework.length > 0 && (
                                <div style={{ fontSize: `${layout.fontSize.body}pt`, marginTop: "2px" }}>
                                    Relevant Coursework: {edu.coursework.join(", ")}.
                                </div>
                            )}
                            {edu.gpa && (
                                <div style={{ fontSize: `${layout.fontSize.body}pt`, marginTop: "2px" }}>
                                    GPA:{" "}
                                    <InlineEditableText
                                        as="span"
                                        value={edu.gpa}
                                        placeholder="GPA"
                                        onCommit={(val) => editCtx?.updateEducationField(sectionId, edu.id, "gpa", val)}
                                    />
                                </div>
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
                    style={{
                        marginLeft: "0",
                        cursor: editCtx?.enabled ? "pointer" : undefined,
                    }}
                    title={editCtx?.enabled ? "Click to edit skills in sidebar" : undefined}
                    onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                >
                    <table style={{ width: "100%", borderCollapse: "collapse", borderSpacing: 0 }}>
                        <tbody>
                            {Object.entries(skillsByCategory).map(([categoryName, skillNames]) => (
                                <tr key={categoryName}>
                                    <td
                                        style={{
                                            fontSize: `${layout.fontSize.body}pt`,
                                            fontWeight: "bold",
                                            paddingRight: "48px",
                                            verticalAlign: "top",
                                            paddingBottom: "2px",
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        {categoryName}
                                    </td>
                                    <td
                                        style={{
                                            fontSize: `${layout.fontSize.body}pt`,
                                            paddingBottom: "2px",
                                        }}
                                    >
                                        {skillNames.join(", ")}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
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
                            style={{
                                marginBottom: index < content.experiences.length - 1 ? "12px" : "0",
                                pageBreakInside: "auto",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "baseline",
                                    marginBottom: "1px",
                                }}
                            >
                                <div>
                                    <InlineEditableText
                                        as="span"
                                        style={{ fontSize: `${layout.fontSize.body}pt`, fontWeight: "bold" }}
                                        value={exp.jobTitle || ""}
                                        displayValue={exp.jobTitle || "Job Title"}
                                        placeholder="Job Title"
                                        onCommit={(val) => editCtx?.updateExperienceField(sectionId, exp.id, "jobTitle", val)}
                                    />
                                </div>
                                <span
                                    style={{
                                        fontSize: `${layout.fontSize.body}pt`,
                                        whiteSpace: "nowrap",
                                        marginLeft: "12px",
                                        cursor: editCtx?.enabled ? "pointer" : undefined,
                                    }}
                                    title={editCtx?.enabled ? "Click to edit dates in sidebar" : undefined}
                                    onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                                >
                                    {templateHelpers.date.formatDateRange(
                                        exp.startDate || "",
                                        exp.endDate || "",
                                        exp.current
                                    )}
                                </span>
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
                                    onCommit={(val) => editCtx?.updateExperienceField(sectionId, exp.id, "company", val)}
                                />
                                {exp.location && (
                                    <span style={{ marginLeft: "0", fontStyle: "italic" }}>
                                        {" "}
                                        <em>
                                            <InlineEditableText
                                                as="span"
                                                value={exp.location}
                                                placeholder="Location"
                                                onCommit={(val) => editCtx?.updateExperienceField(sectionId, exp.id, "location", val)}
                                            />
                                        </em>
                                    </span>
                                )}
                            </div>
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
                                            style={{
                                                marginBottom: "2px",
                                                fontSize: `${layout.fontSize.body}pt`,
                                                lineHeight: layout.lineHeight,
                                            }}
                                            value={achievement}
                                            onCommit={(val) =>
                                                editCtx?.updateExperienceBullet(sectionId, exp.id, achIndex, val)
                                            }
                                        />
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
                    <ul
                        style={{
                            margin: "0 0 0 18px",
                            padding: 0,
                            listStyleType: "disc",
                        }}
                    >
                        {content.projects.map((project, index) => (
                            <li
                                key={project.id || index}
                                style={{
                                    marginBottom: index < content.projects.length - 1 ? "6px" : "0",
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
                                        onCommit={(val) => editCtx?.updateProjectField(sectionId, project.id, "name", val)}
                                    />
                                    .
                                </strong>{" "}
                                {project.description && (
                                    <InlineEditableText
                                        as="span"
                                        multiline
                                        value={project.description}
                                        placeholder="Project description..."
                                        onCommit={(val) => editCtx?.updateProjectField(sectionId, project.id, "description", val)}
                                    />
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
                                            <InlineEditableText
                                                key={achIndex}
                                                as="li"
                                                style={{
                                                    marginBottom: "1px",
                                                    fontSize: `${layout.fontSize.body}pt`,
                                                    lineHeight: layout.lineHeight,
                                                }}
                                                value={achievement}
                                                onCommit={(val) => {
                                                    const next = [...(project.achievements || [])];
                                                    next[achIndex] = val;
                                                    editCtx?.updateProjectField(sectionId, project.id, "achievements", next);
                                                }}
                                            />
                                        ))}
                                    </ul>
                                )}
                                {project.url && (
                                    <span>
                                        {" "}(
                                        <InlineEditableText
                                            as="a"
                                            href={project.url}
                                            style={linkStyles}
                                            value={project.url}
                                            displayValue="Try it here"
                                            placeholder="Project URL"
                                            onCommit={(val) => editCtx?.updateProjectField(sectionId, project.id, "url", val)}
                                        />
                                        )
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            );
        };

        const renderCertifications = (
            content: { certifications: Certification[] },
            sectionId: string
        ) => {
            if (!content.certifications || content.certifications.length === 0) return null;

            return (
                <div>
                    {content.certifications.map((cert, index) => (
                        <div
                            key={cert.id || index}
                            style={{
                                marginBottom: index < content.certifications.length - 1 ? "8px" : "0",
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
                                        style={{ fontSize: `${layout.fontSize.body}pt`, fontWeight: "bold" }}
                                        value={cert.name || ""}
                                        displayValue={cert.name || "Certification Name"}
                                        placeholder="Certification Name"
                                        onCommit={(val) => editCtx?.updateCertificationField(sectionId, cert.id, "name", val)}
                                    />
                                    <span style={{ fontSize: `${layout.fontSize.body}pt` }}>
                                        {", "}
                                        <InlineEditableText
                                            as="span"
                                            value={cert.issuer || ""}
                                            displayValue={cert.issuer || "Issuing Organization"}
                                            placeholder="Issuing Organization"
                                            onCommit={(val) => editCtx?.updateCertificationField(sectionId, cert.id, "issuer", val)}
                                        />
                                    </span>
                                </div>
                                <span
                                    style={{
                                        fontSize: `${layout.fontSize.body}pt`,
                                        whiteSpace: "nowrap",
                                        marginLeft: "12px",
                                        cursor: editCtx?.enabled ? "pointer" : undefined,
                                    }}
                                    title={editCtx?.enabled ? "Click to edit dates in sidebar" : undefined}
                                    onClick={() => editCtx?.enabled && editCtx.focusSection(sectionId)}
                                >
                                    {templateHelpers.date.formatDate(cert.issueDate || "")}
                                </span>
                            </div>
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
                            <InlineEditableText
                                as="h3"
                                style={{
                                    fontSize: `${layout.fontSize.body}pt`,
                                    fontWeight: "bold",
                                    color: layout.colors?.text || "#000",
                                    margin: "0 0 4px 0",
                                    textDecoration: "underline",
                                }}
                                value={item.title}
                                placeholder="Title"
                                onCommit={(val) => editCtx?.updateAdditionalInfoField(sectionId, item.id, "title", val)}
                            />
                            <ul style={{ margin: "0 0 0 16px", padding: 0, listStyle: "disc" }}>
                                {item.content.map((line, i) => (
                                    <InlineEditableText
                                        key={i}
                                        as="li"
                                        style={{
                                            fontSize: `${layout.fontSize.body}pt`,
                                            color: layout.colors?.text || "#000",
                                            marginBottom: "2px",
                                        }}
                                        value={line}
                                        onCommit={(val) => {
                                            const next = [...item.content];
                                            next[i] = val;
                                            editCtx?.updateAdditionalInfoField(sectionId, item.id, "content", next);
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

            // Split content by lines and preserve raw line index for accurate commits
            const lines = content.custom.content
                .split("\n")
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
                            <InlineEditableText
                                key={rawIndex}
                                as="li"
                                style={{
                                    marginBottom: "4px",
                                    fontSize: `${layout.fontSize.body}pt`,
                                    lineHeight: layout.lineHeight,
                                }}
                                value={line}
                                onCommit={(val) => editCtx?.updateCustomSectionItem(sectionId, rawIndex, val)}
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
                    return renderExperience(section.content as { experiences: WorkExperience[] }, section.id);
                case "education":
                    return renderEducation(section.content as { education: Education[] }, section.id);
                case "skills":
                    return renderSkills(section.content as { skills: Skill[] }, section.id);
                case "certifications":
                    return renderCertifications(section.content as { certifications: Certification[] }, section.id);
                case "projects":
                    return renderProjects(section.content as { projects: Project[] }, section.id);
                case "additional-info":
                    return renderAdditionalInfo(section.content as { additionalInfo: AdditionalInfoItem[] }, section.id);
                case "custom":
                    return renderCustom(section.content as { custom: { title: string; content: string } }, section.id);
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
                    <header style={headerStyles}>
                        <InlineEditableText
                            as="h1"
                            style={nameStyles}
                            value={resume.personalInfo?.fullName || ""}
                            displayValue={resume.personalInfo?.fullName || "FIRSTNAME LASTNAME"}
                            placeholder="FIRSTNAME LASTNAME"
                            onCommit={(val) => editCtx?.updatePersonalInfoField("fullName", val)}
                        />
                        {renderContactInfo()}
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
                            No sections enabled. Enable sections from the sidebar to see your resume content.
                        </p>
                    </div>
                )}
            </div>
        );
    }
);

AcademicTemplate.displayName = "AcademicTemplate";

export default AcademicTemplate;
