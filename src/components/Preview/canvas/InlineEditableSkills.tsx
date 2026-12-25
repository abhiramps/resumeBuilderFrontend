import React, { useState } from 'react';
import { ArrowUp, ArrowDown, Plus, Trash2, X } from 'lucide-react';
import {
  useCanvasEdit,
  resolveSkillCategoryDisplayName,
} from '../../../contexts/CanvasEditContext';
import { Skill } from '../../../types/resume.types';
import { InlineEditableText } from '../InlineEditableText';

export interface InlineEditableSkillsProps {
  sectionId: string;
  skills: Skill[];
  skillCategories?: Record<string, string>;
  /** Layout variant matching each template's EXACT original visual design */
  displayMode?: 'categorized' | 'grid' | 'modern-grid' | 'table' | 'pills' | 'inline';
  primaryColor: string;
  textColor?: string;
  bodySize?: number;
  lineHeight?: number;
  /** Separator between skills (defaults to ", "; Modern uses " • ") */
  separator?: string;
  /** Margin-bottom between category rows (px) */
  rowMarginBottom?: number;
  /** If true, the final category row has marginBottom: 0 (Classic / Minimal) */
  lastRowZeroMargin?: boolean;
  /** Optional left margin between category label and skills list (e.g. "8px" in Classic, "6px" in Minimal) */
  skillsMarginLeft?: string;
  /** Optional custom styles for category container / row / label / pill */
  containerStyle?: React.CSSProperties;
  rowStyle?: React.CSSProperties;
  categoryLabelStyle?: React.CSSProperties;
  pillStyle?: React.CSSProperties;
}

const InlineSkillAdder: React.FC<{
  placeholder?: string;
  onAdd: (names: string[]) => void;
}> = ({ placeholder = '+ Skill', onAdd }) => {
  const editCtx = useCanvasEdit();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const commit = () => {
    const parts = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      onAdd(parts);
    }
    setDraft('');
    setAdding(false);
    editCtx?.setEditingField(false, null);
  };

  if (!adding) {
    return (
      <button
        type="button"
        data-canvas-ui="true"
        contentEditable={false}
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          setAdding(true);
          editCtx?.setEditingField(true, 'Add skill');
        }}
        className="canvas-chrome-reset canvas-inline-chip-add print:hidden"
        title="Add skill"
      >
        <Plus className="w-2.5 h-2.5" />
        <span>{placeholder.replace(/^\+\s*/, '')}</span>
      </button>
    );
  }

  return (
    <input
      type="text"
      data-canvas-ui="true"
      value={draft}
      autoFocus
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          const parts = draft
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          if (parts.length > 0) {
            onAdd(parts);
            setDraft('');
          } else if (e.key === 'Enter') {
            setAdding(false);
            editCtx?.setEditingField(false, null);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setDraft('');
          setAdding(false);
          editCtx?.setEditingField(false, null);
        }
      }}
      placeholder="Type skill, Enter"
      className="canvas-chrome-reset canvas-inline-chip-input print:hidden"
    />
  );
};

/**
 * Full Canva-style inline Skills editor across all 6 layout variants while preserving
 * 100% pixel-identical layout to each original template at rest.
 */
