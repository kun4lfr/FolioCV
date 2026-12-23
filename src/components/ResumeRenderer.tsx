import React from 'react';
import {
  SECTION_LABELS,
  type DateFormat,
  type ExperienceItem,
  type ResumeCustomization,
  type ResumeData,
  type ResumeSectionKey,
  type ResumeTemplateSpec,
  type SimpleEntry,
} from '../types/resume.ts';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatResumeDate(raw: string, format: DateFormat): string {
  if (!raw) return '';
  const match = raw.match(/^(\d{4})-(\d{2})/);
  if (!match) return raw;
  const year = match[1];
  const monthIdx = Math.max(0, Math.min(11, parseInt(match[2], 10) - 1));
  if (format === 'YYYY') return year;
  if (format === 'MM/YYYY') return `${match[2]}/${year}`;
  if (format === 'Full') return `${FULL_MONTH_NAMES[monthIdx]} ${year}`;
  return `${MONTH_NAMES[monthIdx]} ${year}`;
}

function getBulletGlyph(style: ResumeCustomization['bulletStyle']): string {
  switch (style) {
    case 'disc':
      return '•';
    case 'dash':
      return '–';
    case 'square':
      return '▪';
    case 'arrow':
      return '›';
    case 'none':
      return '';
  }
}

function getDividerStyle(divider: ResumeCustomization['sectionDivider'], accent: string): React.CSSProperties {
  switch (divider) {
    case 'line':
      return { borderBottom: '1px solid #CBD5E1', paddingBottom: '3px' };
    case 'accent':
      return { borderBottom: `1.5px solid ${accent}`, paddingBottom: '3px' };
    case 'thick':
      return { borderBottom: `2.5px solid ${accent}`, paddingBottom: '3px' };
    case 'double':
      return { borderBottom: `3px double ${accent}`, paddingBottom: '3px' };
    case 'dotted':
      return { borderBottom: `1px dotted #94A3B8`, paddingBottom: '3px' };
    case 'none':
      return {};
  }
}

interface ResumeRendererProps {
  data: ResumeData;
  template: ResumeTemplateSpec;
  customization: ResumeCustomization;
  compact?: boolean;
  onSectionClick?: (section: ResumeSectionKey) => void;
}

