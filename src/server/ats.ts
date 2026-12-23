import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';
import type { AtsFactor, AtsReportData, ResumeData } from '../types/resume.ts';

const WEAK_VERBS: Record<string, string[]> = {
  helped: ['supported', 'collaborated', 'accelerated', 'enabled'],
  worked: ['delivered', 'built', 'executed', 'partnered'],
  did: ['completed', 'produced', 'executed', 'resolved'],
  made: ['created', 'developed', 'authored', 'engineered'],
  handled: ['managed', 'coordinated', 'resolved', 'administered'],
  responsible: ['owned', 'led', 'directed', 'oversaw'],
  assisted: ['supported', 'contributed', 'facilitated', 'coordinated'],
  tried: ['tested', 'evaluated', 'piloted', 'investigated'],
  used: ['applied', 'leveraged', 'implemented', 'operated'],
  managed: ['directed', 'coordinated', 'oversaw', 'guided'],
  improved: ['optimized', 'streamlined', 'strengthened', 'reduced'],
  fixed: ['resolved', 'remediated', 'debugged', 'corrected'],
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'will', 'your', 'you', 'are', 'our',
  'have', 'has', 'was', 'were', 'been', 'being', 'about', 'into', 'over', 'more', 'most',
  'other', 'such', 'their', 'there', 'they', 'them', 'then', 'than', 'when', 'where', 'which',
  'while', 'who', 'what', 'also', 'able', 'role', 'team', 'work', 'working', 'years', 'year',
  'experience', 'including', 'within', 'using', 'must', 'should', 'preferred', 'required',
  'plus', 'good', 'strong', 'skills', 'ability', 'knowledge', 'build', 'building', 'across',
  'help', 'support', 'join', 'company', 'opportunity', 'responsibilities', 'qualifications',
  'minimum', 'bachelor', 'degree', 'related', 'field', 'both', 'each', 'well', 'very', 'like',
]);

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
      lines.push(`${int.role} — ${int.company} (${int.startDate} to ${int.current ? 'Present' : int.endDate})`);
      for (const b of int.bullets) {
        if (b.trim()) lines.push(`- ${b}`);
      }
    }
  }
  if (data.education.length) {
    lines.push('\nEDUCATION');
    for (const edu of data.education) {
      lines.push(`${edu.degree} ${edu.field} — ${edu.institution} (${edu.endDate})`);
      if (edu.gpa) lines.push(`GPA/Grade: ${edu.gpa}`);
      if (edu.coursework) lines.push(`Coursework: ${edu.coursework}`);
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
      for (const h of proj.highlights) {
        if (h.trim()) lines.push(`- ${h}`);
      }
    }
  }
  if (data.certifications.length) {
    lines.push('\nCERTIFICATIONS');
    for (const c of data.certifications) {
      lines.push(`${c.title} — ${c.subtitle} (${c.date})`);
    }
  }
  if (data.publications.length) {
    lines.push('\nPUBLICATIONS');
    for (const pub of data.publications) {
      lines.push(`${pub.title} — ${pub.subtitle} (${pub.date})`);
    }
  }
  if (data.achievements.length) {
    lines.push('\nACHIEVEMENTS');
    for (const a of data.achievements) {
      lines.push(`${a.title} — ${a.description}`);
    }
  }
  if (data.awards.length) {
    lines.push('\nAWARDS');
    for (const a of data.awards) {
      lines.push(`${a.title} — ${a.subtitle} (${a.date})`);
    }
  }
  if (data.volunteer.length) {
    lines.push('\nVOLUNTEER EXPERIENCE');
    for (const v of data.volunteer) {
      lines.push(`${v.title} — ${v.subtitle}: ${v.description}`);
    }
  }
  if (data.languages.length) {
    lines.push('\nLANGUAGES');
    lines.push(data.languages.map((l) => `${l.name} (${l.proficiency})`).join(', '));
  }
  return lines.join('\n').trim();
}

export async function extractTextFromUpload(buffer: Buffer, fileName: string, mimeType: string): Promise<string> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.txt') || mimeType.startsWith('text/')) {
    return buffer.toString('utf8');
  }

  if (lower.endsWith('.docx') || mimeType.includes('wordprocessingml')) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    return (typeof text === 'string' ? text : '').trim();
  }

  throw new Error('Unsupported file format. Please upload a PDF, DOCX, or TXT file.');
}

