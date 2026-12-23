export type ResumeSectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'internships'
  | 'achievements'
  | 'publications'
  | 'languages'
  | 'volunteer'
  | 'extracurricular'
  | 'awards'
  | 'interests'
  | 'references';

export interface PersonalInfo {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  photoDataUrl: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
  technologies: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  gpa: string;
  coursework: string;
}

export interface SkillGroup {
  technical: string[];
  soft: string[];
  languages: string[];
  tools: string[];
  proficiency: Record<string, 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'>;
  showProficiency: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  technologies: string;
  githubUrl: string;
  liveUrl: string;
  highlights: string[];
}

export interface SimpleEntry {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  description: string;
  url?: string;
}

export interface LanguageEntry {
  id: string;
  name: string;
  proficiency: string;
}

export interface ReferenceEntry {
  id: string;
  name: string;
  role: string;
  company: string;
  contact: string;
}

export interface ResumeData {
  personal: PersonalInfo;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillGroup;
  projects: ProjectItem[];
  certifications: SimpleEntry[];
  internships: ExperienceItem[];
  achievements: SimpleEntry[];
  publications: SimpleEntry[];
  languages: LanguageEntry[];
  volunteer: SimpleEntry[];
  extracurricular: SimpleEntry[];
  awards: SimpleEntry[];
  interests: string[];
  references: ReferenceEntry[];
  sectionOrder: ResumeSectionKey[];
  hiddenSections: ResumeSectionKey[];
}

export type BulletStyle = 'disc' | 'dash' | 'square' | 'arrow' | 'none';
export type DateFormat = 'MMM YYYY' | 'MM/YYYY' | 'YYYY' | 'Full';
export type HeaderAlign = 'left' | 'center' | 'split';
export type SectionDivider = 'line' | 'double' | 'thick' | 'dotted' | 'accent' | 'none';
export type PhotoPosition = 'left' | 'right' | 'center' | 'hidden';
export type PhotoShape = 'circle' | 'rounded' | 'square';

export interface ResumeCustomization {
  headingFont: string;
  bodyFont: string;
  fontSize: number; // pt (8.5 - 12)
  headingSize: number; // pt (11 - 18)
  textColor: string;
  accentColor: string;
  backgroundColor: string;
  pageMargin: number; // mm (10 - 24)
  lineSpacing: number; // 1.15 - 1.75
  sectionSpacing: number; // px (8 - 28)
  bulletStyle: BulletStyle;
  dateFormat: DateFormat;
  headerAlign: HeaderAlign;
  sectionDivider: SectionDivider;
  photoPosition: PhotoPosition;
  photoShape: PhotoShape;
}