export const InlineEditableSkills: React.FC<InlineEditableSkillsProps> = ({
  sectionId,
  skills,
  skillCategories,
  displayMode = 'categorized',
  primaryColor,
  textColor,
  bodySize = 10,
  lineHeight = 1.4,
  separator = ', ',
  rowMarginBottom = 3,
  lastRowZeroMargin = false,
  skillsMarginLeft,
  containerStyle,
  rowStyle,
  categoryLabelStyle,
  pillStyle,
}) => {
  const editCtx = useCanvasEdit();
  const isEditable = Boolean(editCtx?.enabled);

  if (!skills || skills.length === 0) {
    if (!isEditable) return null;
    return (
      <div
        data-canvas-ui="true"
        className="canvas-chrome-reset canvas-empty-section-box print:hidden"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            editCtx?.addSkillCategory(sectionId, 'Core Skills');
          }}
          className="canvas-add-item-pill"
        >
          <Plus className="w-3 h-3" />
          <span>Add skill category</span>
        </button>
      </div>
    );
  }

  const renderEditableSkillTokens = (
    catSkills: Skill[],
    rawCategoryKey: string,
    sep: string,
    categoryDisplay = rawCategoryKey,
    categoryIndex = 0,
    totalCategories = 1
  ) => (
    <>
      {catSkills.map((skill, sIdx) => (
        <React.Fragment key={skill.id}>
          {sIdx > 0 && <span>{sep}</span>}
          <span
            className="canvas-skill-token"
            onFocusCapture={() =>
              editCtx?.setSelectedTarget({
                sectionId,
                skillAction: {
                  sectionId,
                  categoryDisplay,
                  rawCategoryKey,
                  categoryIndex,
                  totalCategories,
                  skillId: skill.id,
                  skillName: skill.name,
                },
              })
            }
          >
            <InlineEditableText
              as="span"
              value={skill.name}
              focusKey={`skill:${skill.id}`}
              fieldLabel="Skill"
              placeholder="Skill"
              onCommit={(val) => editCtx?.updateSkillName(sectionId, skill.id, val)}
            />
            <button
              type="button"
              data-canvas-ui="true"
              contentEditable={false}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                editCtx?.deleteSkill(sectionId, skill.id);
              }}
              aria-label={`Remove ${skill.name}`}
              title={`Remove ${skill.name}`}
              className="canvas-chrome-reset canvas-skill-token-del print:hidden"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </span>
        </React.Fragment>
      ))}
      <InlineSkillAdder
        placeholder="+ Skill"
        onAdd={(names) =>
          names.forEach((n) => editCtx?.addSkill(sectionId, rawCategoryKey, n))
        }
      />
    </>
  );

  // ---- PILLS MODE (DynamicTemplateRenderer) ----
  if (displayMode === 'pills') {
    const defaultPillStyle: React.CSSProperties = {
      backgroundColor: `${primaryColor}14`,
      color: primaryColor,
      padding: '2px 8px',
      borderRadius: '4px',
      fontSize: `${Math.max(bodySize - 1, 8)}pt`,
      fontWeight: 500,
      ...pillStyle,
    };

    return (
      <div
        className={isEditable ? 'canvas-skills-inline-wrap' : undefined}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          alignItems: 'center',
          ...containerStyle,
        }}
      >
        {skills.map((skill) => (
          <span
            key={skill.id}
            style={{ ...defaultPillStyle, position: 'relative' }}
            className={isEditable ? 'canvas-skill-chip' : undefined}
            onFocusCapture={() =>
              editCtx?.setSelectedTarget({
                sectionId,
                skillAction: {
                  sectionId,
                  categoryDisplay: skill.category || 'General',
                  rawCategoryKey: skill.category || 'General',
                  categoryIndex: 0,
                  totalCategories: 1,
                  skillId: skill.id,
                  skillName: skill.name,
                },
              })
            }
          >
            <InlineEditableText
              as="span"
              value={skill.name}
              focusKey={`skill:${skill.id}`}
              fieldLabel="Skill"
              placeholder="Skill"
              onCommit={(val) => editCtx?.updateSkillName(sectionId, skill.id, val)}
            />
            {isEditable && (
              <button
                type="button"
                data-canvas-ui="true"
                contentEditable={false}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  editCtx?.deleteSkill(sectionId, skill.id);
                }}
                aria-label={`Remove ${skill.name}`}
                title={`Remove ${skill.name}`}
                className="canvas-chrome-reset canvas-skill-chip-del print:hidden"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </span>
        ))}
        {isEditable && (
          <InlineSkillAdder
            placeholder="+ Skill"
            onAdd={(names) =>
              names.forEach((n) =>
                editCtx?.addSkill(sectionId, skills[0]?.category || 'General', n)
              )
            }
          />
        )}
      </div>
    );
  }

  // ---- INLINE MODE (DynamicTemplateRenderer) ----
  if (displayMode === 'inline') {
    if (!isEditable) {
      return (
        <div style={{ lineHeight, ...containerStyle }}>
          {skills.map((s) => s.name).join(', ')}
        </div>
      );
    }
    return (
      <div className="canvas-skills-inline-wrap" style={{ lineHeight, ...containerStyle }}>
        {renderEditableSkillTokens(skills, skills[0]?.category || 'General', ', ')}
      </div>
    );
  }

  // Group skills by display category name
  const categoryOrder: string[] = [];
  const grouped: Record<string, Skill[]> = {};
  skills.forEach((skill) => {
    const categoryName = resolveSkillCategoryDisplayName(
      skill.category,
      skillCategories,
      skill.id
    );
    if (!grouped[categoryName]) {
      categoryOrder.push(categoryName);
      grouped[categoryName] = [];
    }
    grouped[categoryName].push(skill);
  });

  const renderCategoryActions = (categoryName: string, catIdx: number, isLast: boolean) => (
    <span
      data-canvas-ui="true"
      contentEditable={false}
      className="canvas-chrome-reset canvas-bullet-actions print:hidden"
    >
      {categoryOrder.length > 1 && (
        <>
          <button
            type="button"
            disabled={catIdx === 0}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              editCtx?.moveSkillCategory(sectionId, categoryName, 'up');
            }}
            className="canvas-bullet-btn"
            title="Move category up"
          >
            <ArrowUp className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            disabled={isLast}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              editCtx?.moveSkillCategory(sectionId, categoryName, 'down');
            }}
            className="canvas-bullet-btn"
            title="Move category down"
          >
            <ArrowDown className="w-2.5 h-2.5" />
          </button>
        </>
      )}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          editCtx?.deleteSkillCategory(sectionId, categoryName);
        }}
        className="canvas-bullet-btn canvas-bullet-btn-del"
        title={`Delete "${categoryName}" category`}
      >
        <Trash2 className="w-2.5 h-2.5" />
      </button>
    </span>
  );

  const renderAddCategoryPill = () =>
    isEditable ? (
      <div
        data-canvas-ui="true"
        contentEditable={false}
        className="canvas-chrome-reset canvas-last-item-add print:hidden"
      >
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            editCtx?.addSkillCategory(sectionId);
          }}
          className="canvas-add-item-pill"
        >
          <Plus className="w-3 h-3" />
          <span>Add skill category</span>
        </button>
      </div>
    ) : null;

  // ---- TABLE MODE (AcademicTemplate exact LaTeX table layout) ----
  if (displayMode === 'table') {
    return (
      <div style={{ marginLeft: '0', position: 'relative', ...containerStyle }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', borderSpacing: 0 }}>
          <tbody>
            {categoryOrder.map((categoryName, catIdx) => {
              const catSkills = grouped[categoryName];
              const isLastCategory = catIdx === categoryOrder.length - 1;
              const rawCategoryKey = catSkills[0]?.category || categoryName;
              return (
                <tr
                  key={categoryName}
                  className={isEditable ? 'canvas-skill-cat-row' : undefined}
                  style={{ position: 'relative' }}
                  onClick={(e) => {
                    if (!isEditable) return;
                    e.stopPropagation();
                    editCtx?.setSelectedTarget({
                      sectionId,
                      skillAction: {
                        sectionId,
                        categoryDisplay: categoryName,
                        rawCategoryKey,
                        categoryIndex: catIdx,
                        totalCategories: categoryOrder.length,
                      },
                    });
                  }}
                >
                  <td
                    style={{
                      fontSize: `${bodySize}pt`,
                      fontWeight: 'bold',
                      paddingRight: '48px',
                      verticalAlign: 'top',
                      paddingBottom: '2px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isEditable ? (
                      <InlineEditableText
                        as="span"
                        value={categoryName}
                        fieldLabel="Skill category"
                        placeholder="Category"
                        onCommit={(val) =>
                          editCtx?.renameSkillCategory(sectionId, categoryName, val)
                        }
                      />
                    ) : (
                      categoryName
                    )}
                  </td>
                  <td
                    style={{
                      fontSize: `${bodySize}pt`,
                      paddingBottom: '2px',
                      position: 'relative',
                    }}
                  >
                    {isEditable
                      ? renderEditableSkillTokens(
                          catSkills,
                          rawCategoryKey,
                          separator,
                          categoryName,
                          catIdx,
                          categoryOrder.length
                        )
                      : catSkills.map((s) => s.name).join(separator)}
                    {isEditable && renderCategoryActions(categoryName, catIdx, isLastCategory)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {renderAddCategoryPill()}
      </div>
    );
  }

  // ---- MODERN-GRID MODE (ModernTemplate exact auto-fit h4 + " • " layout) ----
  if (displayMode === 'modern-grid') {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
          position: 'relative',
          ...containerStyle,
        }}
      >
        {categoryOrder.map((categoryName, catIdx) => {
          const catSkills = grouped[categoryName];
          const isLastCategory = catIdx === categoryOrder.length - 1;
          const rawCategoryKey = catSkills[0]?.category || categoryName;
          return (
            <div
              key={categoryName}
              className={isEditable ? 'canvas-skill-cat-row' : undefined}
              style={{ position: 'relative' }}
              onClick={(e) => {
                if (!isEditable) return;
                e.stopPropagation();
                editCtx?.setSelectedTarget({
                  sectionId,
                  skillAction: {
                    sectionId,
                    categoryDisplay: categoryName,
                    rawCategoryKey,
                    categoryIndex: catIdx,
                    totalCategories: categoryOrder.length,
                  },
                });
              }}
            >
              <h4
                style={{
                  fontSize: `${bodySize}pt`,
                  fontWeight: 'bold',
                  color: primaryColor,
                  margin: '0 0 6px 0',
                }}
              >
                {isEditable ? (
                  <InlineEditableText
                    as="span"
                    value={categoryName}
                    fieldLabel="Skill category"
                    placeholder="Category"
                    onCommit={(val) =>
                      editCtx?.renameSkillCategory(sectionId, categoryName, val)
                    }
                  />
                ) : (
                  categoryName
                )}
              </h4>
              <div
                style={{
                  fontSize: `${bodySize - 1}pt`,
                  color: textColor || '#1f2937',
                  lineHeight: 1.6,
                }}
              >
                {isEditable
                  ? renderEditableSkillTokens(
                      catSkills,
                      rawCategoryKey,
                      separator,
                      categoryName,
                      catIdx,
                      categoryOrder.length
                    )
                  : catSkills.map((s) => s.name).join(separator)}
              </div>
              {isEditable && renderCategoryActions(categoryName, catIdx, isLastCategory)}
            </div>
          );
        })}
        {renderAddCategoryPill()}
      </div>
    );
  }

  // ---- CATEGORIZED / DYNAMIC-GRID MODE ----
  const wrapperStyle: React.CSSProperties =
    displayMode === 'grid'
      ? {
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '4px 16px',
          lineHeight,
          ...containerStyle,
        }
      : {
          lineHeight,
          ...containerStyle,
        };

  return (
    <div style={{ ...wrapperStyle, position: 'relative' }}>
      {categoryOrder.map((categoryName, catIdx) => {
        const catSkills = grouped[categoryName];
        const isLastCategory = catIdx === categoryOrder.length - 1;
        const rawCategoryKey = catSkills[0]?.category || categoryName;
        const mb =
          displayMode === 'grid'
            ? undefined
            : lastRowZeroMargin && isLastCategory
            ? '0'
            : `${rowMarginBottom}px`;

        if (!isEditable) {
          return (
            <div
              key={categoryName}
              style={{
                ...(mb !== undefined ? { marginBottom: mb } : {}),
                ...rowStyle,
              }}
            >
              <strong
                style={{
                  color: primaryColor,
                  fontWeight: 600,
                  ...categoryLabelStyle,
                }}
              >
                {categoryName}:
              </strong>
              {skillsMarginLeft ? (
                <span
                  style={{
                    marginLeft: skillsMarginLeft,
                    ...(textColor ? { color: textColor } : {}),
                  }}
                >
                  {catSkills.map((s) => s.name).join(separator)}
                </span>
              ) : (
                <>
                  {' '}
                  <span style={textColor ? { color: textColor } : undefined}>
                    {catSkills.map((s) => s.name).join(separator)}
                  </span>
                </>
              )}
            </div>
          );
        }

        return (
          <div
            key={categoryName}
            className="canvas-skill-cat-row"
            style={{
              ...(mb !== undefined ? { marginBottom: mb } : {}),
              position: 'relative',
              ...rowStyle,
            }}
            onClick={(e) => {
              e.stopPropagation();
              editCtx?.setSelectedTarget({
                sectionId,
                skillAction: {
                  sectionId,
                  categoryDisplay: categoryName,
                  rawCategoryKey,
                  categoryIndex: catIdx,
                  totalCategories: categoryOrder.length,
                },
              });
            }}
          >
            <strong
              style={{
                color: primaryColor,
                fontWeight: 600,
                ...categoryLabelStyle,
              }}
            >
              <InlineEditableText
                as="span"
                value={categoryName}
                fieldLabel="Skill category"
                placeholder="Category"
                onCommit={(val) => editCtx?.renameSkillCategory(sectionId, categoryName, val)}
              />
              :
            </strong>
            {skillsMarginLeft ? (
              <span
                style={{
                  marginLeft: skillsMarginLeft,
                  ...(textColor ? { color: textColor } : {}),
                }}
              >
                {renderEditableSkillTokens(
                  catSkills,
                  rawCategoryKey,
                  separator,
                  categoryName,
                  catIdx,
                  categoryOrder.length
                )}
              </span>
            ) : (
              <>
                {' '}
                <span style={textColor ? { color: textColor } : undefined}>
                  {renderEditableSkillTokens(
                    catSkills,
                    rawCategoryKey,
                    separator,
                    categoryName,
                    catIdx,
                    categoryOrder.length
                  )}
                </span>
              </>
            )}
            {renderCategoryActions(categoryName, catIdx, isLastCategory)}
          </div>
        );
      })}
      {renderAddCategoryPill()}
    </div>
  );
};

export default InlineEditableSkills;