function extractKeywords(text: string, limit = 24): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\-\/\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.\-/]+|[.\-/]+$/g, ''))
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  // Boost recognized multi-char tech/domain tokens
  const priorityTerms = [
    'react', 'typescript', 'javascript', 'python', 'java', 'node.js', 'nodejs', 'sql', 'postgresql',
    'aws', 'gcp', 'azure', 'docker', 'kubernetes', 'graphql', 'rest', 'ci/cd', 'figma', 'agile',
    'scrum', 'product', 'analytics', 'tableau', 'excel', 'leadership', 'testing', 'security',
    'api', 'machine', 'learning', 'seo', 'design', 'research', 'accessibility', 'wcag', 'git',
  ];

  const sorted = [...counts.entries()].sort((a, b) => {
    const aBoost = priorityTerms.includes(a[0]) ? 3 : 0;
    const bBoost = priorityTerms.includes(b[0]) ? 3 : 0;
    return b[1] + bBoost - (a[1] + aBoost);
  });

  return sorted.slice(0, limit).map(([word]) => word);
}

export function analyzeResumeForAts(rawText: string, jobDescription = ''): AtsReportData {
  const normalized = rawText.trim();
  const lower = normalized.toLowerCase();
  const words = normalized.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(normalized);
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/.test(normalized);
  const hasLinkedIn = /linkedin\.com/i.test(normalized);

  const sectionMatchers: { label: string; regex: RegExp; essential: boolean }[] = [
    { label: 'Summary', regex: /\b(summary|objective|profile|about)\b/i, essential: true },
    { label: 'Experience', regex: /\b(experience|employment|work history|career)\b/i, essential: true },
    { label: 'Education', regex: /\b(education|university|degree|academic|college)\b/i, essential: true },
    { label: 'Skills', regex: /\b(skills|technologies|competencies|tools|proficiencies)\b/i, essential: true },
    { label: 'Projects', regex: /\b(projects|portfolio|open source)\b/i, essential: false },
    { label: 'Certifications', regex: /\b(certifications|certificates|licenses)\b/i, essential: false },
  ];

  const detectedSections: string[] = [];
  const missingSections: string[] = [];
  for (const s of sectionMatchers) {
    if (s.regex.test(normalized)) {
      detectedSections.push(s.label);
    } else if (s.essential) {
      missingSections.push(s.label);
    }
  }

  // Contact score (15 pts)
  let contactScore = 0;
  if (hasEmail) contactScore += 6;
  if (hasPhone) contactScore += 5;
  if (hasLinkedIn) contactScore += 4;

  // Structure & Sections score (25 pts)
  const essentialFound = 4 - missingSections.length;
  const structureScore = Math.min(25, essentialFound * 5 + (detectedSections.length >= 5 ? 5 : detectedSections.includes('Projects') || detectedSections.includes('Certifications') ? 3 : 0));

  // Action Verbs & Weak Verbs
  const weakVerbs: { verb: string; count: number; suggestions: string[] }[] = [];
  for (const [verb, suggestions] of Object.entries(WEAK_VERBS)) {
    const regex = new RegExp(`\\b${verb}\\b`, 'gi');
    const matches = normalized.match(regex);
    if (matches && matches.length > 0) {
      weakVerbs.push({ verb, count: matches.length, suggestions });
    }
  }
  const weakTotal = weakVerbs.reduce((acc, w) => acc + w.count, 0);

  // Quantified achievements check
  const metricMatches = normalized.match(/\b\d+(?:[.,]\d+)?\s*(%|x|\+|ms|s|k|m|b|users|clients|customers|hours|days|months|years|projects|engineers|teams)?\b/gi) ?? [];
  const impactScore = Math.min(20, Math.max(4, Math.min(12, metricMatches.length * 1.5) + Math.max(0, 8 - weakTotal * 1.5)));

  // Length & readability (15 pts)
  let readabilityScore = 15;
  let readingLevel = 'Balanced';
  if (wordCount < 150) {
    readabilityScore = 6;
    readingLevel = 'Too brief';
  } else if (wordCount < 280) {
    readabilityScore = 11;
    readingLevel = 'Concise';
  } else if (wordCount > 1100) {
    readabilityScore = 9;
    readingLevel = 'Dense (consider trimming)';
  }

  // Formatting issues check
  const formattingIssues: string[] = [];
  if (wordCount < 120) formattingIssues.push('Extracted text is very short — ensure the PDF uses selectable text rather than scanned images.');
  if (!hasEmail) formattingIssues.push('No email address detected in readable text.');
  if (!hasPhone) formattingIssues.push('No phone number detected in readable text.');
  if (/\|.*\|.*\|.*\|/.test(normalized)) formattingIssues.push('Multiple pipe-delimited columns detected; complex inline tables can confuse older ATS parsers.');
  if (/[^\x00-\x7F\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u00B7]/.test(normalized)) {
    const weirdCount = (normalized.match(/[\u{1F300}-\u{1FAFF}]/gu) ?? []).length;
    if (weirdCount > 0) formattingIssues.push('Emoji or decorative symbols found; replace with plain text headings for maximum parser compatibility.');
  }
  const hasBullets = /(?:^|\n)\s*[-•*]\s+/m.test(normalized);
  if (!hasBullets && wordCount > 120) formattingIssues.push('No standard bullet lists detected; bullet points improve both ATS parsing and recruiter scanning.');

  // Keyword matching (25 pts)
  let matchedKeywords: string[] = [];
  let missingKeywords: string[] = [];
  let keywordScore = 18;
  if (jobDescription.trim().length > 20) {
    const jdKeywords = extractKeywords(jobDescription, 22);
    for (const kw of jdKeywords) {
      if (lower.includes(kw)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }
    const ratio = jdKeywords.length > 0 ? matchedKeywords.length / jdKeywords.length : 0;
    keywordScore = Math.round(ratio * 25);
  } else {
    matchedKeywords = extractKeywords(normalized, 12);
    keywordScore = Math.min(25, Math.round(matchedKeywords.length * 1.9));
  }

  const estimatedScore = Math.max(0, Math.min(100, Math.round(contactScore + structureScore + impactScore + readabilityScore + keywordScore)));

  const statusFor = (score: number, max: number): AtsFactor['status'] => {
    const pct = score / max;
    if (pct >= 0.78) return 'strong';
    if (pct >= 0.5) return 'fair';
    return 'needs-work';
  };

  const factors: AtsFactor[] = [
    {
      name: 'Contact & Reachability',
      score: Math.round(contactScore),
      maxScore: 15,
      status: statusFor(contactScore, 15),
      detail: hasEmail && hasPhone ? 'Email and phone are clearly parseable.' : 'Add missing email, phone, or LinkedIn link in plain text.',
    },
    {
      name: 'Section Structure',
      score: Math.round(structureScore),
      maxScore: 25,
      status: statusFor(structureScore, 25),
      detail: missingSections.length === 0 ? 'All essential sections detected.' : `Missing recommended sections: ${missingSections.join(', ')}.`,
    },
    {
      name: 'Keyword Alignment',
      score: Math.round(keywordScore),
      maxScore: 25,
      status: statusFor(keywordScore, 25),
      detail: jobDescription.trim().length > 20
        ? `Matched ${matchedKeywords.length} of ${matchedKeywords.length + missingKeywords.length} extracted job description keywords.`
        : 'Paste a target job description for role-specific keyword matching.',
    },
    {
      name: 'Action Verbs & Evidence',
      score: Math.round(impactScore),
      maxScore: 20,
      status: statusFor(impactScore, 20),
      detail: weakTotal > 0 ? `Found ${weakTotal} passive or generic verb instance(s) worth sharpening.` : 'Clean, direct phrasing with measurable figures.',
    },
    {
      name: 'Length & Readability',
      score: Math.round(readabilityScore),
      maxScore: 15,
      status: statusFor(readabilityScore, 15),
      detail: `${wordCount} words detected — ${readingLevel}.`,
    },
  ];

  const recommendations: string[] = [];
  if (missingSections.length) {
    recommendations.push(`Add standard headings for: ${missingSections.join(', ')}.`);
  }
  if (!hasLinkedIn) {
    recommendations.push('Include a plain-text LinkedIn profile URL in the header for recruiter cross-checking.');
  }
  if (weakVerbs.length) {
    const sample = weakVerbs.slice(0, 3).map((w) => `"${w.verb}" → ${w.suggestions[0]}`).join(', ');
    recommendations.push(`Replace passive verbs with concrete action verbs (${sample}).`);
  }
  if (missingKeywords.length) {
    recommendations.push(`If you genuinely have experience with them, naturally weave in terms such as: ${missingKeywords.slice(0, 6).join(', ')}. Never add skills you do not possess.`);
  }
  if (wordCount < 280) {
    recommendations.push('Expand your experience or project bullets with scope, tools used, and verified outcomes.');
  }
  if (formattingIssues.length) {
    recommendations.push(formattingIssues[0]);
  }
  if (recommendations.length === 0) {
    recommendations.push('Your resume parses cleanly across core ATS dimensions. Run a tailored check against each specific job posting before applying.');
  }

  return {
    estimatedScore,
    disclaimer: 'This compatibility score is an automated estimate based on structure, readability, and keyword overlap — not a guarantee of passing any employer’s specific ATS.',
    wordCount,
    readingLevel,
    factors,
    detectedSections,
    missingSections,
    weakVerbs,
    formattingIssues,
    matchedKeywords,
    missingKeywords,
    recommendations,
    extractedPreview: normalized.slice(0, 1400),
  };
}
