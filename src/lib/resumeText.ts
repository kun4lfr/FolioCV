import type { ResumeData } from '../types/resume.ts';

export function resumeDataToPlainText(data: ResumeData): string {
  const lines: string[] = [];
  const p = data.personal;
  if (p.fullName) lines.push(p.fullName);
  if (p.title) lines.push(p.title);
  const contact = [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean);
  if (contact.length) lines.push(contact.join(' | '));
  if (data.summary) {
    lines.push('\nPROFESSIONAL SUMMARY');
    lines.push(data.summary);
  }
  if (data.experience.length) {
    lines.push('\nWORK EXPERIENCE');
    for (const exp of data.experience) {
      lines.push(`${exp.role} — ${exp.company} (${exp.startDate} to ${exp.current ? 'Present' : exp.endDate})`);
      if (exp.location) lines.push(exp.location);
      for (const b of exp.bullets) {
        if (b.trim()) lines.push(`- ${b}`);
      }
      if (exp.technologies) lines.push(`Technologies: ${exp.technologies}`);
    }
  }
  if (data.internships.length) {
    lines.push('\nINTERNSHIPS');
    for (const int of data.internships) {
      lines.push(`${int.role} — ${int.company}`);
      int.bullets.filter((b) => b.trim()).forEach((b) => lines.push(`- ${b}`));
    }
  }
  if (data.education.length) {
    lines.push('\nEDUCATION');
    for (const edu of data.education) {
      lines.push(`${edu.degree} ${edu.field} — ${edu.institution} (${edu.endDate})`);
      if (edu.gpa) lines.push(`Grade: ${edu.gpa}`);
    }
  }
  const allSkills = [
    ...data.skills.technical,
    ...data.skills.languages,
    ...data.skills.tools,
    ...data.skills.soft,
  ].filter(Boolean);
  if (allSkills.length) {
    lines.push('\nSKILLS');
    lines.push(allSkills.join(', '));
  }
  if (data.projects.length) {
    lines.push('\nPROJECTS');
    for (const proj of data.projects) {
      lines.push(`${proj.title} (${proj.technologies})`);
      if (proj.description) lines.push(proj.description);
      proj.highlights.filter((h) => h.trim()).forEach((h) => lines.push(`- ${h}`));
    }
  }
  if (data.certifications.length) {
    lines.push('\nCERTIFICATIONS');
    data.certifications.forEach((c) => lines.push(`${c.title} — ${c.subtitle} (${c.date})`));
  }
  if (data.achievements.length) {
    lines.push('\nACHIEVEMENTS');
    data.achievements.forEach((a) => lines.push(`${a.title} — ${a.description}`));
  }
  if (data.publications.length) {
    lines.push('\nPUBLICATIONS');
    data.publications.forEach((pub) => lines.push(`${pub.title} — ${pub.subtitle}`));
  }
  if (data.languages.length) {
    lines.push('\nLANGUAGES');
    lines.push(data.languages.map((l) => `${l.name} (${l.proficiency})`).join(', '));
  }
  return lines.join('\n').trim();
}