export interface ResumeRecord {
  id: number | string;
  title: string;
  templateId: string;
  data: ResumeData;
  customization: ResumeCustomization;
  targetRole: string | null;
  atsScore: number | null;
  versionLabel: string;
  parentResumeId: number | string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeVersionRecord {
  id: number | string;
  resumeId: number | string;
  label: string;
  templateId: string;
  data: ResumeData;
  customization: ResumeCustomization;
  createdAt: string;
}

export interface CoverLetterData {
  senderName: string;
  senderTitle: string;
  senderEmail: string;
  senderPhone: string;
  senderLocation: string;
  date: string;
  recipientName: string;
  recipientTitle: string;
  companyName: string;
  jobTitle: string;
  salutation: string;
  paragraphs: string[];
  closing: string;
  accentColor: string;
  fontFamily: string;
}

export interface CoverLetterRecord {
  id: number | string;
  resumeId: number | string | null;
  title: string;
  templateId: string;
  data: CoverLetterData;
  createdAt: string;
  updatedAt: string;
}

export interface SavedDesignRecord {
  id: number | string;
  name: string;
  templateId: string;
  customization: ResumeCustomization;
  createdAt: string;
}

export interface AtsFactor {
  name: string;
  score: number;
  maxScore: number;
  status: 'strong' | 'fair' | 'needs-work';
  detail: string;
}

export interface AtsReportData {
  estimatedScore: number;
  disclaimer: string;
  wordCount: number;
  readingLevel: string;
  factors: AtsFactor[];
  detectedSections: string[];
  missingSections: string[];
  weakVerbs: { verb: string; count: number; suggestions: string[] }[];
  formattingIssues: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  recommendations: string[];
  extractedPreview: string;
}

export interface AtsReportRecord {
  id: number | string;
  resumeId: number | string | null;
  sourceLabel: string;
  jobTitle: string | null;
  estimatedScore: number;
  report: AtsReportData;
  createdAt: string;
}

export type TemplateCategory =
  | 'Professional'
  | 'Modern'
  | 'Minimalist'
  | 'Creative'
  | 'Corporate'
  | 'Academic'
  | 'Technical'
  | 'Executive'
  | 'Fresh Graduate'
  | 'Internship'
  | 'Experienced Professionals';

export type TemplateLayout =
  | 'classic-single'
  | 'sidebar-left'
  | 'sidebar-right'
  | 'two-column-header'
  | 'banner-top'
  | 'editorial-split'
  | 'timeline-left'
  | 'compact-grid'
  | 'swiss-asymmetric'
  | 'boxed-cards'
  | 'monogram-top'
  | 'terminal-mono';

export interface ResumeTemplateSpec {
  id: string;
  name: string;
  category: TemplateCategory;
  tags: string[];
  layout: TemplateLayout;
  atsFriendly: boolean;
  atsVariantId: string;
  headingFont: string;
  bodyFont: string;
  accentColor: string;
  secondaryColor: string;
  backgroundColor: string;
  sidebarBg: string;
  sidebarText: string;
  headerBg: string;
  headerText: string;
  textColor: string;
  headerAlign: HeaderAlign;
  sectionDivider: SectionDivider;
  bulletStyle: BulletStyle;
  headingTransform: 'uppercase' | 'normal' | 'small-caps';
  borderStyle: 'none' | 'outer' | 'top-bar' | 'corner' | 'accent-rule';
  density: 'compact' | 'balanced' | 'airy';
  sidebarWidth: number; // percentage 28-36
  photoPosition: PhotoPosition;
  photoShape: PhotoShape;
  sectionOrder: ResumeSectionKey[];
  description: string;
}

export const ALL_SECTION_KEYS: ResumeSectionKey[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'internships',
  'achievements',
  'publications',
  'languages',
  'volunteer',
  'extracurricular',
  'awards',
  'interests',
  'references',
];

export const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Skills & Technologies',
  projects: 'Projects',
  certifications: 'Certifications',
  internships: 'Internships',
  achievements: 'Key Achievements',
  publications: 'Publications',
  languages: 'Languages',
  volunteer: 'Volunteer Experience',
  extracurricular: 'Extracurricular Activities',
  awards: 'Awards & Honors',
  interests: 'Interests',
  references: 'References',
};

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Professional',
  'Modern',
  'Minimalist',
  'Creative',
  'Corporate',
  'Academic',
  'Technical',
  'Executive',
  'Fresh Graduate',
  'Internship',
  'Experienced Professionals',
];

export const DEFAULT_CUSTOMIZATION: ResumeCustomization = {
  headingFont: 'Bricolage Grotesque',
  bodyFont: 'Plus Jakarta Sans',
  fontSize: 9.5,
  headingSize: 12,
  textColor: '#0F172A',
  accentColor: '#1E3A8A',
  backgroundColor: '#FFFFFF',
  pageMargin: 15,
  lineSpacing: 1.42,
  sectionSpacing: 14,
  bulletStyle: 'disc',
  dateFormat: 'MMM YYYY',
  headerAlign: 'left',
  sectionDivider: 'line',
  photoPosition: 'hidden',
  photoShape: 'rounded',
};
