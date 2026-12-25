import type { CanvasEditContextValue } from '../../../contexts/CanvasEditContext';
import type {
  Certification,
  Education,
  Project,
  ResumeSection,
  WorkExperience,
  AdditionalInfoItem,
} from '../../../types/resume.types';
import type { OptionalFieldAction } from './CanvasItemWrapper';

export const getSectionVisibleItemIds = (section: ResumeSection): string[] | undefined => {
  const c = section.content as any;
  switch (section.type) {
    case 'experience':
      return (c?.experiences || []).map((i: any) => i.id);
    case 'education':
      return (c?.education || []).map((i: any) => i.id);
    case 'projects':
      return (c?.projects || []).map((i: any) => i.id);
    case 'certifications':
      return (c?.certifications || []).map((i: any) => i.id);
    case 'additional-info':
      return (c?.additionalInfo || []).map((i: any) => i.id);
    default:
      return undefined;
  }
};

export const buildExperienceOptionalFields = (
  editCtx: CanvasEditContextValue | null,
  sectionId: string,
  exp: WorkExperience
): OptionalFieldAction[] => {
  if (!editCtx?.enabled) return [];
  const actions: OptionalFieldAction[] = [];

  actions.push({
    key: 'bullet',
    label: 'Bullet point',
    onAdd: () =>
      editCtx.insertExperienceBullet(sectionId, exp.id, (exp.achievements?.length || 0) - 1),
  });

  if (!exp.description?.trim() && !editCtx.isFieldRevealed(`exp:${exp.id}:description`)) {
    actions.push({
      key: 'description',
      label: 'Role summary',
      onAdd: () => editCtx.revealField(`exp:${exp.id}:description`, `exp:${exp.id}:description`),
    });
  }

  if (!exp.location?.trim() && !editCtx.isFieldRevealed(`exp:${exp.id}:location`)) {
    actions.push({
      key: 'location',
      label: 'Location',
      onAdd: () => editCtx.revealField(`exp:${exp.id}:location`, `exp:${exp.id}:location`),
    });
  }

  return actions;
};

export const buildEducationOptionalFields = (
  editCtx: CanvasEditContextValue | null,
  sectionId: string,
  edu: Education
): OptionalFieldAction[] => {
  if (!editCtx?.enabled) return [];
  const actions: OptionalFieldAction[] = [];

  if (!edu.location?.trim() && !editCtx.isFieldRevealed(`edu:${edu.id}:location`)) {
    actions.push({
      key: 'location',
      label: 'Location',
      onAdd: () => editCtx.revealField(`edu:${edu.id}:location`, `edu:${edu.id}:location`),
    });
  }

  if (!edu.gpa?.trim() && !editCtx.isFieldRevealed(`edu:${edu.id}:gpa`)) {
    actions.push({
      key: 'gpa',
      label: 'GPA',
      onAdd: () => editCtx.revealField(`edu:${edu.id}:gpa`, `edu:${edu.id}:gpa`),
    });
  }

  if (
    (!edu.coursework || edu.coursework.length === 0) &&
    !editCtx.isFieldRevealed(`edu:${edu.id}:coursework`)
  ) {
    actions.push({
      key: 'coursework',
      label: 'Coursework',
      onAdd: () => {
        editCtx.revealField(`edu:${edu.id}:coursework`);
        editCtx.updateEducationField(sectionId, edu.id, 'coursework', ['Course name']);
      },
    });
  }

  return actions;
};

export const buildProjectOptionalFields = (
  editCtx: CanvasEditContextValue | null,
  sectionId: string,
  proj: Project
): OptionalFieldAction[] => {
  if (!editCtx?.enabled) return [];
  const actions: OptionalFieldAction[] = [];

  actions.push({
    key: 'bullet',
    label: 'Highlight bullet',
    onAdd: () =>
      editCtx.insertProjectBullet(sectionId, proj.id, (proj.achievements?.length || 0) - 1),
  });

  if (!proj.description?.trim() && !editCtx.isFieldRevealed(`proj:${proj.id}:description`)) {
    actions.push({
      key: 'description',
      label: 'Description',
      onAdd: () => editCtx.revealField(`proj:${proj.id}:description`, `proj:${proj.id}:description`),
    });
  }

  if (
    (!proj.techStack || proj.techStack.length === 0) &&
    !editCtx.isFieldRevealed(`proj:${proj.id}:techStack`)
  ) {
    actions.push({
      key: 'techStack',
      label: 'Tech stack',
      onAdd: () => {
        editCtx.revealField(`proj:${proj.id}:techStack`);
        editCtx.updateProjectField(sectionId, proj.id, 'techStack', ['React']);
      },
    });
  }

  if (!proj.url?.trim() && !editCtx.isFieldRevealed(`proj:${proj.id}:url`)) {
    actions.push({
      key: 'url',
      label: 'Project URL',
      onAdd: () => editCtx.revealField(`proj:${proj.id}:url`, `proj:${proj.id}:url`),
    });
  }

  return actions;
};

export const buildCertificationOptionalFields = (
  editCtx: CanvasEditContextValue | null,
  _sectionId: string,
  cert: Certification
): OptionalFieldAction[] => {
  if (!editCtx?.enabled) return [];
  const actions: OptionalFieldAction[] = [];

  if (!cert.credentialId?.trim() && !editCtx.isFieldRevealed(`cert:${cert.id}:credentialId`)) {
    actions.push({
      key: 'credentialId',
      label: 'Credential ID',
      onAdd: () =>
        editCtx.revealField(`cert:${cert.id}:credentialId`, `cert:${cert.id}:credentialId`),
    });
  }

  return actions;
};

export const buildAdditionalInfoOptionalFields = (
  editCtx: CanvasEditContextValue | null,
  sectionId: string,
  item: AdditionalInfoItem
): OptionalFieldAction[] => {
  if (!editCtx?.enabled) return [];
  return [
    {
      key: 'line',
      label: 'Detail line',
      onAdd: () =>
        editCtx.insertAdditionalInfoLine(sectionId, item.id, (item.content?.length || 0) - 1),
    },
  ];
};
