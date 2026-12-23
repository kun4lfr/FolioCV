import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Moon,
  Sun,
} from 'lucide-react';
import {
  DEFAULT_RESUME_CUSTOMIZATION,
  SAMPLE_RESUME_GRADUATE,
  SAMPLE_RESUME_PRODUCT,
  SAMPLE_RESUME_SOFTWARE,
} from '../data/samples.ts';
import {
  FEATURED_TEMPLATE_IDS,
  RESUME_TEMPLATES,
  getTemplateById,
} from '../data/templates.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import { ResumeRenderer } from './ResumeRenderer.tsx';

const SAMPLE_PROFILES = [
  { id: 'eng', label: 'Software Engineer', data: SAMPLE_RESUME_SOFTWARE, templateId: 'technical-kernel-mono' },
  { id: 'pm', label: 'Product Director', data: SAMPLE_RESUME_PRODUCT, templateId: 'executive-vanguard-lead' },
  { id: 'grad', label: 'UX Researcher', data: SAMPLE_RESUME_GRADUATE, templateId: 'academic-oxford-thesis' },
];

const FAQS = [
  {
    q: 'Is FolioCraft truly free with no hidden charges or watermarks?',
    a: 'Yes. Every one of our 110 resume templates, unlimited saved resumes, AI writing tools, ATS checker, job description matcher, cover letter studio, and PDF/DOCX/TXT exports are completely free with zero watermarks or paywalls.',
  },
  {
    q: 'Do I need to supply my own AI API key?',
    a: 'No. AI features run securely through our server. To keep the shared service reliable for everyone, AI writing endpoints include a transparent limit of 30 requests per minute per user, while editing, templates, ATS checks, and exports have no rate limits.',
  },
  {
    q: 'Will switching templates erase any of my entered information?',
    a: 'Never. All content is stored in structured sections separate from the visual theme, so you can try any of the 110 layouts or switch to an ATS-friendly edition in one click without losing a line.',
  },
  {
    q: 'Is the ATS compatibility score a guarantee of getting hired?',
    a: 'No. Our ATS checker gives a transparent estimate across contact reachability, standard section headings, readable formatting, action verbs, and job description keyword overlap. Different employers configure different screening tools, so treat it as a practical quality check.',
  },
  {
    q: 'Does the AI invent experience or metrics I do not have?',
    a: 'No. Every AI helper is constrained to rewrite and structure only the facts you provide. Where a quantified metric could strengthen a bullet, it inserts placeholders like [X%] for you to review and edit honestly.',
  },
  {
    q: 'Can I export or delete all of my data?',
    a: 'Yes. From the Dashboard, signed-in users can export a complete JSON backup of their resumes, cover letters, saved designs, and ATS reports, or permanently delete their stored account data at any time.',
  },
];