export const ResumeRenderer: React.FC<ResumeRendererProps> = ({
  data,
  template,
  customization,
  compact = false,
  onSectionClick,
}) => {
  const accent = customization.accentColor || template.accentColor;
  const textColor = customization.textColor || template.textColor;
  const bgColor = customization.backgroundColor || template.backgroundColor;
  const headingFont = `'${customization.headingFont || template.headingFont}', system-ui, sans-serif`;
  const bodyFont = `'${customization.bodyFont || template.bodyFont}', system-ui, sans-serif`;
  const fontSizePt = customization.fontSize || 9.5;
  const headingSizePt = customization.headingSize || 12;
  const lineHeight = customization.lineSpacing || 1.4;
  const sectionGap = customization.sectionSpacing || 14;
  const marginMm = customization.pageMargin ?? 15;
  const bulletGlyph = getBulletGlyph(customization.bulletStyle || template.bulletStyle);

  const visibleSections = (data.sectionOrder?.length ? data.sectionOrder : template.sectionOrder).filter(
    (sec) => !data.hiddenSections?.includes(sec),
  );

  const isLightTextOnDarkSidebar =
    template.sidebarText.toLowerCase().includes('#f') || template.sidebarText.toLowerCase().includes('#e');

  const isLightTextOnDarkHeader =
    template.headerText.toLowerCase().includes('#f') || template.headerText.toLowerCase().includes('#e');

  const hasContent = (section: ResumeSectionKey): boolean => {
    switch (section) {
      case 'summary': return Boolean(data.summary?.trim());
      case 'experience': return data.experience.length > 0;
      case 'education': return data.education.length > 0;
      case 'skills':
        return (
          data.skills.technical.length > 0 ||
          data.skills.soft.length > 0 ||
          data.skills.languages.length > 0 ||
          data.skills.tools.length > 0
        );
      case 'projects': return data.projects.length > 0;
      case 'certifications': return data.certifications.length > 0;
      case 'internships': return data.internships.length > 0;
      case 'achievements': return data.achievements.length > 0;
      case 'publications': return data.publications.length > 0;
      case 'languages': return data.languages.length > 0;
      case 'volunteer': return data.volunteer.length > 0;
      case 'extracurricular': return data.extracurricular.length > 0;
      case 'awards': return data.awards.length > 0;
      case 'interests': return data.interests.length > 0;
      case 'references': return data.references.length > 0;
    }
  };

  const sectionHeading = (section: ResumeSectionKey, onDark = false) => {
    const label = template.layout === 'terminal-mono' ? `> ${SECTION_LABELS[section]}` : SECTION_LABELS[section];
    const headingColor = onDark ? '#FFFFFF' : accent;
    const dividerStyle = onDark
      ? { borderBottom: '1px solid rgba(255,255,255,0.28)', paddingBottom: '3px' }
      : getDividerStyle(customization.sectionDivider || template.sectionDivider, accent);

    return (
      <h3
        style={{
          fontFamily: headingFont,
          fontSize: `${Math.max(8.5, headingSizePt - 2.2)}pt`,
          fontWeight: 700,
          color: headingColor,
          letterSpacing: template.headingTransform === 'uppercase' ? '0.07em' : '0.01em',
          textTransform: template.headingTransform === 'uppercase' ? 'uppercase' : 'none',
          fontVariant: template.headingTransform === 'small-caps' ? 'small-caps' : 'normal',
          marginBottom: '6px',
          ...dividerStyle,
        }}
      >
        {label}
      </h3>
    );
  };

  const renderExperienceList = (items: ExperienceItem[], onDark = false, useTimeline = false) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(6, sectionGap * 0.65)}px` }}>
      {items.map((item) => {
        const range = [
          formatResumeDate(item.startDate, customization.dateFormat),
          item.current ? 'Present' : formatResumeDate(item.endDate, customization.dateFormat),
        ].filter(Boolean).join(' – ');

        return (
          <div
            key={item.id}
            className="resume-avoid-break"
            style={
              useTimeline
                ? {
                    display: 'grid',
                    gridTemplateColumns: '84px 1fr',
                    gap: '12px',
                    position: 'relative',
                  }
                : undefined
            }
          >
            {useTimeline && (
              <div
                style={{
                  fontSize: `${Math.max(7.2, fontSizePt - 1.3)}pt`,
                  color: onDark ? 'rgba(255,255,255,0.7)' : '#64748B',
                  paddingTop: '1px',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {range || 'Dates'}
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontWeight: 700, fontSize: `${fontSizePt + 0.6}pt`, color: onDark ? '#FFFFFF' : textColor }}>
                  {item.role || 'Role Title'}
                </div>
                {!useTimeline && (
                  <span style={{ fontSize: `${Math.max(7.4, fontSizePt - 1.1)}pt`, color: onDark ? 'rgba(255,255,255,0.7)' : '#64748B', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {range}
                  </span>
                )}
              </div>
              <div style={{ fontSize: `${fontSizePt - 0.3}pt`, fontWeight: 500, color: onDark ? 'rgba(255,255,255,0.85)' : '#475569', marginBottom: '3px' }}>
                {[item.company, item.location].filter(Boolean).join(' · ')}
              </div>
              {item.bullets.length > 0 && (
                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '2.5px' }}>
                  {item.bullets.filter((b) => b.trim()).map((b, i) => (
                    <li key={i} style={{ display: 'flex', gap: '6px', alignItems: 'flex-start', fontSize: `${fontSizePt}pt`, lineHeight, color: onDark ? 'rgba(255,255,255,0.9)' : textColor }}>
                      {bulletGlyph && (
                        <span style={{ color: onDark ? 'rgba(255,255,255,0.6)' : accent, flexShrink: 0, lineHeight }}>
                          {bulletGlyph}
                        </span>
                      )}
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
              {item.technologies && (
                <div style={{ marginTop: '3px', fontSize: `${Math.max(7.2, fontSizePt - 1.2)}pt`, color: onDark ? 'rgba(255,255,255,0.65)' : '#64748B' }}>
                  Tools: {item.technologies}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderSimpleEntries = (items: SimpleEntry[], onDark = false) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {items.map((entry) => (
        <div key={entry.id} className="resume-avoid-break">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontWeight: 600, color: onDark ? '#FFFFFF' : textColor, fontSize: `${fontSizePt + 0.2}pt` }}>
              {entry.title}
            </span>
            {entry.date && (
              <span style={{ fontSize: `${Math.max(7.2, fontSizePt - 1.2)}pt`, color: onDark ? 'rgba(255,255,255,0.7)' : '#64748B', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                {formatResumeDate(entry.date, customization.dateFormat)}
              </span>
            )}
          </div>
          {entry.subtitle && (
            <div style={{ fontSize: `${fontSizePt - 0.5}pt`, color: onDark ? 'rgba(255,255,255,0.82)' : '#475569' }}>
              {entry.subtitle}
            </div>
          )}
          {entry.description && (
            <div style={{ fontSize: `${fontSizePt - 0.4}pt`, lineHeight, color: onDark ? 'rgba(255,255,255,0.85)' : textColor, marginTop: '1px' }}>
              {entry.description}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  const renderSectionContent = (section: ResumeSectionKey, onDark = false) => {
    const useTimeline = template.layout === 'timeline-left' && !onDark;
    switch (section) {
      case 'summary':
        return (
          <p style={{ margin: 0, fontSize: `${fontSizePt}pt`, lineHeight, color: onDark ? 'rgba(255,255,255,0.9)' : textColor }}>
            {data.summary}
          </p>
        );
      case 'experience':
        return renderExperienceList(data.experience, onDark, useTimeline);
      case 'internships':
        return renderExperienceList(data.internships, onDark, useTimeline);
      case 'education':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {data.education.map((edu) => (
              <div key={edu.id} className="resume-avoid-break">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                  <span style={{ fontWeight: 700, color: onDark ? '#FFFFFF' : textColor, fontSize: `${fontSizePt + 0.3}pt` }}>
                    {[edu.degree, edu.field].filter(Boolean).join(' in ')}
                  </span>
                  <span style={{ fontSize: `${Math.max(7.2, fontSizePt - 1.2)}pt`, color: onDark ? 'rgba(255,255,255,0.7)' : '#64748B', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {[formatResumeDate(edu.startDate, customization.dateFormat), formatResumeDate(edu.endDate, customization.dateFormat)].filter(Boolean).join(' – ')}
                  </span>
                </div>
                <div style={{ fontSize: `${fontSizePt - 0.2}pt`, color: onDark ? 'rgba(255,255,255,0.85)' : '#475569' }}>
                  {edu.institution}{edu.gpa ? ` · ${edu.gpa}` : ''}
                </div>
                {edu.coursework && (
                  <div style={{ fontSize: `${Math.max(7.2, fontSizePt - 1.1)}pt`, color: onDark ? 'rgba(255,255,255,0.7)' : '#64748B', marginTop: '2px' }}>
                    Coursework: {edu.coursework}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      case 'skills': {
        const groups = [
          { label: 'Technical', items: data.skills.technical },
          { label: 'Languages', items: data.skills.languages },
          { label: 'Tools', items: data.skills.tools },
          { label: 'Soft Skills', items: data.skills.soft },
        ].filter((g) => g.items.length > 0);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: `${fontSizePt - 0.2}pt`, lineHeight }}>
            {groups.map((g) => (
              <div key={g.label} className="resume-avoid-break">
                <span style={{ fontWeight: 700, color: onDark ? '#FFFFFF' : textColor }}>{g.label}: </span>
                <span style={{ color: onDark ? 'rgba(255,255,255,0.85)' : textColor }}>
                  {g.items
                    .map((s) => (data.skills.showProficiency && data.skills.proficiency[s] ? `${s} (${data.skills.proficiency[s]})` : s))
                    .join(' · ')}
                </span>
              </div>
            ))}
          </div>
        );
      }
      case 'projects':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {data.projects.map((proj) => (
              <div key={proj.id} className="resume-avoid-break">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, color: onDark ? '#FFFFFF' : textColor, fontSize: `${fontSizePt + 0.3}pt` }}>
                    {proj.title}
                  </span>
                  <span style={{ fontSize: `${Math.max(7.2, fontSizePt - 1.2)}pt`, color: onDark ? 'rgba(255,255,255,0.72)' : '#64748B' }}>
                    {proj.technologies}
                  </span>
                </div>
                {proj.description && (
                  <p style={{ margin: '2px 0 0 0', fontSize: `${fontSizePt - 0.2}pt`, lineHeight, color: onDark ? 'rgba(255,255,255,0.88)' : textColor }}>
                    {proj.description}
                  </p>
                )}
                {proj.highlights.filter((h) => h.trim()).map((h, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '6px', marginTop: '2px', fontSize: `${fontSizePt - 0.3}pt`, color: onDark ? 'rgba(255,255,255,0.85)' : textColor }}>
                    {bulletGlyph && <span style={{ color: onDark ? 'rgba(255,255,255,0.6)' : accent }}>{bulletGlyph}</span>}
                    <span>{h}</span>
                  </div>
                ))}
                {(proj.githubUrl || proj.liveUrl) && (
                  <div style={{ marginTop: '2px', fontSize: `${Math.max(7, fontSizePt - 1.4)}pt`, color: onDark ? 'rgba(255,255,255,0.65)' : accent }}>
                    {[proj.liveUrl, proj.githubUrl].filter(Boolean).join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      case 'certifications': return renderSimpleEntries(data.certifications, onDark);
      case 'achievements': return renderSimpleEntries(data.achievements, onDark);
      case 'publications': return renderSimpleEntries(data.publications, onDark);
      case 'volunteer': return renderSimpleEntries(data.volunteer, onDark);
      case 'extracurricular': return renderSimpleEntries(data.extracurricular, onDark);
      case 'awards': return renderSimpleEntries(data.awards, onDark);
      case 'languages':
        return (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', fontSize: `${fontSizePt - 0.1}pt` }}>
            {data.languages.map((lang) => (
              <span key={lang.id} style={{ color: onDark ? '#FFFFFF' : textColor }}>
                <strong>{lang.name}</strong>
                {lang.proficiency ? ` · ${lang.proficiency}` : ''}
              </span>
            ))}
          </div>
        );
      case 'interests':
        return (
          <div style={{ fontSize: `${fontSizePt - 0.2}pt`, color: onDark ? 'rgba(255,255,255,0.85)' : textColor }}>
            {data.interests.join(' · ')}
          </div>
        );
      case 'references':
        return (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
            {data.references.map((ref) => (
              <div key={ref.id} style={{ fontSize: `${fontSizePt - 0.3}pt`, color: onDark ? 'rgba(255,255,255,0.9)' : textColor }}>
                <div style={{ fontWeight: 700 }}>{ref.name}</div>
                <div style={{ color: onDark ? 'rgba(255,255,255,0.75)' : '#475569' }}>{[ref.role, ref.company].filter(Boolean).join(', ')}</div>
                {ref.contact && <div style={{ fontSize: `${Math.max(7, fontSizePt - 1.4)}pt` }}>{ref.contact}</div>}
              </div>
            ))}
          </div>
        );
    }
  };

  const renderSection = (section: ResumeSectionKey, onDark = false, boxed = false) => {
    if (!hasContent(section)) return null;
    return (
      <section
        key={section}
        onClick={onSectionClick ? () => onSectionClick(section) : undefined}
        style={{
          cursor: onSectionClick ? 'pointer' : 'default',
          padding: boxed ? '10px 12px' : 0,
          border: boxed ? '1px solid #E2E8F0' : 'none',
          borderRadius: boxed ? '6px' : 0,
          background: boxed ? '#F8FAFC' : 'transparent',
        }}
      >
        {sectionHeading(section, onDark)}
        {renderSectionContent(section, onDark)}
      </section>
    );
  };

  const contactItems = [
    data.personal.email,
    data.personal.phone,
    data.personal.location,
    data.personal.linkedin,
    data.personal.github,
    data.personal.portfolio,
  ].filter(Boolean);

  const initials = (data.personal.fullName || 'Your Name')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const showPhoto = customization.photoPosition !== 'hidden' && Boolean(data.personal.photoDataUrl);
  const photoRadius =
    customization.photoShape === 'circle' ? '9999px' : customization.photoShape === 'rounded' ? '8px' : '2px';

  const photoNode = showPhoto ? (
    <img
      src={data.personal.photoDataUrl}
      alt={data.personal.fullName || 'Profile'}
      referrerPolicy="no-referrer"
      style={{
        width: '62px',
        height: '62px',
        objectFit: 'cover',
        borderRadius: photoRadius,
        flexShrink: 0,
        border: '1px solid rgba(15,23,42,0.08)',
      }}
    />
  ) : null;

  const renderHeader = (onDark = false, compactStack = false) => {
    const align = compactStack ? 'left' : customization.headerAlign || template.headerAlign;
    const isCenter = align === 'center';
    const isSplit = align === 'split';
    const primaryInk = onDark ? '#FFFFFF' : textColor;
    const subInk = onDark ? 'rgba(255,255,255,0.85)' : accent;
    const metaInk = onDark ? 'rgba(255,255,255,0.78)' : '#475569';

    if (template.layout === 'monogram-top' && !compactStack) {
      return (
        <header style={{ textAlign: 'center', paddingBottom: '12px', borderBottom: `1px solid ${accent}40` }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              margin: '0 auto 8px auto',
              border: `1.5px solid ${accent}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: headingFont,
              fontWeight: 700,
              fontSize: '12pt',
              color: accent,
              letterSpacing: '0.06em',
            }}
          >
            {initials}
          </div>
          <h1 style={{ fontFamily: headingFont, fontSize: `${headingSizePt + 7}pt`, fontWeight: 700, color: primaryInk, margin: 0, letterSpacing: '-0.02em' }}>
            {data.personal.fullName || 'Your Name'}
          </h1>
          <div style={{ fontSize: `${fontSizePt + 1}pt`, color: subInk, fontWeight: 500, marginTop: '2px' }}>
            {data.personal.title || 'Professional Title'}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '4px 10px', marginTop: '6px', fontSize: `${Math.max(7.2, fontSizePt - 1.2)}pt`, color: metaInk }}>
            {contactItems.map((c, idx) => (
              <span key={idx}>{c}</span>
            ))}
          </div>
        </header>
      );
    }

    if (isSplit && !compactStack) {
      return (
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', paddingBottom: '10px', borderBottom: onDark ? 'none' : `1.5px solid ${accent}` }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {customization.photoPosition === 'left' && photoNode}
            <div>
              <h1 style={{ fontFamily: headingFont, fontSize: `${headingSizePt + 7}pt`, fontWeight: 700, color: primaryInk, margin: 0, lineHeight: 1.1 }}>
                {data.personal.fullName || 'Your Name'}
              </h1>
              <div style={{ fontSize: `${fontSizePt + 1.2}pt`, color: subInk, fontWeight: 500, marginTop: '3px' }}>
                {data.personal.title || 'Professional Title'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '1.5px', fontSize: `${Math.max(7.2, fontSizePt - 1.2)}pt`, color: metaInk }}>
              {contactItems.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </div>
            {customization.photoPosition === 'right' && photoNode}
          </div>
        </header>
      );
    }

    return (
      <header
        style={{
          display: 'flex',
          flexDirection: isCenter ? 'column' : 'row',
          alignItems: isCenter ? 'center' : 'center',
          textAlign: isCenter ? 'center' : 'left',
          gap: '12px',
          justifyContent: isCenter ? 'center' : 'space-between',
          paddingBottom: onDark ? 0 : '10px',
          borderBottom: onDark || template.layout === 'terminal-mono' ? 'none' : `1px solid ${template.borderStyle === 'accent-rule' ? accent : '#E2E8F0'}`,
        }}
      >
        {customization.photoPosition === 'left' && !isCenter && photoNode}
        {customization.photoPosition === 'center' && isCenter && photoNode}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontFamily: headingFont, fontSize: `${headingSizePt + 6.5}pt`, fontWeight: 700, color: primaryInk, margin: 0, lineHeight: 1.12, letterSpacing: '-0.02em' }}>
            {data.personal.fullName || 'Your Name'}
          </h1>
          <div style={{ fontSize: `${fontSizePt + 1}pt`, color: subInk, fontWeight: 500, marginTop: '2px' }}>
            {data.personal.title || 'Professional Title'}
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: isCenter ? 'center' : 'flex-start',
              gap: '2px 10px',
              marginTop: '6px',
              fontSize: `${Math.max(7.2, fontSizePt - 1.2)}pt`,
              color: metaInk,
            }}
          >
            {contactItems.map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>
        </div>
        {customization.photoPosition === 'right' && !isCenter && photoNode}
      </header>
    );
  };

  // Determine which sections sit in sidebar vs main column for split layouts
  const sidebarKeys: ResumeSectionKey[] = ['skills', 'education', 'certifications', 'languages', 'interests', 'awards'];
  const sidebarSections = visibleSections.filter((s) => sidebarKeys.includes(s));
  const mainSections = visibleSections.filter((s) => !sidebarKeys.includes(s));

  const wrapperBorder: React.CSSProperties =
    template.borderStyle === 'outer'
      ? { border: `1px solid ${accent}40` }
      : template.borderStyle === 'top-bar'
        ? { borderTop: `6px solid ${accent}` }
        : template.borderStyle === 'corner'
          ? { borderTop: `4px solid ${accent}`, borderRight: `4px solid ${accent}` }
          : template.borderStyle === 'accent-rule'
            ? { borderTop: `2px solid ${accent}`, borderBottom: `2px solid ${accent}` }
            : {};

  const sheetStyle: React.CSSProperties = {
    width: compact ? '100%' : '210mm',
    minHeight: compact ? '100%' : '297mm',
    backgroundColor: bgColor,
    color: textColor,
    fontFamily: bodyFont,
    fontSize: `${fontSizePt}pt`,
    lineHeight,
    boxSizing: 'border-box',
    position: 'relative',
    overflowWrap: 'break-word',
    ...wrapperBorder,
  };

  // Layout 1 & 2: Left or Right Sidebar
  if (template.layout === 'sidebar-left' || template.layout === 'sidebar-right') {
    const isLeft = template.layout === 'sidebar-left';
    const sideWidth = `${template.sidebarWidth}%`;
    const sidebarCol = (
      <aside
        style={{
          width: sideWidth,
          flexShrink: 0,
          backgroundColor: template.sidebarBg,
          color: template.sidebarText,
          padding: `${marginMm}mm ${Math.max(8, marginMm - 3)}mm`,
          display: 'flex',
          flexDirection: 'column',
          gap: `${sectionGap}px`,
        }}
      >
        {showPhoto && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <img
              src={data.personal.photoDataUrl}
              alt={data.personal.fullName || 'Profile'}
              referrerPolicy="no-referrer"
              style={{ width: '74px', height: '74px', objectFit: 'cover', borderRadius: photoRadius, border: '2px solid rgba(255,255,255,0.2)' }}
            />
          </div>
        )}
        <div>
          <h1 style={{ fontFamily: headingFont, fontSize: `${headingSizePt + 4}pt`, fontWeight: 700, color: isLightTextOnDarkSidebar ? '#FFFFFF' : '#0F172A', margin: 0, lineHeight: 1.15 }}>
            {data.personal.fullName || 'Your Name'}
          </h1>
          <div style={{ fontSize: `${fontSizePt + 0.2}pt`, color: isLightTextOnDarkSidebar ? 'rgba(255,255,255,0.82)' : accent, fontWeight: 500, marginTop: '3px' }}>
            {data.personal.title || 'Professional Title'}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: `${Math.max(7, fontSizePt - 1.3)}pt`, color: isLightTextOnDarkSidebar ? 'rgba(255,255,255,0.82)' : '#475569' }}>
          {contactItems.map((c, i) => (
            <span key={i} style={{ wordBreak: 'break-word' }}>{c}</span>
          ))}
        </div>
        {sidebarSections.map((sec) => renderSection(sec, isLightTextOnDarkSidebar))}
      </aside>
    );

    const mainCol = (
      <main
        style={{
          flex: 1,
          minWidth: 0,
          padding: `${marginMm}mm`,
          display: 'flex',
          flexDirection: 'column',
          gap: `${sectionGap}px`,
        }}
      >
        {mainSections.map((sec) => renderSection(sec, false))}
      </main>
    );

    return (
      <div className="resume-page-sheet" style={{ ...sheetStyle, display: 'flex', flexDirection: 'row', alignItems: 'stretch' }}>
        {isLeft ? (
          <>
            {sidebarCol}
            {mainCol}
          </>
        ) : (
          <>
            {mainCol}
            {sidebarCol}
          </>
        )}
      </div>
    );
  }

  // Layout 3: Banner Top
  if (template.layout === 'banner-top') {
    return (
      <div className="resume-page-sheet" style={{ ...sheetStyle, display: 'flex', flexDirection: 'column' }}>
        <div style={{ backgroundColor: template.headerBg, color: template.headerText, padding: `${Math.max(10, marginMm - 2)}mm ${marginMm}mm` }}>
          {renderHeader(isLightTextOnDarkHeader)}
        </div>
        <div style={{ padding: `${Math.max(10, marginMm - 2)}mm ${marginMm}mm ${marginMm}mm`, display: 'flex', flexDirection: 'column', gap: `${sectionGap}px`, flex: 1 }}>
          {visibleSections.map((sec) => renderSection(sec, false))}
        </div>
      </div>
    );
  }

  // Layout 4: Swiss Asymmetric (section label column on left, content on right)
  if (template.layout === 'swiss-asymmetric') {
    return (
      <div className="resume-page-sheet" style={{ ...sheetStyle, padding: `${marginMm}mm`, display: 'flex', flexDirection: 'column', gap: `${sectionGap}px` }}>
        {renderHeader(false)}
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${sectionGap + 2}px` }}>
          {visibleSections.filter(hasContent).map((sec) => (
            <div key={sec} style={{ display: 'grid', gridTemplateColumns: '26% 1fr', gap: '16px', alignItems: 'start' }}>
              <div style={{ fontFamily: headingFont, fontSize: `${Math.max(7.8, headingSizePt - 2.6)}pt`, fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: '0.07em', paddingTop: '2px' }}>
                {SECTION_LABELS[sec]}
              </div>
              <div style={{ minWidth: 0, borderTop: `1px solid #E2E8F0`, paddingTop: '6px' }}>
                {renderSectionContent(sec, false)}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Layout 5: Boxed Cards
  if (template.layout === 'boxed-cards') {
    return (
      <div className="resume-page-sheet" style={{ ...sheetStyle, padding: `${marginMm}mm`, display: 'flex', flexDirection: 'column', gap: `${sectionGap}px` }}>
        {renderHeader(false)}
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(8, sectionGap - 2)}px` }}>
          {visibleSections.map((sec) => renderSection(sec, false, true))}
        </div>
      </div>
    );
  }

  // Layout 6: Editorial Split (full-width header + balanced 2-column body below)
  if (template.layout === 'editorial-split') {
    return (
      <div className="resume-page-sheet" style={{ ...sheetStyle, padding: `${marginMm}mm`, display: 'flex', flexDirection: 'column', gap: `${sectionGap}px` }}>
        {renderHeader(false)}
        {hasContent('summary') && visibleSections.includes('summary') && renderSection('summary', false)}
        <div style={{ display: 'grid', gridTemplateColumns: '1.55fr 1fr', gap: '18px', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${sectionGap}px`, minWidth: 0 }}>
            {mainSections.filter((s) => s !== 'summary').map((sec) => renderSection(sec, false))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${sectionGap}px`, minWidth: 0, paddingLeft: '14px', borderLeft: '1px solid #E2E8F0' }}>
            {sidebarSections.map((sec) => renderSection(sec, false))}
          </div>
        </div>
      </div>
    );
  }

  // Layout 7: Compact Grid (2-column skills/education + crisp main flow)
  if (template.layout === 'compact-grid') {
    return (
      <div className="resume-page-sheet" style={{ ...sheetStyle, padding: `${Math.max(10, marginMm - 2)}mm`, display: 'flex', flexDirection: 'column', gap: `${Math.max(9, sectionGap - 2)}px` }}>
        {renderHeader(false)}
        {visibleSections.filter((s) => s === 'summary' || s === 'experience' || s === 'internships' || s === 'projects').map((sec) => renderSection(sec, false))}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          {visibleSections.filter((s) => s !== 'summary' && s !== 'experience' && s !== 'internships' && s !== 'projects').map((sec) => renderSection(sec, false))}
        </div>
      </div>
    );
  }

  // Layout 8: Terminal Mono
  if (template.layout === 'terminal-mono') {
    return (
      <div
        className="resume-page-sheet"
        style={{
          ...sheetStyle,
          padding: `${marginMm}mm`,
          display: 'flex',
          flexDirection: 'column',
          gap: `${sectionGap}px`,
          backgroundImage: 'linear-gradient(to right, rgba(15,23,42,0.015) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <div style={{ padding: '10px 12px', backgroundColor: '#F1F5F9', border: `1px solid #CBD5E1`, borderRadius: '4px' }}>
          {renderHeader(false)}
        </div>
        {visibleSections.map((sec) => renderSection(sec, false))}
      </div>
    );
  }

  // Default / Classic Single, Two-Column Header, Timeline Left, Monogram Top
  return (
    <div className="resume-page-sheet" style={{ ...sheetStyle, padding: `${marginMm}mm`, display: 'flex', flexDirection: 'column', gap: `${sectionGap}px` }}>
      {renderHeader(false)}
      {visibleSections.map((sec) => renderSection(sec, false))}
    </div>
  );
};
