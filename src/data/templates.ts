import type {
  BulletStyle,
  HeaderAlign,
  PhotoPosition,
  PhotoShape,
  ResumeSectionKey,
  ResumeTemplateSpec,
  SectionDivider,
  TemplateCategory,
  TemplateLayout,
} from '../types/resume.ts';

interface CategorySeed {
  category: TemplateCategory;
  names: string[];
  sectionOrder: ResumeSectionKey[];
  preferredLayouts: TemplateLayout[];
  palettes: Array<{
    accent: string;
    secondary: string;
    bg: string;
    sidebarBg: string;
    sidebarText: string;
    headerBg: string;
    headerText: string;
    text: string;
  }>;
  fonts: Array<[string, string]>;
  descPrefix: string;
}

const SEEDS: CategorySeed[] = [
  {
    category: 'Professional',
    names: ['Alden Classic', 'Beacon Standard', 'Clarion Ledger', 'Meridian Rule', 'Pinnacle Folio', 'Sterling Edge', 'Veritas Grid', 'Westbrook Slate', 'Harbor Column', 'Crestline Balance'],
    sectionOrder: ['summary', 'experience', 'education', 'skills', 'certifications', 'projects', 'achievements', 'languages'],
    preferredLayouts: ['classic-single', 'two-column-header', 'sidebar-left', 'editorial-split', 'timeline-left', 'sidebar-right', 'swiss-asymmetric', 'banner-top', 'compact-grid', 'monogram-top'],
    palettes: [
      { accent: '#1E3A8A', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#F1F5F9', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#0F4C5C', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#0F4C5C', sidebarText: '#F8FAFC', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#1E293B' },
      { accent: '#334155', secondary: '#64748B', bg: '#FFFFFF', sidebarBg: '#F8FAFC', sidebarText: '#0F172A', headerBg: '#0F172A', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#1D4ED8', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#EFF6FF', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#166534', secondary: '#4B5563', bg: '#FFFFFF', sidebarBg: '#F0FDF4', sidebarText: '#14532D', headerBg: '#FFFFFF', headerText: '#14532D', text: '#1F2937' },
    ],
    fonts: [
      ['Source Serif 4', 'Plus Jakarta Sans'],
      ['Bricolage Grotesque', 'DM Sans'],
      ['Manrope', 'Public Sans'],
      ['Playfair Display', 'Work Sans'],
      ['Outfit', 'IBM Plex Sans'],
    ],
    descPrefix: 'Balanced, recruiter-ready layout crafted for',
  },
  {
    category: 'Modern',
    names: ['Vektor Split', 'Forma Pulse', 'Solis Rail', 'Nordic Prism', 'Avenue Strip', 'Brio Asymmetric', 'Lumen Stack', 'Tempo Frame', 'Verve Sheet', 'Kinetix Margin'],
    sectionOrder: ['summary', 'experience', 'skills', 'projects', 'education', 'certifications', 'achievements', 'languages'],
    preferredLayouts: ['swiss-asymmetric', 'sidebar-left', 'banner-top', 'boxed-cards', 'editorial-split', 'sidebar-right', 'two-column-header', 'timeline-left', 'compact-grid', 'classic-single'],
    palettes: [
      { accent: '#2563EB', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#1E293B', sidebarText: '#F8FAFC', headerBg: '#2563EB', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#0D9488', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#F0FDFA', sidebarText: '#134E4A', headerBg: '#0F172A', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#4F46E5', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#EEF2FF', sidebarText: '#1E1B4B', headerBg: '#FFFFFF', headerText: '#1E1B4B', text: '#0F172A' },
      { accent: '#0284C7', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#0C4A6E', sidebarText: '#F0F9FF', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#3B82F6', secondary: '#64748B', bg: '#F8FAFC', sidebarBg: '#FFFFFF', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
    ],
    fonts: [
      ['Outfit', 'Plus Jakarta Sans'],
      ['Bricolage Grotesque', 'Manrope'],
      ['Archivo', 'DM Sans'],
      ['DM Sans', 'Work Sans'],
      ['Manrope', 'IBM Plex Sans'],
    ],
    descPrefix: 'Contemporary geometric composition designed for',
  },
  {
    category: 'Minimalist',
    names: ['Kyoto Air', 'Zurich Hairline', 'Paper Nine', 'Quiet Type', 'Blank Canvas', 'Lineweight Zero', 'Oslo Margin', 'Haze Serif', 'Pure Axis', 'Folio Silence'],
    sectionOrder: ['summary', 'experience', 'education', 'skills', 'projects', 'languages'],
    preferredLayouts: ['classic-single', 'editorial-split', 'monogram-top', 'two-column-header', 'swiss-asymmetric', 'timeline-left', 'classic-single', 'sidebar-right', 'classic-single', 'editorial-split'],
    palettes: [
      { accent: '#0F172A', secondary: '#64748B', bg: '#FFFFFF', sidebarBg: '#F8FAFC', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#1E293B' },
      { accent: '#334155', secondary: '#64748B', bg: '#FFFFFF', sidebarBg: '#F1F5F9', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#27272A', secondary: '#71717A', bg: '#FAFAFA', sidebarBg: '#F4F4F5', sidebarText: '#18181B', headerBg: '#FAFAFA', headerText: '#18181B', text: '#27272A' },
      { accent: '#1E293B', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#FFFFFF', sidebarText: '#1E293B', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#3F3F46', secondary: '#71717A', bg: '#FFFFFF', sidebarBg: '#F4F4F5', sidebarText: '#18181B', headerBg: '#FFFFFF', headerText: '#18181B', text: '#18181B' },
    ],
    fonts: [
      ['Plus Jakarta Sans', 'Plus Jakarta Sans'],
      ['Cormorant Garamond', 'Public Sans'],
      ['Lora', 'DM Sans'],
      ['Manrope', 'Manrope'],
      ['Work Sans', 'Work Sans'],
    ],
    descPrefix: 'Generous whitespace and restrained typography built for',
  },
  {
    category: 'Creative',
    names: ['Atelier Studio', 'Gallery Offset', 'Saffron Masthead', 'Ink & Rule', 'Poster Folio', 'Cinder Monogram', 'Marigold Split', 'Broadside Edit', 'Canvas Side', 'Plum Edition'],
    sectionOrder: ['summary', 'projects', 'experience', 'skills', 'education', 'awards', 'publications', 'interests'],
    preferredLayouts: ['monogram-top', 'banner-top', 'sidebar-left', 'boxed-cards', 'swiss-asymmetric', 'sidebar-right', 'editorial-split', 'timeline-left', 'two-column-header', 'compact-grid'],
    palettes: [
      { accent: '#B45309', secondary: '#44403C', bg: '#FFFFFF', sidebarBg: '#1C1917', sidebarText: '#FAFAF9', headerBg: '#1C1917', headerText: '#FAFAF9', text: '#1C1917' },
      { accent: '#9D174D', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#FDF2F8', sidebarText: '#831843', headerBg: '#831843', headerText: '#FFFFFF', text: '#1E293B' },
      { accent: '#047857', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#064E3B', sidebarText: '#ECFDF5', headerBg: '#FFFFFF', headerText: '#064E3B', text: '#0F172A' },
      { accent: '#6D28D9', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#F5F3FF', sidebarText: '#4C1D95', headerBg: '#4C1D95', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#C2410C', secondary: '#44403C', bg: '#FFFCF9', sidebarBg: '#FFF7ED', sidebarText: '#7C2D12', headerBg: '#FFFFFF', headerText: '#7C2D12', text: '#1C1917' },
    ],
    fonts: [
      ['Playfair Display', 'DM Sans'],
      ['Cormorant Garamond', 'Plus Jakarta Sans'],
      ['Bricolage Grotesque', 'Work Sans'],
      ['Archivo', 'Manrope'],
      ['Merriweather', 'Outfit'],
    ],
    descPrefix: 'Expressive editorial identity tailored for',
  },
  {
    category: 'Corporate',
    names: ['Wall Street Rule', 'Geneva Board', 'Citadel Press', 'Mercer Classic', 'Bain Ledger', 'Lombard Column', 'Dominion Brief', 'Equity Serif', 'Sovereign Crisp', 'Chancellor Grid'],
    sectionOrder: ['summary', 'experience', 'education', 'certifications', 'skills', 'achievements', 'languages'],
    preferredLayouts: ['classic-single', 'two-column-header', 'banner-top', 'editorial-split', 'sidebar-right', 'compact-grid', 'classic-single', 'swiss-asymmetric', 'sidebar-left', 'monogram-top'],
    palettes: [
      { accent: '#0F172A', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#0F172A', sidebarText: '#F8FAFC', headerBg: '#0F172A', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#1E3A5F', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#F1F5F9', sidebarText: '#0F172A', headerBg: '#1E3A5F', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#14532D', secondary: '#374151', bg: '#FFFFFF', sidebarBg: '#F3F4F6', sidebarText: '#111827', headerBg: '#FFFFFF', headerText: '#14532D', text: '#111827' },
      { accent: '#1E293B', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#E2E8F0', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#7F1D1D', secondary: '#374151', bg: '#FFFFFF', sidebarBg: '#F9FAFB', sidebarText: '#111827', headerBg: '#FFFFFF', headerText: '#7F1D1D', text: '#111827' },
    ],
    fonts: [
      ['Libre Baskerville', 'Public Sans'],
      ['Source Serif 4', 'IBM Plex Sans'],
      ['Merriweather', 'Work Sans'],
      ['Playfair Display', 'Plus Jakarta Sans'],
      ['Lora', 'Manrope'],
    ],
    descPrefix: 'Authoritative structured layout preferred for',
  },
  {
    category: 'Academic',
    names: ['Oxford Thesis', 'Cambridge CV', 'Heidelberg Notes', 'LaTeX Modern', 'Faculty Folio', 'Archive Serif', 'Symposium Grid', 'Fellowship Press', 'Journal Ledger', 'Scholar Clean'],
    sectionOrder: ['summary', 'education', 'publications', 'experience', 'projects', 'awards', 'volunteer', 'skills', 'languages', 'references'],
    preferredLayouts: ['classic-single', 'editorial-split', 'timeline-left', 'classic-single', 'two-column-header', 'monogram-top', 'swiss-asymmetric', 'classic-single', 'sidebar-right', 'compact-grid'],
    palettes: [
      { accent: '#1E293B', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#F8FAFC', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#312E81', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#EEF2FF', sidebarText: '#1E1B4B', headerBg: '#FFFFFF', headerText: '#312E81', text: '#0F172A' },
      { accent: '#7C2D12', secondary: '#57534E', bg: '#FFFEFC', sidebarBg: '#FAFAF9', sidebarText: '#1C1917', headerBg: '#FFFEFC', headerText: '#7C2D12', text: '#1C1917' },
      { accent: '#115E59', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#F0FDFA', sidebarText: '#134E4A', headerBg: '#FFFFFF', headerText: '#115E59', text: '#0F172A' },
      { accent: '#374151', secondary: '#6B7280', bg: '#FFFFFF', sidebarBg: '#F9FAFB', sidebarText: '#111827', headerBg: '#FFFFFF', headerText: '#111827', text: '#111827' },
    ],
    fonts: [
      ['Source Serif 4', 'Source Serif 4'],
      ['Libre Baskerville', 'Lora'],
      ['Cormorant Garamond', 'IBM Plex Sans'],
      ['Merriweather', 'Public Sans'],
      ['Lora', 'Work Sans'],
    ],
    descPrefix: 'Publication-friendly multi-page format optimized for',
  },
  {
    category: 'Technical',
    names: ['Kernel Mono', 'Commit Spec', 'Byte Stack', 'Cluster Grid', 'GitLog Slate', 'Compiler Clean', 'Vector API', 'Deploy Sheet', 'Runtime Split', 'DevOps Index'],
    sectionOrder: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements'],
    preferredLayouts: ['terminal-mono', 'compact-grid', 'sidebar-left', 'classic-single', 'boxed-cards', 'two-column-header', 'swiss-asymmetric', 'sidebar-right', 'timeline-left', 'banner-top'],
    palettes: [
      { accent: '#0369A1', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#0F172A', sidebarText: '#E2E8F0', headerBg: '#0F172A', headerText: '#F8FAFC', text: '#0F172A' },
      { accent: '#047857', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#F1F5F9', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#4338CA', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#1E1B4B', sidebarText: '#E0E7FF', headerBg: '#FFFFFF', headerText: '#1E1B4B', text: '#0F172A' },
      { accent: '#0F172A', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#F8FAFC', sidebarText: '#0F172A', headerBg: '#F1F5F9', headerText: '#0F172A', text: '#0F172A' },
      { accent: '#0E7490', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#ECFEFF', sidebarText: '#164E63', headerBg: '#164E63', headerText: '#FFFFFF', text: '#0F172A' },
    ],
    fonts: [
      ['IBM Plex Mono', 'IBM Plex Sans'],
      ['JetBrains Mono', 'Plus Jakarta Sans'],
      ['Archivo', 'IBM Plex Sans'],
      ['Outfit', 'JetBrains Mono'],
      ['Bricolage Grotesque', 'IBM Plex Sans'],
    ],
    descPrefix: 'Engineering-focused dense hierarchy designed for',
  },
  {
    category: 'Executive',
    names: ['Vanguard Lead', 'Boardroom Crest', 'Mayfair Partner', 'Summit Mandate', 'Principal Column', 'Keystone Chair', 'C-Suite Folio', 'Beacon Chief', 'Marquis Brief', 'Helm Executive'],
    sectionOrder: ['summary', 'achievements', 'experience', 'education', 'certifications', 'awards', 'publications'],
    preferredLayouts: ['monogram-top', 'banner-top', 'editorial-split', 'classic-single', 'sidebar-right', 'two-column-header', 'swiss-asymmetric', 'sidebar-left', 'timeline-left', 'classic-single'],
    palettes: [
      { accent: '#1E3A8A', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#0F172A', sidebarText: '#F8FAFC', headerBg: '#0F172A', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#854D0E', secondary: '#44403C', bg: '#FFFFFF', sidebarBg: '#1C1917', sidebarText: '#FAFAF9', headerBg: '#FFFFFF', headerText: '#1C1917', text: '#1C1917' },
      { accent: '#14532D', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#052E16', sidebarText: '#F0FDF4', headerBg: '#052E16', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#334155', secondary: '#64748B', bg: '#FFFFFF', sidebarBg: '#F8FAFC', sidebarText: '#0F172A', headerBg: '#1E293B', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#7F1D1D', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#450A0A', sidebarText: '#FEF2F2', headerBg: '#FFFFFF', headerText: '#450A0A', text: '#0F172A' },
    ],
    fonts: [
      ['Cormorant Garamond', 'Manrope'],
      ['Playfair Display', 'Plus Jakarta Sans'],
      ['Libre Baskerville', 'DM Sans'],
      ['Source Serif 4', 'Public Sans'],
      ['Merriweather', 'IBM Plex Sans'],
    ],
    descPrefix: 'Commanding strategic summary layout created for',
  },
  {
    category: 'Fresh Graduate',
    names: ['Campus Launch', 'First Folio', 'Bright Horizon', 'Grad Grid', 'Novice Serif', 'Capstone Edge', 'Scholar Spark', 'New Chapter', 'Dean List', 'Springboard'],
    sectionOrder: ['summary', 'education', 'projects', 'internships', 'skills', 'certifications', 'extracurricular', 'achievements', 'languages'],
    preferredLayouts: ['sidebar-left', 'classic-single', 'boxed-cards', 'two-column-header', 'timeline-left', 'banner-top', 'swiss-asymmetric', 'sidebar-right', 'compact-grid', 'monogram-top'],
    palettes: [
      { accent: '#2563EB', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#EFF6FF', sidebarText: '#1E3A8A', headerBg: '#1D4ED8', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#0D9488', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#F0FDFA', sidebarText: '#115E59', headerBg: '#FFFFFF', headerText: '#115E59', text: '#0F172A' },
      { accent: '#4F46E5', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#EEF2FF', sidebarText: '#312E81', headerBg: '#312E81', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#059669', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#ECFDF5', sidebarText: '#065F46', headerBg: '#FFFFFF', headerText: '#065F46', text: '#0F172A' },
      { accent: '#1E40AF', secondary: '#64748B', bg: '#FFFFFF', sidebarBg: '#F8FAFC', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#1E40AF', text: '#0F172A' },
    ],
    fonts: [
      ['Plus Jakarta Sans', 'Plus Jakarta Sans'],
      ['Outfit', 'DM Sans'],
      ['Bricolage Grotesque', 'Public Sans'],
      ['Manrope', 'Work Sans'],
      ['DM Sans', 'IBM Plex Sans'],
    ],
    descPrefix: 'Education- and project-first hierarchy tailored for',
  },
  {
    category: 'Internship',
    names: ['First Step', 'Summer Track', 'Lab Fellow', 'Entry Rail', 'Cohort Clean', 'Apprentice Note', 'Starter Mono', 'Bridge Sheet', 'Seed Portfolio', 'Junior Pulse'],
    sectionOrder: ['summary', 'education', 'internships', 'projects', 'skills', 'extracurricular', 'volunteer', 'languages'],
    preferredLayouts: ['two-column-header', 'compact-grid', 'classic-single', 'sidebar-left', 'timeline-left', 'boxed-cards', 'swiss-asymmetric', 'terminal-mono', 'sidebar-right', 'editorial-split'],
    palettes: [
      { accent: '#0284C7', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#F0F9FF', sidebarText: '#0C4A6E', headerBg: '#0284C7', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#16A34A', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#F0FDF4', sidebarText: '#14532D', headerBg: '#FFFFFF', headerText: '#166534', text: '#0F172A' },
      { accent: '#6366F1', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#EEF2FF', sidebarText: '#312E81', headerBg: '#FFFFFF', headerText: '#312E81', text: '#0F172A' },
      { accent: '#0F766E', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#134E4A', sidebarText: '#F0FDFA', headerBg: '#FFFFFF', headerText: '#0F766E', text: '#0F172A' },
      { accent: '#334155', secondary: '#64748B', bg: '#FFFFFF', sidebarBg: '#F8FAFC', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#0F172A', text: '#0F172A' },
    ],
    fonts: [
      ['DM Sans', 'Plus Jakarta Sans'],
      ['Manrope', 'DM Sans'],
      ['Outfit', 'Work Sans'],
      ['Archivo', 'Public Sans'],
      ['JetBrains Mono', 'IBM Plex Sans'],
    ],
    descPrefix: 'Clean single-page student format built for',
  },
  {
    category: 'Experienced Professionals',
    names: ['Tenured Arc', 'Veteran Spine', 'Career Chronos', 'DeepBench Grid', 'Atlas Multi-Page', 'Proven Path', 'Compass Lead', 'Horizon Senior', 'Foundry Principal', 'Legacy Ledger'],
    sectionOrder: ['summary', 'experience', 'achievements', 'skills', 'projects', 'certifications', 'education', 'publications', 'languages'],
    preferredLayouts: ['timeline-left', 'editorial-split', 'sidebar-right', 'classic-single', 'banner-top', 'two-column-header', 'swiss-asymmetric', 'sidebar-left', 'compact-grid', 'monogram-top'],
    palettes: [
      { accent: '#1E293B', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#0F172A', sidebarText: '#F8FAFC', headerBg: '#1E293B', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#1E40AF', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#F1F5F9', sidebarText: '#0F172A', headerBg: '#FFFFFF', headerText: '#1E3A8A', text: '#0F172A' },
      { accent: '#0F766E', secondary: '#334155', bg: '#FFFFFF', sidebarBg: '#F0FDFA', sidebarText: '#134E4A', headerBg: '#134E4A', headerText: '#FFFFFF', text: '#0F172A' },
      { accent: '#713F12', secondary: '#44403C', bg: '#FFFFFF', sidebarBg: '#FEFCE8', sidebarText: '#422006', headerBg: '#FFFFFF', headerText: '#713F12', text: '#1C1917' },
      { accent: '#4C1D95', secondary: '#475569', bg: '#FFFFFF', sidebarBg: '#F5F3FF', sidebarText: '#4C1D95', headerBg: '#FFFFFF', headerText: '#4C1D95', text: '#0F172A' },
    ],
    fonts: [
      ['Source Serif 4', 'Manrope'],
      ['Bricolage Grotesque', 'Plus Jakarta Sans'],
      ['Playfair Display', 'IBM Plex Sans'],
      ['Lora', 'Public Sans'],
      ['Outfit', 'Work Sans'],
    ],
    descPrefix: 'Multi-role progression format designed for',
  },
];

const DIVIDERS: SectionDivider[] = ['line', 'accent', 'thick', 'double', 'dotted', 'none'];
const BULLETS: BulletStyle[] = ['disc', 'dash', 'square', 'arrow'];
const ALIGNS: HeaderAlign[] = ['left', 'split', 'center'];
const HEADING_TRANSFORMS: Array<'uppercase' | 'normal' | 'small-caps'> = ['uppercase', 'normal', 'small-caps'];
const BORDERS: Array<'none' | 'outer' | 'top-bar' | 'corner' | 'accent-rule'> = ['none', 'top-bar', 'accent-rule', 'outer', 'corner'];
const DENSITIES: Array<'compact' | 'balanced' | 'airy'> = ['balanced', 'compact', 'airy'];
const PHOTO_POSITIONS: PhotoPosition[] = ['hidden', 'left', 'right', 'hidden', 'right'];
const PHOTO_SHAPES: PhotoShape[] = ['circle', 'rounded', 'square'];

function slugify(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function buildTemplates(): ResumeTemplateSpec[] {
  const list: ResumeTemplateSpec[] = [];

  SEEDS.forEach((seed, catIdx) => {
    seed.names.forEach((name, idx) => {
      const palette = seed.palettes[(idx + catIdx) % seed.palettes.length];
      const [headingFont, bodyFont] = seed.fonts[(idx + catIdx * 2) % seed.fonts.length];
      const layout = seed.preferredLayouts[idx % seed.preferredLayouts.length];
      const id = `${slugify(seed.category)}-${slugify(name)}`;

      // Determine ATS friendliness: single-column & clean header layouts score highest
      const isAtsLayout =
        layout === 'classic-single' ||
        layout === 'two-column-header' ||
        layout === 'editorial-split' ||
        layout === 'timeline-left' ||
        layout === 'monogram-top' ||
        idx % 3 === 0;

      const borderStyle = BORDERS[(idx + catIdx) % BORDERS.length];
      const headerAlign =
        layout === 'monogram-top'
          ? 'center'
          : layout === 'two-column-header'
            ? 'split'
            : ALIGNS[(idx + catIdx) % ALIGNS.length];

      const sectionDivider = DIVIDERS[(idx * 2 + catIdx) % DIVIDERS.length];
      const bulletStyle = BULLETS[(idx + catIdx) % BULLETS.length];
      const headingTransform = HEADING_TRANSFORMS[(idx + catIdx) % HEADING_TRANSFORMS.length];
      const density = DENSITIES[(idx + catIdx) % DENSITIES.length];
      const photoPosition =
        layout === 'sidebar-left' || layout === 'sidebar-right'
          ? (idx % 2 === 0 ? 'left' : 'hidden')
          : PHOTO_POSITIONS[(idx + catIdx) % PHOTO_POSITIONS.length];
      const photoShape = PHOTO_SHAPES[(idx + catIdx) % PHOTO_SHAPES.length];

      // Rotate section emphasis slightly while keeping summary up front for uniqueness
      const coreOrder = [...seed.sectionOrder];
      const atsPartnerId = `${slugify(seed.category)}-${slugify(seed.names[0])}`;

      list.push({
        id,
        name,
        category: seed.category,
        tags: [
          layout.replace(/-/g, ' '),
          density,
          isAtsLayout ? 'ATS-friendly' : 'Visual edition',
          headingFont,
        ],
        layout,
        atsFriendly: isAtsLayout,
        atsVariantId: isAtsLayout ? id : atsPartnerId,
        headingFont,
        bodyFont,
        accentColor: palette.accent,
        secondaryColor: palette.secondary,
        backgroundColor: palette.bg,
        sidebarBg: palette.sidebarBg,
        sidebarText: palette.sidebarText,
        headerBg: palette.headerBg,
        headerText: palette.headerText,
        textColor: palette.text,
        headerAlign,
        sectionDivider,
        bulletStyle,
        headingTransform,
        borderStyle,
        density,
        sidebarWidth: layout === 'sidebar-left' ? 32 : layout === 'sidebar-right' ? 30 : 31,
        photoPosition,
        photoShape,
        sectionOrder: coreOrder,
        description: `${seed.descPrefix} ${seed.category.toLowerCase()} applications.`,
      });
    });
  });

  return list;
}

export const RESUME_TEMPLATES: ResumeTemplateSpec[] = buildTemplates();

export const TEMPLATE_BY_ID: Record<string, ResumeTemplateSpec> = Object.fromEntries(
  RESUME_TEMPLATES.map((t) => [t.id, t]),
);

export const DEFAULT_TEMPLATE_ID = RESUME_TEMPLATES[0].id;

export function getTemplateById(id: string): ResumeTemplateSpec {
  return TEMPLATE_BY_ID[id] ?? RESUME_TEMPLATES[0];
}

export const FEATURED_TEMPLATE_IDS: string[] = [
  'professional-alden-classic',
  'modern-vektor-split',
  'minimalist-kyoto-air',
  'creative-atelier-studio',
  'technical-kernel-mono',
  'executive-vanguard-lead',
];

export const COVER_LETTER_TEMPLATES = [
  { id: 'editorial-letter', name: 'Editorial Serif', font: 'Source Serif 4', accent: '#1E3A8A', headerStyle: 'split' as const },
  { id: 'modern-stripe', name: 'Modern Accent Bar', font: 'Plus Jakarta Sans', accent: '#0D9488', headerStyle: 'banner' as const },
  { id: 'minimal-swiss', name: 'Minimal Swiss', font: 'Manrope', accent: '#0F172A', headerStyle: 'clean' as const },
  { id: 'executive-crest', name: 'Executive Monogram', font: 'Playfair Display', accent: '#334155', headerStyle: 'center' as const },
  { id: 'tech-clean', name: 'Technical Clean', font: 'IBM Plex Sans', accent: '#0369A1', headerStyle: 'sidebar' as const },
];