export const LandingPage: React.FC = () => {
  const { setView, createResume, applyTemplateToActive, darkMode, toggleDarkMode, openAuthModal, user } = useStudioStore();
  const [selectedSample, setSelectedSample] = useState(SAMPLE_PROFILES[0]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const featuredTemplates = FEATURED_TEMPLATE_IDS.map((id) => getTemplateById(id));
  const previewTemplate = getTemplateById(selectedSample.templateId);

  const handleUseTemplate = async (templateId: string) => {
    await createResume({
      title: `${getTemplateById(templateId).name} Resume`,
      templateId,
      data: SAMPLE_RESUME_SOFTWARE,
    });
    setView('editor');
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Hero Section — Balanced 2-Column Split */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[1360px] px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-blue-700 dark:text-blue-400">
              Free forever · No watermarks · 110 unique templates
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.4rem,4.4vw,3.9rem)] font-bold leading-[1.06] tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Build an ATS-ready resume without paywalls or guesswork.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Draft from scratch or tailor for a specific role in a live A4 split-screen studio. Switch across 110 genuinely distinct layouts, check keyword alignment honestly, and export clean PDF, DOCX, and TXT files free of charge.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setView('editor')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-6 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Build My Resume
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setView('templates')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Explore Templates
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>PDF, DOCX &amp; Plain Text export</span>
              <span aria-hidden="true">·</span>
              <span>Zero credit limits</span>
              <span aria-hidden="true">·</span>
              <span>No account required to start</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[340px] lg:min-h-[440px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              <img
                src="/src/assets/images/hero_workspace_desk_1798041483363.jpg"
                alt="Printed A4 resumes arranged on a calm minimalist architectural desk"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs font-medium text-white/80">Live A4 Print Fidelity</p>
                  <p className="mt-0.5 font-display text-lg font-semibold">True 210 × 297 mm vector output</p>
                </div>
                <button
                  type="button"
                  onClick={() => setView('ats')}
                  className="rounded-lg bg-white/95 hover:bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors cursor-pointer"
                >
                  Run ATS Check
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width factual highlight strip */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
          <div className="mx-auto max-w-[1360px] px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { value: `${RESUME_TEMPLATES.length}`, label: 'Unique resume templates across 11 categories' },
              { value: '12', label: 'Distinct architectural page layouts' },
              { value: '$0', label: 'Cost across every tool, template, and export' },
              { value: '3 Formats', label: 'PDF, DOCX, and ATS plain text downloads' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Live Editor Preview with Realistic Sample Profiles */}
      <section className="mx-auto max-w-[1360px] px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">01. Live A4 Workspace</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Inspect realistic resumes rendered live in the browser.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {SAMPLE_PROFILES.map((profile) => {
              const active = selectedSample.id === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => setSelectedSample(profile)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {profile.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {selectedSample.data.personal.fullName}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">{selectedSample.data.personal.title}</p>
            </div>
            <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex justify-between gap-4">
                <span>Template</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{previewTemplate.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Category</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{previewTemplate.category}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Layout</span>
                <span className="font-medium text-slate-900 dark:text-slate-100 capitalize">{previewTemplate.layout.replace(/-/g, ' ')}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Fonts</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{previewTemplate.headingFont} / {previewTemplate.bodyFont}</span>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Every section can be dragged to reorder, hidden, edited live, or swapped to any other template without losing a single character.
            </p>
            <button
              type="button"
              onClick={async () => {
                await createResume({
                  title: `${selectedSample.label} Resume`,
                  templateId: selectedSample.templateId,
                  data: selectedSample.data,
                  targetRole: selectedSample.data.personal.title,
                });
                setView('editor');
              }}
              className="w-full rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Open This Sample in Editor
            </button>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-200/60 dark:bg-slate-900 p-4 sm:p-8 overflow-x-auto">
            <div className="mx-auto w-[794px] max-w-full origin-top shadow-md bg-white overflow-hidden">
              <ResumeRenderer
                data={selectedSample.data}
                template={previewTemplate}
                customization={{
                  ...DEFAULT_RESUME_CUSTOMIZATION,
                  headingFont: previewTemplate.headingFont,
                  bodyFont: previewTemplate.bodyFont,
                  accentColor: previewTemplate.accentColor,
                  headerAlign: previewTemplate.headerAlign,
                  sectionDivider: previewTemplate.sectionDivider,
                  bulletStyle: previewTemplate.bulletStyle,
                  photoPosition: previewTemplate.photoPosition,
                  photoShape: previewTemplate.photoShape,
                }}
                compact
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Templates */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[1360px] px-6 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">02. Curated Template Library</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Distinct layouts, never cloned shells.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setView('templates')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Browse all {RESUME_TEMPLATES.length} templates
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 flex flex-col gap-4 transition-colors hover:border-slate-400 dark:hover:border-slate-600"
              >
                <div className="relative aspect-[1/1.22] w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white">
                  <div className="absolute top-0 left-0 origin-top-left w-[794px] scale-[0.44] sm:scale-[0.41] lg:scale-[0.46] pointer-events-none">
                    <ResumeRenderer
                      data={SAMPLE_RESUME_SOFTWARE}
                      template={tpl}
                      customization={{
                        ...DEFAULT_RESUME_CUSTOMIZATION,
                        headingFont: tpl.headingFont,
                        bodyFont: tpl.bodyFont,
                        accentColor: tpl.accentColor,
                        headerAlign: tpl.headerAlign,
                        sectionDivider: tpl.sectionDivider,
                        bulletStyle: tpl.bulletStyle,
                        photoPosition: tpl.photoPosition,
                        photoShape: tpl.photoShape,
                      }}
                    />
                  </div>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">{tpl.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {tpl.category} · {tpl.layout.replace(/-/g, ' ')} · {tpl.atsFriendly ? 'ATS-friendly' : 'Visual'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUseTemplate(tpl.id)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-blue-700 hover:text-white hover:border-blue-700 dark:hover:bg-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Use Template
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works & Asymmetric Capabilities (AI + ATS Showcase) */}
      <section className="mx-auto max-w-[1360px] px-6 py-20 space-y-20">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">03. Workflow</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            From blank draft to job-specific application in three steps.
          </h2>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 dark:border-slate-800 pt-8">
            {[
              { step: '01. Draft & Structure', body: 'Start blank, load a realistic example, or let our grounded AI organize your real background notes into clean resume sections.' },
              { step: '02. Tailor & Check ATS', body: 'Upload an existing PDF/DOCX or paste a target job description to inspect missing keywords, weak verbs, and structural clarity.' },
              { step: '03. Export Anywhere Free', body: 'Download crisp print-ready A4 PDFs, formatted DOCX files, or plain text versions — with zero watermarks or export caps.' },
            ].map((item) => (
              <div key={item.step}>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">{item.step}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Asymmetric Bento Grid: AI & ATS Features */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Honest AI Assistance</p>
              <h3 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                Ten practical writing tools that never fabricate your experience.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Every suggestion stays editable and requires your approval before replacing text. When a bullet would benefit from a number, FolioCraft leaves a clear placeholder such as [X%] instead of inventing achievements.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                <span>· Complete resume draft generator</span>
                <span>· Professional summary variations</span>
                <span>· Bullet point achievement rewriter</span>
                <span>· Content &amp; weak-spot reviewer</span>
                <span>· Role-based skills suggestions</span>
                <span>· Project description writer</span>
                <span>· Grammar &amp; tense proofreader</span>
                <span>· Job description tailoring</span>
                <span>· Cover letter generator</span>
                <span>· Interview preparation notes</span>
              </div>
            </div>
            <div className="mt-8">
              <button
                type="button"
                onClick={() => setView('editor')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Try the AI writing panel
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-slate-900 text-slate-100 p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-blue-300">ATS Compatibility &amp; Job Matching</p>
              <h3 className="mt-2 font-display text-2xl font-bold">
                Know what parsers read before you submit.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Upload PDF, DOCX, or TXT files directly. Inspect extracted text, missing standard headings, passive verb frequency, and job-specific keyword overlap — with transparent explanations that scores are estimates, not guarantees.
              </p>
              <div className="mt-6 space-y-2.5 text-xs font-mono text-slate-300 border-t border-slate-800 pt-5 tabular-nums">
                <div className="flex justify-between"><span>Contact &amp; reachability</span><span>15 pts</span></div>
                <div className="flex justify-between"><span>Section structure</span><span>25 pts</span></div>
                <div className="flex justify-between"><span>Keyword alignment</span><span>25 pts</span></div>
                <div className="flex justify-between"><span>Action verbs &amp; evidence</span><span>20 pts</span></div>
                <div className="flex justify-between"><span>Length &amp; readability</span><span>15 pts</span></div>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setView('ats')}
                className="rounded-lg bg-white hover:bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition-colors cursor-pointer"
              >
                Open ATS Checker
              </button>
              <button
                type="button"
                onClick={() => setView('job-matcher')}
                className="rounded-lg border border-slate-700 hover:border-slate-500 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
              >
                Match Job Description
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[1360px] px-6 py-20">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">04. Real Outcomes</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Built for students, career switchers, and senior leads alike.
          </h2>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: 'Maya Chen',
                role: 'Director of Product Management · Meridian Workspace',
                avatar: '/src/assets/images/avatar_maya_chen_1798041484008.jpg',
                quote: 'After trimming redundant bullets and matching two director postings with the analyzer, I went from zero replies across 12 applications to 4 interviews in three weeks — without paying a cent.',
              },
              {
                name: 'Arjun Patel',
                role: 'Senior Software Engineer · Northstar Systems',
                avatar: '/src/assets/images/avatar_arjun_patel_1798041484123.jpg',
                quote: 'Exporting clean DOCX and vector A4 PDFs straight from the technical templates saved hours of wrestling with page margins. Switching between templates never broke my section order.',
              },
              {
                name: 'Claire Dubois',
                role: 'UX Researcher · London',
                avatar: '/src/assets/images/avatar_claire_dubois_1798041483362.jpg',
                quote: 'I kept separate academic CV and industry UX versions side by side. The AI bullet improver respected my research numbers instead of inventing fake metrics.',
              },
            ].map((item) => (
              <figure
                key={item.name}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-6 flex flex-col justify-between gap-6"
              >
                <blockquote className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  “{item.quote}”
                </blockquote>
                <figcaption className="flex items-center gap-3">
                  <img
                    src={item.avatar}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{item.role}</div>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 100% Free Forever Commitment (replaces paid pricing tiers) */}
      <section id="free-forever" className="mx-auto max-w-[1360px] px-6 py-20">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 md:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">05. Zero-Paywall Guarantee</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Completely free for everyone. No paid tiers.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                There are no subscriptions, trial timers, credit packs, locked templates, advertisements, or watermarks on your exported resumes. Every feature is open from the moment you arrive.
              </p>
              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-mono text-4xl font-bold tabular-nums text-slate-900 dark:text-slate-100">$0</span>
                <span className="text-sm text-slate-500 dark:text-slate-400">forever · no card required</span>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setView('editor')}
                  className="rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  Start Building Now
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={() => openAuthModal('signup')}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Create Free Account
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 pr-4">Capability</th>
                    <th className="py-3 px-4">Access</th>
                    <th className="py-3 pl-4 text-right">Usage Terms</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[
                    ['110 Resume Templates & ATS Editions', 'Included', 'Unlimited switching'],
                    ['Saved Resumes, Versions & Cover Letters', 'Included', 'Unlimited storage'],
                    ['PDF, DOCX & Plain Text Exports', 'Included', 'Unlimited · Zero watermark'],
                    ['ATS File Parser (PDF / DOCX / TXT)', 'Included', '5 MB max per upload'],
                    ['AI Writing, Tailoring & Interview Prep', 'Included', '30 requests / min fair limit'],
                    ['Data Export & Full Account Deletion', 'Included', 'Self-serve in Dashboard'],
                  ].map(([cap, acc, terms]) => (
                    <tr key={cap}>
                      <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">{cap}</td>
                      <td className="py-3 px-4 text-emerald-700 dark:text-emerald-400 font-medium">{acc}</td>
                      <td className="py-3 pl-4 text-right text-xs text-slate-500 dark:text-slate-400 tabular-nums">{terms}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-[920px] px-6 py-20">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">06. Questions</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Frequently asked questions
          </h2>

          <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-6 py-5 text-left cursor-pointer"
                  >
                    <span className="font-semibold text-sm sm:text-base text-slate-900 dark:text-slate-100">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400 pr-8">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <div className="mx-auto max-w-[1360px] px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">FolioCraft</div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Free forever AI resume studio. We never sell personal data or add watermarks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => setView('templates')} className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">Templates</button>
            <button type="button" onClick={() => setView('ats')} className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">ATS Checker</button>
            <button type="button" onClick={() => setView('job-matcher')} className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">Job Matcher</button>
            <button type="button" onClick={() => setView('cover-letters')} className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">Cover Letters</button>
            <button type="button" onClick={() => setView('privacy')} className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">Privacy &amp; Fair Limits</button>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {darkMode ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
