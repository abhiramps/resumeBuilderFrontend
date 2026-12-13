/**
 * Templates Components Export Index
 * 
 * Centralized exports for all template-related components
 */

export { TemplateBase, templateUtils } from "./TemplateBase";
export type { TemplateBaseProps } from "./TemplateBase";

//Add new templates here
// Template components
export { ClassicTemplate } from "./ClassicTemplate";
export { ModernTemplate } from "./ModernTemplate";
export { MinimalTemplate } from "./MinimalTemplate";
export { ProfessionalTemplate } from "./ProfessionalTemplate";
export { ProfessionalSample1Template } from "./ProfessionalSample1Template";
export { AcademicTemplate } from "./AcademicTemplate";
export { DynamicTemplateRenderer } from "./DynamicTemplateRenderer";
export type { DynamicTemplateRendererProps } from "./DynamicTemplateRenderer";
export { TemplateThumbnail } from "./TemplateThumbnail";


// Template configurations and types
export { TEMPLATE_CONFIGS, FALLBACK_API_TEMPLATES } from "../../types/template.types";
export type { TemplateConfig, TemplateBlueprint, ApiResumeTemplate } from "../../types/template.types";

// Re-export template helpers for convenience
export { templateHelpers } from "../../utils/templateHelpers";