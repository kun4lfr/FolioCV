import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  FileText,
  GripVertical,
  History,
  LayoutTemplate,
  Plus,
  Printer,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { exportResumeAsDocx, exportResumeAsTxt, triggerPrintPdf } from '../lib/exporters.ts';
import { authFetch } from '../lib/firebase.ts';
import { RESUME_TEMPLATES, getTemplateById } from '../data/templates.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import {
  ALL_SECTION_KEYS,
  SECTION_LABELS,
  type ExperienceItem,
  type ResumeData,
  type ResumeSectionKey,
  type SimpleEntry,
} from '../types/resume.ts';
import { AiAssistantPanel } from './AiAssistantPanel.tsx';
import { CustomizationPanel } from './CustomizationPanel.tsx';
import { ResumeRenderer } from './ResumeRenderer.tsx';

type EditorTab = 'content' | 'sections' | 'design' | 'ai';

function CommaListInput({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{label}</label>
      <input
        type="text"
        value={values.join(', ')}
        onChange={(e) =>
          onChange(
            e.target.value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          )
        }
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
      />
    </div>
  );
}

export const ResumeEditor: React.FC = () => {
  const {
    getActiveResume,
    updateActiveResume,
    applyTemplateToActive,
    saveStatus,
    user,
    openAuthModal,
    setView,
    pushToast,
  } = useStudioStore();

  const active = getActiveResume();
  const [tab, setTab] = useState<EditorTab>('content');
  const [activeSection, setActiveSection] = useState<'personal' | ResumeSectionKey>('personal');
  const [zoom, setZoom] = useState(0.82);
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);

  if (!active) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h2 className="font-display text-2xl font-bold">No active resume</h2>
        <button
          type="button"
          onClick={() => setView('dashboard')}
          className="mt-4 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  const template = getTemplateById(active.templateId);
  const data = active.data;
  const fullOrder: ResumeSectionKey[] = [
    ...data.sectionOrder,
    ...ALL_SECTION_KEYS.filter((k) => !data.sectionOrder.includes(k)),
  ];

  const setData = (next: ResumeData) => updateActiveResume({ data: next });

  const moveSection = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= fullOrder.length) return;
    const copy = [...fullOrder];
    const [item] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, item);
    setData({ ...data, sectionOrder: copy });
  };

  const toggleSectionVisibility = (sec: ResumeSectionKey) => {
    const hidden = data.hiddenSections.includes(sec);
    setData({
      ...data,
      hiddenSections: hidden
        ? data.hiddenSections.filter((s) => s !== sec)
        : [...data.hiddenSections, sec],
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      pushToast('Please choose an image smaller than 1.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      updateActiveResume({
        data: { ...data, personal: { ...data.personal, photoDataUrl: result } },
        customization: {
          ...active.customization,
          photoPosition: active.customization.photoPosition === 'hidden' ? 'right' : active.customization.photoPosition,
        },
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSnapshot = async () => {
    if (!user || typeof active.id !== 'number') {
      openAuthModal('login');
      pushToast('Sign in free to store named version snapshots in PostgreSQL.', 'info');
      return;
    }
    const label = `Snapshot ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const resp = await authFetch(`/api/resumes/${active.id}/versions`, {
      method: 'POST',
      body: JSON.stringify({
        label,
        templateId: active.templateId,
        data: active.data,
        customization: active.customization,
      }),
    });
    if (resp.ok) {
      pushToast('Saved version snapshot.', 'success');
    } else {
      pushToast('Could not save version snapshot.', 'error');
    }
  };

  const handleDocx = async () => {
    setExportingDocx(true);
    try {
      await exportResumeAsDocx(active.data, active.title, template, active.customization);
      pushToast('Downloaded clean DOCX file.', 'success');
    } finally {
      setExportingDocx(false);
    }
  };

  const updateExperienceList = (key: 'experience' | 'internships', list: ExperienceItem[]) => {
    setData({ ...data, [key]: list });
  };

  const renderExperienceEditor = (key: 'experience' | 'internships', label: string) => {
    const list = data[key];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{label}</h3>
          <button
            type="button"
            onClick={() =>
              updateExperienceList(key, [
                ...list,
                {
                  id: `${key}-${Date.now()}`,
                  company: '',
                  role: '',
                  location: '',
                  startDate: '',
                  endDate: '',
                  current: false,
                  bullets: [''],
                  technologies: '',
                },
              ])
            }
            className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        {list.length === 0 && (
          <p className="text-xs text-slate-500">No entries yet. Click Add to include a role.</p>
        )}

        {list.map((item, idx) => (
          <div key={item.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 bg-slate-50/50 dark:bg-slate-900/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {item.role || `Entry ${idx + 1}`}
              </span>
              <button
                type="button"
                aria-label="Remove entry"
                onClick={() => updateExperienceList(key, list.filter((e) => e.id !== item.id))}
                className="text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={item.role}
                onChange={(e) => updateExperienceList(key, list.map((x) => x.id === item.id ? { ...x, role: e.target.value } : x))}
                placeholder="Job title"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={item.company}
                onChange={(e) => updateExperienceList(key, list.map((x) => x.id === item.id ? { ...x, company: e.target.value } : x))}
                placeholder="Company"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={item.location}
                onChange={(e) => updateExperienceList(key, list.map((x) => x.id === item.id ? { ...x, location: e.target.value } : x))}
                placeholder="Location"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="month"
                  value={item.startDate}
                  onChange={(e) => updateExperienceList(key, list.map((x) => x.id === item.id ? { ...x, startDate: e.target.value } : x))}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                />
                <input
                  type="month"
                  disabled={item.current}
                  value={item.endDate}
                  onChange={(e) => updateExperienceList(key, list.map((x) => x.id === item.id ? { ...x, endDate: e.target.value } : x))}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs disabled:opacity-50"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={item.current}
                onChange={(e) => updateExperienceList(key, list.map((x) => x.id === item.id ? { ...x, current: e.target.checked } : x))}
              />
              Currently working here
            </label>
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500">Responsibilities &amp; Achievements (one per line)</div>
              <textarea
                rows={4}
                value={item.bullets.join('\n')}
                onChange={(e) =>
                  updateExperienceList(
                    key,
                    list.map((x) => x.id === item.id ? { ...x, bullets: e.target.value.split('\n') } : x),
                  )
                }
                placeholder="Delivered feature X reducing latency by [X%]..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs leading-relaxed"
              />
            </div>
            <input
              type="text"
              value={item.technologies}
              onChange={(e) => updateExperienceList(key, list.map((x) => x.id === item.id ? { ...x, technologies: e.target.value } : x))}
              placeholder="Skills & technologies used"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
            />
          </div>
        ))}
      </div>
    );
  };

  const renderSimpleListEditor = (
    key: 'certifications' | 'achievements' | 'publications' | 'volunteer' | 'extracurricular' | 'awards',
    subtitlePlaceholder: string,
  ) => {
    const list: SimpleEntry[] = data[key];
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{SECTION_LABELS[key]}</h3>
          <button
            type="button"
            onClick={() =>
              setData({
                ...data,
                [key]: [...list, { id: `${key}-${Date.now()}`, title: '', subtitle: '', date: '', description: '' }],
              })
            }
            className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
        {list.length === 0 && <p className="text-xs text-slate-500">No items added yet.</p>}
        {list.map((entry) => (
          <div key={entry.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/50 dark:bg-slate-900/50">
            <div className="flex gap-2">
              <input
                type="text"
                value={entry.title}
                onChange={(e) => setData({ ...data, [key]: list.map((x) => x.id === entry.id ? { ...x, title: e.target.value } : x) })}
                placeholder="Title"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                aria-label="Remove item"
                onClick={() => setData({ ...data, [key]: list.filter((x) => x.id !== entry.id) })}
                className="text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={entry.subtitle}
                onChange={(e) => setData({ ...data, [key]: list.map((x) => x.id === entry.id ? { ...x, subtitle: e.target.value } : x) })}
                placeholder={subtitlePlaceholder}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={entry.date}
                onChange={(e) => setData({ ...data, [key]: list.map((x) => x.id === entry.id ? { ...x, date: e.target.value } : x) })}
                placeholder="Date (e.g. 2025-04)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
            </div>
            <textarea
              rows={2}
              value={entry.description}
              onChange={(e) => setData({ ...data, [key]: list.map((x) => x.id === entry.id ? { ...x, description: e.target.value } : x) })}
              placeholder="Short description or outcome..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
            />
          </div>
        ))}
      </div>
    );
  };

  const renderSectionForm = () => {
    if (activeSection === 'personal') {
      return (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Personal Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['fullName', 'Full name', 'Arjun Patel'],
              ['title', 'Professional title', 'Senior Software Engineer'],
              ['email', 'Email', 'name@example.com'],
              ['phone', 'Phone', '+1 (415) 555-0194'],
              ['location', 'Location', 'San Francisco, CA'],
              ['linkedin', 'LinkedIn', 'linkedin.com/in/yourname'],
              ['github', 'GitHub', 'github.com/yourname'],
              ['portfolio', 'Portfolio website', 'yourname.dev'],
            ].map(([field, label, ph]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{label}</label>
                <input
                  type="text"
                  value={data.personal[field as keyof typeof data.personal]}
                  onChange={(e) =>
                    setData({ ...data, personal: { ...data.personal, [field]: e.target.value } })
                  }
                  placeholder={ph}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <label className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
              Upload Optional Photo
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
            {data.personal.photoDataUrl && (
              <button
                type="button"
                onClick={() => setData({ ...data, personal: { ...data.personal, photoDataUrl: '' } })}
                className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
              >
                Remove Photo
              </button>
            )}
          </div>
        </div>
      );
    }

    if (activeSection === 'summary') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Professional Summary</h3>
            <button
              type="button"
              onClick={() => setTab('ai')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Get AI Suggestions
            </button>
          </div>
          <textarea
            rows={5}
            value={data.summary}
            onChange={(e) => setData({ ...data, summary: e.target.value })}
            placeholder="Summarize your core strengths, domain focus, and verified outcomes in 2–4 lines."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs leading-relaxed"
          />
        </div>
      );
    }

    if (activeSection === 'experience') return renderExperienceEditor('experience', 'Work Experience');
    if (activeSection === 'internships') return renderExperienceEditor('internships', 'Internships');

    if (activeSection === 'education') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Education</h3>
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  education: [
                    ...data.education,
                    { id: `edu-${Date.now()}`, institution: '', degree: '', field: '', startDate: '', endDate: '', gpa: '', coursework: '' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          {data.education.map((edu) => (
            <div key={edu.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex justify-between gap-2">
                <input
                  type="text"
                  value={edu.institution}
                  onChange={(e) => setData({ ...data, education: data.education.map((x) => x.id === edu.id ? { ...x, institution: e.target.value } : x) })}
                  placeholder="University / Institution"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setData({ ...data, education: data.education.filter((x) => x.id !== edu.id) })}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={edu.degree}
                  onChange={(e) => setData({ ...data, education: data.education.map((x) => x.id === edu.id ? { ...x, degree: e.target.value } : x) })}
                  placeholder="Degree (e.g. B.S.)"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={edu.field}
                  onChange={(e) => setData({ ...data, education: data.education.map((x) => x.id === edu.id ? { ...x, field: e.target.value } : x) })}
                  placeholder="Field of study"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="month"
                  value={edu.endDate}
                  onChange={(e) => setData({ ...data, education: data.education.map((x) => x.id === edu.id ? { ...x, endDate: e.target.value } : x) })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={edu.gpa}
                  onChange={(e) => setData({ ...data, education: data.education.map((x) => x.id === edu.id ? { ...x, gpa: e.target.value } : x) })}
                  placeholder="CGPA / Grade"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
              </div>
              <input
                type="text"
                value={edu.coursework}
                onChange={(e) => setData({ ...data, education: data.education.map((x) => x.id === edu.id ? { ...x, coursework: e.target.value } : x) })}
                placeholder="Relevant coursework (optional)"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      );
    }

    if (activeSection === 'skills') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Skills &amp; Technologies</h3>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={data.skills.showProficiency}
                onChange={(e) => setData({ ...data, skills: { ...data.skills, showProficiency: e.target.checked } })}
              />
              Show levels
            </label>
          </div>
          <CommaListInput label="Technical skills (comma-separated)" values={data.skills.technical} onChange={(technical) => setData({ ...data, skills: { ...data.skills, technical } })} placeholder="System Design, REST APIs, Accessibility" />
          <CommaListInput label="Programming languages" values={data.skills.languages} onChange={(languages) => setData({ ...data, skills: { ...data.skills, languages } })} placeholder="TypeScript, Python, SQL" />
          <CommaListInput label="Tools & frameworks" values={data.skills.tools} onChange={(tools) => setData({ ...data, skills: { ...data.skills, tools } })} placeholder="React, Node.js, PostgreSQL, Docker" />
          <CommaListInput label="Soft skills" values={data.skills.soft} onChange={(soft) => setData({ ...data, skills: { ...data.skills, soft } })} placeholder="Mentorship, Planning, Written Communication" />
        </div>
      );
    }

    if (activeSection === 'projects') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Projects</h3>
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  projects: [...data.projects, { id: `proj-${Date.now()}`, title: '', description: '', technologies: '', githubUrl: '', liveUrl: '', highlights: [] }],
                })
              }
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          {data.projects.map((p) => (
            <div key={p.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={p.title}
                  onChange={(e) => setData({ ...data, projects: data.projects.map((x) => x.id === p.id ? { ...x, title: e.target.value } : x) })}
                  placeholder="Project title"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setData({ ...data, projects: data.projects.filter((x) => x.id !== p.id) })}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={p.technologies}
                onChange={(e) => setData({ ...data, projects: data.projects.map((x) => x.id === p.id ? { ...x, technologies: e.target.value } : x) })}
                placeholder="Technologies used"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <textarea
                rows={2}
                value={p.description}
                onChange={(e) => setData({ ...data, projects: data.projects.map((x) => x.id === p.id ? { ...x, description: e.target.value } : x) })}
                placeholder="Project summary..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={p.githubUrl}
                  onChange={(e) => setData({ ...data, projects: data.projects.map((x) => x.id === p.id ? { ...x, githubUrl: e.target.value } : x) })}
                  placeholder="GitHub link"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={p.liveUrl}
                  onChange={(e) => setData({ ...data, projects: data.projects.map((x) => x.id === p.id ? { ...x, liveUrl: e.target.value } : x) })}
                  placeholder="Live URL"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={p.highlights.join('\n')}
                onChange={(e) => setData({ ...data, projects: data.projects.map((x) => x.id === p.id ? { ...x, highlights: e.target.value.split('\n') } : x) })}
                placeholder="Key achievements (one per line)"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      );
    }

    if (activeSection === 'languages') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Languages</h3>
            <button
              type="button"
              onClick={() => setData({ ...data, languages: [...data.languages, { id: `lang-${Date.now()}`, name: '', proficiency: 'Fluent' }] })}
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          {data.languages.map((lang) => (
            <div key={lang.id} className="flex gap-2">
              <input
                type="text"
                value={lang.name}
                onChange={(e) => setData({ ...data, languages: data.languages.map((x) => x.id === lang.id ? { ...x, name: e.target.value } : x) })}
                placeholder="Language"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={lang.proficiency}
                onChange={(e) => setData({ ...data, languages: data.languages.map((x) => x.id === lang.id ? { ...x, proficiency: e.target.value } : x) })}
                placeholder="Proficiency"
                className="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => setData({ ...data, languages: data.languages.filter((x) => x.id !== lang.id) })}
                className="text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      );
    }

    if (activeSection === 'interests') {
      return (
        <CommaListInput
          label="Interests (comma-separated)"
          values={data.interests}
          onChange={(interests) => setData({ ...data, interests })}
          placeholder="Open-source software, hiking, photography"
        />
      );
    }

    if (activeSection === 'references') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">References</h3>
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  references: [...data.references, { id: `ref-${Date.now()}`, name: '', role: '', company: '', contact: '' }],
                })
              }
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          {data.references.map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={r.name}
                  onChange={(e) => setData({ ...data, references: data.references.map((x) => x.id === r.id ? { ...x, name: e.target.value } : x) })}
                  placeholder="Full name"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <button type="button" onClick={() => setData({ ...data, references: data.references.filter((x) => x.id !== r.id) })} className="text-slate-400 hover:text-rose-600 cursor-pointer">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={r.role}
                  onChange={(e) => setData({ ...data, references: data.references.map((x) => x.id === r.id ? { ...x, role: e.target.value } : x) })}
                  placeholder="Title"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={r.company}
                  onChange={(e) => setData({ ...data, references: data.references.map((x) => x.id === r.id ? { ...x, company: e.target.value } : x) })}
                  placeholder="Company"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
              </div>
              <input
                type="text"
                value={r.contact}
                onChange={(e) => setData({ ...data, references: data.references.map((x) => x.id === r.id ? { ...x, contact: e.target.value } : x) })}
                placeholder="Email or phone"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      );
    }

    if (activeSection === 'certifications') return renderSimpleListEditor('certifications', 'Issuing organization');
    if (activeSection === 'achievements') return renderSimpleListEditor('achievements', 'Organization or context');
    if (activeSection === 'publications') return renderSimpleListEditor('publications', 'Journal / Conference');
    if (activeSection === 'volunteer') return renderSimpleListEditor('volunteer', 'Organization');
    if (activeSection === 'extracurricular') return renderSimpleListEditor('extracurricular', 'Club / Activity');
    return renderSimpleListEditor('awards', 'Granting body');
  };

  const saveText =
    saveStatus === 'saving'
      ? 'Saving...'
      : saveStatus === 'saved'
        ? 'Saved to cloud'
        : saveStatus === 'local'
          ? 'Saved locally'
          : saveStatus === 'error'
            ? 'Save error'
            : 'Ready';

  return (
    <div className="flex flex-col min-h-[calc(100vh-58px)]">
      {/* Editor Toolbar */}
      <div className="no-print border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 py-2.5">
        <div className="mx-auto max-w-[1600px] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <input
              type="text"
              value={active.title}
              onChange={(e) => updateActiveResume({ title: e.target.value })}
              aria-label="Resume title"
              className="w-48 sm:w-64 rounded-md border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-blue-600 bg-transparent px-2 py-1 text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none truncate"
            />
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {saveText}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Switch resume template"
              value={active.templateId}
              onChange={(e) => {
                applyTemplateToActive(e.target.value);
                pushToast(`Switched to ${getTemplateById(e.target.value).name}.`, 'success');
              }}
              className="max-w-[180px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium"
            >
              {RESUME_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setView('templates')}
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LayoutTemplate className="h-3.5 w-3.5" /> Gallery
            </button>

            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <History className="h-3.5 w-3.5" /> Snapshot
            </button>

            <button
              type="button"
              onClick={() => exportResumeAsTxt(active.data, active.title, active.customization)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" /> TXT
            </button>

            <button
              type="button"
              disabled={exportingDocx}
              onClick={handleDocx}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" /> DOCX
            </button>

            <button
              type="button"
              onClick={triggerPrintPdf}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Download PDF
            </button>
          </div>
        </div>

        {/* Mobile pane switcher */}
        <div className="flex lg:hidden mt-2.5 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMobilePane('edit')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${mobilePane === 'edit' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Edit Form
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${mobilePane === 'preview' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Live Preview
          </button>
        </div>
      </div>

      {/* Main Split-Screen Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Editing Panel */}
        <aside
          className={`no-print lg:col-span-5 xl:col-span-4 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col lg:h-[calc(100vh-114px)] ${
            mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Tabs */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 px-3">
            {([
              ['content', 'Content'],
              ['sections', 'Reorder'],
              ['design', 'Customize'],
              ['ai', 'AI Tools'],
            ] as [EditorTab, string][]).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  tab === id
                    ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 studio-scroll">
            {tab === 'content' && (
              <div className="space-y-5">
                <div className="flex flex-wrap gap-1.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveSection('personal')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                      activeSection === 'personal'
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Personal
                  </button>
                  {fullOrder.map((sec) => {
                    const isHidden = data.hiddenSections.includes(sec);
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setActiveSection(sec)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                          activeSection === sec
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-semibold'
                            : isHidden
                              ? 'border border-dashed border-slate-300 dark:border-slate-700 text-slate-400'
                              : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {SECTION_LABELS[sec].replace('Professional ', '').replace('Work ', '').replace('Volunteer ', 'Vol. ').replace('Extracurricular Activities', 'Extracurricular').replace(' & Technologies', '').replace(' & Honors', '').replace('Key ', '')}
                      </button>
                    );
                  })}
                </div>
                {renderSectionForm()}
              </div>
            )}

            {tab === 'sections' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Drag rows (or use arrows) to reorder sections live. Click the eye icon to hide or show any section.
                </p>
                <div className="space-y-1.5">
                  {fullOrder.map((sec, idx) => {
                    const hidden = data.hiddenSections.includes(sec);
                    return (
                      <div
                        key={sec}
                        draggable
                        onDragStart={() => setDragIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIndex !== null && dragIndex !== idx) {
                            moveSection(dragIndex, idx);
                          }
                          setDragIndex(null);
                        }}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                          dragIndex === idx
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical className="h-3.5 w-3.5 text-slate-400 cursor-grab shrink-0" />
                          <span className={`font-medium truncate ${hidden ? 'text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200'}`}>
                            {SECTION_LABELS[sec]}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Move ${SECTION_LABELS[sec]} up`}
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, idx - 1)}
                            className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${SECTION_LABELS[sec]} down`}
                            disabled={idx === fullOrder.length - 1}
                            onClick={() => moveSection(idx, idx + 1)}
                            className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={hidden ? `Show ${SECTION_LABELS[sec]}` : `Hide ${SECTION_LABELS[sec]}`}
                            onClick={() => toggleSectionVisibility(sec)}
                            className="p-1 text-slate-400 hover:text-blue-700 cursor-pointer"
                          >
                            {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'design' && (
              <CustomizationPanel
                customization={active.customization}
                templateId={active.templateId}
                onChange={(customization) => updateActiveResume({ customization })}
              />
            )}

            {tab === 'ai' && (
              <AiAssistantPanel
                data={active.data}
                targetRole={active.targetRole ?? active.data.personal.title}
                onChangeData={setData}
              />
            )}
          </div>
        </aside>

        {/* Right Live A4 Preview Canvas */}
        <section
          className={`lg:col-span-7 xl:col-span-8 bg-slate-200/75 dark:bg-slate-900 flex flex-col lg:h-[calc(100vh-114px)] ${
            mobilePane === 'edit' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Preview Controls */}
          <div className="no-print flex items-center justify-between gap-4 border-b border-slate-300/70 dark:border-slate-800 px-5 py-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="truncate">
              {template.name} · {template.category} · {template.atsFriendly ? 'ATS-friendly' : 'Visual edition'} · A4 (210 × 297 mm)
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {!template.atsFriendly && template.atsVariantId !== template.id && (
                <button
                  type="button"
                  onClick={() => {
                    applyTemplateToActive(template.atsVariantId);
                    pushToast('Switched to ATS-friendly single-column edition.', 'success');
                  }}
                  className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                >
                  Switch to ATS Version
                </button>
              )}
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                className="p-1 rounded hover:bg-slate-300/50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                className="p-1 rounded hover:bg-slate-300/50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-6 sm:p-10 studio-scroll">
            <div
              className="print-only-canvas mx-auto shadow-xl bg-white origin-top transition-transform duration-150"
              style={{
                width: '210mm',
                transform: `scale(${zoom})`,
                marginBottom: `${(zoom - 1) * 297}mm`,
              }}
            >
              <ResumeRenderer
                data={active.data}
                template={template}
                customization={active.customization}
                onSectionClick={(sec) => {
                  setTab('content');
                  setActiveSection(sec);
                }}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
