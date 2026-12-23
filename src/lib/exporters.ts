import { AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { formatResumeDate } from '../components/ResumeRenderer.tsx';
import {
  SECTION_LABELS,
  type ResumeCustomization,
  type ResumeData,
  type ResumeTemplateSpec,
} from '../types/resume.ts';

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFileName(base: string, ext: string): string {
  const cleaned = (base || 'resume').trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  return `${cleaned || 'resume'}.${ext}`;
}

export function exportResumeAsTxt(data: ResumeData, title: string, customization: ResumeCustomization) {
  const lines: string[] = [];
  const p = data.personal;
  if (p.fullName) lines.push(p.fullName.toUpperCase());
  if (p.title) lines.push(p.title);
  const contact = [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean);
  if (contact.length) lines.push(contact.join(' | '));
  lines.push('');

  const order = data.sectionOrder.filter((s) => !data.hiddenSections.includes(s));
  for (const section of order) {
    if (section === 'summary' && data.summary) {
      lines.push(SECTION_LABELS.summary.toUpperCase());
      lines.push(data.summary);
      lines.push('');
    } else if (section === 'experience' && data.experience.length) {
      lines.push(SECTION_LABELS.experience.toUpperCase());
      for (const e of data.experience) {
        const range = [formatResumeDate(e.startDate, customization.dateFormat), e.current ? 'Present' : formatResumeDate(e.endDate, customization.dateFormat)].filter(Boolean).join(' - ');
        lines.push(`${e.role} | ${e.company} | ${e.location} (${range})`);
        e.bullets.filter((b) => b.trim()).forEach((b) => lines.push(`  - ${b}`));
        if (e.technologies) lines.push(`  Tools: ${e.technologies}`);
        lines.push('');
      }
    } else if (section === 'internships' && data.internships.length) {
      lines.push(SECTION_LABELS.internships.toUpperCase());
      for (const e of data.internships) {
        lines.push(`${e.role} | ${e.company} (${e.startDate} - ${e.current ? 'Present' : e.endDate})`);
        e.bullets.filter((b) => b.trim()).forEach((b) => lines.push(`  - ${b}`));
        lines.push('');
      }
    } else if (section === 'education' && data.education.length) {
      lines.push(SECTION_LABELS.education.toUpperCase());
      for (const ed of data.education) {
        lines.push(`${ed.degree} in ${ed.field} — ${ed.institution} (${ed.endDate})`);
        if (ed.gpa) lines.push(`  Grade: ${ed.gpa}`);
        if (ed.coursework) lines.push(`  Coursework: ${ed.coursework}`);
      }
      lines.push('');
    } else if (section === 'skills') {
      const blocks = [
        ['Technical', data.skills.technical],
        ['Languages', data.skills.languages],
        ['Tools', data.skills.tools],
        ['Soft Skills', data.skills.soft],
      ].filter(([, arr]) => (arr as string[]).length > 0);
      if (blocks.length) {
        lines.push(SECTION_LABELS.skills.toUpperCase());
        blocks.forEach(([label, arr]) => lines.push(`${label}: ${(arr as string[]).join(', ')}`));
        lines.push('');
      }
    } else if (section === 'projects' && data.projects.length) {
      lines.push(SECTION_LABELS.projects.toUpperCase());
      for (const pr of data.projects) {
        lines.push(`${pr.title} (${pr.technologies})`);
        if (pr.description) lines.push(`  ${pr.description}`);
        pr.highlights.filter((h) => h.trim()).forEach((h) => lines.push(`  - ${h}`));
      }
      lines.push('');
    } else if (['certifications', 'achievements', 'publications', 'volunteer', 'extracurricular', 'awards'].includes(section)) {
      const arr = data[section as 'certifications'];
      if (arr.length) {
        lines.push(SECTION_LABELS[section].toUpperCase());
        arr.forEach((a) => lines.push(`- ${a.title}${a.subtitle ? ` — ${a.subtitle}` : ''}${a.date ? ` (${a.date})` : ''}${a.description ? `: ${a.description}` : ''}`));
        lines.push('');
      }
    } else if (section === 'languages' && data.languages.length) {
      lines.push(SECTION_LABELS.languages.toUpperCase());
      lines.push(data.languages.map((l) => `${l.name} (${l.proficiency})`).join(', '));
      lines.push('');
    } else if (section === 'interests' && data.interests.length) {
      lines.push(SECTION_LABELS.interests.toUpperCase());
      lines.push(data.interests.join(', '));
      lines.push('');
    } else if (section === 'references' && data.references.length) {
      lines.push(SECTION_LABELS.references.toUpperCase());
      data.references.forEach((r) => lines.push(`${r.name} — ${r.role}, ${r.company} (${r.contact})`));
      lines.push('');
    }
  }

  downloadBlob(new Blob([lines.join('\n').trim()], { type: 'text/plain;charset=utf-8' }), safeFileName(title, 'txt'));
}

export async function exportResumeAsDocx(
  data: ResumeData,
  title: string,
  template: ResumeTemplateSpec,
  customization: ResumeCustomization,
) {
  const accentHex = (customization.accentColor || template.accentColor).replace('#', '') || '1E3A8A';
  const bodyFont = customization.bodyFont || template.bodyFont || 'Calibri';
  const align =
    customization.headerAlign === 'center' ? AlignmentType.CENTER : AlignmentType.LEFT;

  const children: Paragraph[] = [
    new Paragraph({
      alignment: align,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: data.personal.fullName || 'Your Name',
          bold: true,
          size: 36,
          font: customization.headingFont || bodyFont,
          color: '0F172A',
        }),
      ],
    }),
  ];

  if (data.personal.title) {
    children.push(
      new Paragraph({
        alignment: align,
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: data.personal.title,
            size: 22,
            font: bodyFont,
            color: accentHex,
          }),
        ],
      }),
    );
  }

  const contact = [
    data.personal.email,
    data.personal.phone,
    data.personal.location,
    data.personal.linkedin,
    data.personal.github,
    data.personal.portfolio,
  ].filter(Boolean);

  if (contact.length) {
    children.push(
      new Paragraph({
        alignment: align,
        spacing: { after: 180 },
        children: [
          new TextRun({ text: contact.join('  |  '), size: 18, font: bodyFont, color: '475569' }),
        ],
      }),
    );
  }

  const sectionTitle = (label: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 180, after: 80 },
      border: {
        bottom: { color: accentHex, size: 6, space: 3, style: BorderStyle.SINGLE },
      },
      children: [
        new TextRun({
          text: label.toUpperCase(),
          bold: true,
          size: 20,
          font: customization.headingFont || bodyFont,
          color: accentHex,
        }),
      ],
    });

  const order = data.sectionOrder.filter((s) => !data.hiddenSections.includes(s));
  for (const section of order) {
    if (section === 'summary' && data.summary) {
      children.push(sectionTitle(SECTION_LABELS.summary));
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: data.summary, size: 20, font: bodyFont })],
        }),
      );
    } else if (section === 'experience' && data.experience.length) {
      children.push(sectionTitle(SECTION_LABELS.experience));
      for (const exp of data.experience) {
        const range = [formatResumeDate(exp.startDate, customization.dateFormat), exp.current ? 'Present' : formatResumeDate(exp.endDate, customization.dateFormat)].filter(Boolean).join(' – ');
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 20 },
            children: [
              new TextRun({ text: `${exp.role} `, bold: true, size: 21, font: bodyFont }),
              new TextRun({ text: `· ${exp.company}`, size: 20, font: bodyFont, color: '334155' }),
              new TextRun({ text: range ? `   (${range})` : '', size: 18, font: bodyFont, color: '64748B' }),
            ],
          }),
        );
        exp.bullets.filter((b) => b.trim()).forEach((b) => {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 35 },
              children: [new TextRun({ text: b, size: 19, font: bodyFont })],
            }),
          );
        });
      }
    } else if (section === 'internships' && data.internships.length) {
      children.push(sectionTitle(SECTION_LABELS.internships));
      for (const exp of data.internships) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 20 },
            children: [
              new TextRun({ text: `${exp.role} `, bold: true, size: 20, font: bodyFont }),
              new TextRun({ text: `· ${exp.company}`, size: 20, font: bodyFont, color: '334155' }),
            ],
          }),
        );
        exp.bullets.filter((b) => b.trim()).forEach((b) => {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              children: [new TextRun({ text: b, size: 19, font: bodyFont })],
            }),
          );
        });
      }
    } else if (section === 'education' && data.education.length) {
      children.push(sectionTitle(SECTION_LABELS.education));
      for (const edu of data.education) {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 20 },
            children: [
              new TextRun({ text: `${edu.degree} in ${edu.field}`, bold: true, size: 20, font: bodyFont }),
              new TextRun({ text: ` — ${edu.institution}${edu.endDate ? ` (${formatResumeDate(edu.endDate, customization.dateFormat)})` : ''}`, size: 19, font: bodyFont, color: '475569' }),
            ],
          }),
        );
        if (edu.gpa || edu.coursework) {
          children.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [
                new TextRun({ text: [edu.gpa ? `Grade: ${edu.gpa}` : '', edu.coursework ? `Coursework: ${edu.coursework}` : ''].filter(Boolean).join(' · '), size: 18, font: bodyFont, color: '64748B' }),
              ],
            }),
          );
        }
      }
    } else if (section === 'skills') {
      const blocks = [
        ['Technical', data.skills.technical],
        ['Languages', data.skills.languages],
        ['Tools', data.skills.tools],
        ['Soft Skills', data.skills.soft],
      ].filter(([, arr]) => (arr as string[]).length > 0);
      if (blocks.length) {
        children.push(sectionTitle(SECTION_LABELS.skills));
        blocks.forEach(([label, arr]) => {
          children.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [
                new TextRun({ text: `${label}: `, bold: true, size: 19, font: bodyFont }),
                new TextRun({ text: (arr as string[]).join(', '), size: 19, font: bodyFont }),
              ],
            }),
          );
        });
      }
    } else if (section === 'projects' && data.projects.length) {
      children.push(sectionTitle(SECTION_LABELS.projects));
      for (const proj of data.projects) {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 20 },
            children: [
              new TextRun({ text: proj.title, bold: true, size: 20, font: bodyFont }),
              new TextRun({ text: proj.technologies ? ` · ${proj.technologies}` : '', size: 18, font: bodyFont, color: '64748B' }),
            ],
          }),
        );
        if (proj.description) {
          children.push(
            new Paragraph({
              spacing: { after: 30 },
              children: [new TextRun({ text: proj.description, size: 19, font: bodyFont })],
            }),
          );
        }
        proj.highlights.filter((h) => h.trim()).forEach((h) => {
          children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: h, size: 19, font: bodyFont })] }));
        });
      }
    } else if (['certifications', 'achievements', 'publications', 'volunteer', 'extracurricular', 'awards'].includes(section)) {
      const items = data[section as 'certifications'];
      if (items.length) {
        children.push(sectionTitle(SECTION_LABELS[section]));
        items.forEach((item) => {
          children.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [
                new TextRun({ text: item.title, bold: true, size: 19, font: bodyFont }),
                new TextRun({ text: `${item.subtitle ? ` — ${item.subtitle}` : ''}${item.date ? ` (${item.date})` : ''}`, size: 18, font: bodyFont, color: '475569' }),
              ],
            }),
          );
        });
      }
    } else if (section === 'languages' && data.languages.length) {
      children.push(sectionTitle(SECTION_LABELS.languages));
      children.push(
        new Paragraph({
          children: [new TextRun({ text: data.languages.map((l) => `${l.name} (${l.proficiency})`).join(' · '), size: 19, font: bodyFont })],
        }),
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, safeFileName(title, 'docx'));
}

export function exportJsonBackup(payload: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, safeFileName(fileName, 'json'));
}

export function triggerPrintPdf() {
  window.print();
}
