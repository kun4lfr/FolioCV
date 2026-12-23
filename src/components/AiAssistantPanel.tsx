import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { resumeDataToPlainText } from '../lib/resumeText.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import type { ResumeData } from '../types/resume.ts';

type AiToolKey =
  | 'summary'
  | 'bullet'
  | 'review'
  | 'skills'
  | 'project'
  | 'grammar'
  | 'draft'
  | 'interview';

interface AiAssistantPanelProps {
  data: ResumeData;
  targetRole: string;
  onChangeData: (next: ResumeData) => void;
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  data,
  targetRole,
  onChangeData,
}) => {
  const { pushToast } = useStudioStore();
  const [tool, setTool] = useState<AiToolKey>('summary');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Inputs
  const [roleInput, setRoleInput] = useState(targetRole || data.personal.title || '');
  const [tone, setTone] = useState<'concise' | 'executive' | 'technical' | 'fresh-graduate'>('concise');
  const [bulletInput, setBulletInput] = useState(data.experience[0]?.bullets[0] ?? '');
  const [projTitle, setProjTitle] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projNotes, setProjNotes] = useState('');
  const [grammarText, setGrammarText] = useState(data.summary);
  const [draftNotes, setDraftNotes] = useState('');

  // Outputs
  const [summaries, setSummaries] = useState<{ label: string; text: string }[]>([]);
  const [bulletResult, setBulletResult] = useState<{ options: string[]; note: string } | null>(null);
  const [reviewResult, setReviewResult] = useState<{
    strengths: string[];
    weaknesses: { section: string; issue: string; suggestion: string }[];
    careerSuggestions: string[];
    grammarFixes: { original: string; corrected: string; reason: string }[];
  } | null>(null);
  const [skillResult, setSkillResult] = useState<{
    technical: string[];
    tools: string[];
    soft: string[];
    languages: string[];
    reminder: string;
  } | null>(null);
  const [projectResult, setProjectResult] = useState<{ description: string; highlights: string[] } | null>(null);
  const [grammarResult, setGrammarResult] = useState<{
    correctedText: string;
    changes: { original: string; replacement: string; explanation: string }[];
  } | null>(null);
  const [interviewGuide, setInterviewGuide] = useState('');

  const callAi = async <T,>(url: string, body: Record<string, unknown>): Promise<T | null> => {
    setBusy(true);
    setError('');
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json.error || 'AI request failed. Please try again.');
      }
      return json as T;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleSummary = async () => {
    const expHighlights = data.experience
      .flatMap((e) => [`${e.role} at ${e.company}`, ...e.bullets])
      .slice(0, 10)
      .join('\n');
    const skills = [...data.skills.technical, ...data.skills.tools, ...data.skills.languages].join(', ');
    const res = await callAi<{ suggestions: { label: string; text: string }[] }>('/api/ai/summary', {
      targetRole: roleInput || 'Professional',
      currentSummary: data.summary,
      experienceHighlights: expHighlights,
      skills,
      tone,
    });
    if (res) setSummaries(res.suggestions ?? []);
  };

  const handleBullet = async () => {
    const res = await callAi<{ options: string[]; note: string }>('/api/ai/enhance-bullet', {
      bullet: bulletInput,
      role: roleInput || data.experience[0]?.role,
    });
    if (res) setBulletResult(res);
  };

  const handleReview = async () => {
    const res = await callAi<NonNullable<typeof reviewResult>>('/api/ai/improve-resume', {
      resumeText: resumeDataToPlainText(data),
      targetRole: roleInput,
    });
    if (res) setReviewResult(res);
  };

  const handleSkills = async () => {
    const existing = [...data.skills.technical, ...data.skills.tools, ...data.skills.languages, ...data.skills.soft].join(', ');
    const res = await callAi<NonNullable<typeof skillResult>>('/api/ai/skills', {
      targetRole: roleInput || 'Software Engineer',
      currentSkills: existing,
    });
    if (res) setSkillResult(res);
  };

  const handleProject = async () => {
    const res = await callAi<{ description: string; highlights: string[] }>('/api/ai/project-description', {
      title: projTitle,
      technologies: projTech,
      notes: projNotes,
    });
    if (res) setProjectResult(res);
  };

  const handleGrammar = async () => {
    const res = await callAi<NonNullable<typeof grammarResult>>('/api/ai/grammar', { text: grammarText });
    if (res) setGrammarResult(res);
  };

  const handleDraftResume = async () => {
    const res = await callAi<{
      fullName: string;
      title: string;
      email: string;
      phone: string;
      location: string;
      summary: string;
      experience: { company: string; role: string; location: string; startDate: string; endDate: string; bullets: string[]; technologies: string }[];
      education: { institution: string; degree: string; field: string; endDate: string; gpa: string }[];
      technicalSkills: string[];
      tools: string[];
      softSkills: string[];
      note: string;
    }>('/api/ai/generate-resume', {
      prompt: draftNotes,
      targetRole: roleInput,
    });
    if (!res) return;
    onChangeData({
      ...data,
      personal: {
        ...data.personal,
        fullName: res.fullName || data.personal.fullName,
        title: res.title || data.personal.title,
        email: res.email || data.personal.email,
        phone: res.phone || data.personal.phone,
        location: res.location || data.personal.location,
      },
      summary: res.summary || data.summary,
      experience: res.experience.length
        ? res.experience.map((e, i) => ({
            id: `ai-exp-${Date.now()}-${i}`,
            company: e.company,
            role: e.role,
            location: e.location,
            startDate: e.startDate,
            endDate: e.endDate,
            current: !e.endDate,
            bullets: e.bullets,
            technologies: e.technologies,
          }))
        : data.experience,
      education: res.education.length
        ? res.education.map((ed, i) => ({
            id: `ai-edu-${Date.now()}-${i}`,
            institution: ed.institution,
            degree: ed.degree,
            field: ed.field,
            startDate: '',
            endDate: ed.endDate,
            gpa: ed.gpa,
            coursework: '',
          }))
        : data.education,
      skills: {
        ...data.skills,
        technical: res.technicalSkills.length ? res.technicalSkills : data.skills.technical,
        tools: res.tools.length ? res.tools : data.skills.tools,
        soft: res.softSkills.length ? res.softSkills : data.skills.soft,
      },
    });
    pushToast('Structured draft applied — review every detail before exporting.', 'success');
  };

  const handleInterview = async () => {
    const res = await callAi<{ guide: string }>('/api/ai/interview-prep', {
      targetRole: roleInput || data.personal.title || 'Target Role',
      resumeText: resumeDataToPlainText(data),
    });
    if (res) setInterviewGuide(res.guide);
  };

  const addSkill = (cat: 'technical' | 'tools' | 'soft' | 'languages', skill: string) => {
    if (data.skills[cat].includes(skill)) return;
    onChangeData({
      ...data,
      skills: { ...data.skills, [cat]: [...data.skills[cat], skill] },
    });
    pushToast(`Added "${skill}" to ${cat} skills.`, 'success');
  };

  const tools: { id: AiToolKey; label: string }[] = [
    { id: 'summary', label: 'Summary' },
    { id: 'bullet', label: 'Bullets' },
    { id: 'review', label: 'Improver' },
    { id: 'skills', label: 'Skills' },
    { id: 'project', label: 'Projects' },
    { id: 'grammar', label: 'Grammar' },
    { id: 'draft', label: 'Draft From Notes' },
    { id: 'interview', label: 'Interview Prep' },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-400">
        Free server-side AI · Suggestions never invent facts and always require your click to apply.
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTool(t.id);
              setError('');
            }}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              tool === t.id
                ? 'bg-blue-700 text-white dark:bg-blue-600'
                : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Target Role</label>
        <input
          type="text"
          value={roleInput}
          onChange={(e) => setRoleInput(e.target.value)}
          placeholder="e.g. Senior Frontend Engineer"
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {tool === 'summary' && (
        <div className="space-y-3">
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as typeof tone)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          >
            <option value="concise">Concise &amp; balanced</option>
            <option value="executive">Executive &amp; strategic</option>
            <option value="technical">Technical &amp; hands-on</option>
            <option value="fresh-graduate">Fresh graduate</option>
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={handleSummary}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Generate 3 Summary Options
          </button>
          <div className="space-y-2.5">
            {summaries.map((s, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-white dark:bg-slate-950">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{s.label}</div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{s.text}</p>
                <button
                  type="button"
                  onClick={() => {
                    onChangeData({ ...data, summary: s.text });
                    pushToast('Applied summary option. Feel free to edit.', 'success');
                  }}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Use This Summary
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tool === 'bullet' && (
        <div className="space-y-3">
          <textarea
            rows={3}
            value={bulletInput}
            onChange={(e) => setBulletInput(e.target.value)}
            placeholder="Paste a rough responsibility, e.g. Helped build the new dashboard and fixed bugs."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleBullet}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Enhance Bullet Point
          </button>
          {bulletResult && (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-500">{bulletResult.note}</p>
              {bulletResult.options.map((opt, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-950 space-y-1.5">
                  <p className="text-xs text-slate-800 dark:text-slate-200">{opt}</p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(opt);
                      pushToast('Copied improved bullet to clipboard.', 'success');
                    }}
                    className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Copy Rewrite
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tool === 'review' && (
        <div className="space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleReview}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Review My Resume &amp; Career Path
          </button>
          {reviewResult && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 p-3">
                <div className="font-semibold text-emerald-800 dark:text-emerald-400 mb-1">Strengths</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                  {reviewResult.strengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 p-3 space-y-2">
                <div className="font-semibold text-amber-800 dark:text-amber-400">Areas to Strengthen</div>
                {reviewResult.weaknesses.map((w, i) => (
                  <div key={i}>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{w.section}: {w.issue}</div>
                    <div className="text-slate-600 dark:text-slate-400">{w.suggestion}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Career Suggestions</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {reviewResult.careerSuggestions.map((c, i) => <li key={i}>{c}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {tool === 'skills' && (
        <div className="space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleSkills}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Suggest Role-Relevant Skills
          </button>
          {skillResult && (
            <div className="space-y-3 text-xs">
              <p className="text-slate-500">{skillResult.reminder}</p>
              {(['technical', 'tools', 'languages', 'soft'] as const).map((cat) => (
                skillResult[cat].length > 0 && (
                  <div key={cat}>
                    <div className="font-semibold capitalize mb-1.5">{cat}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {skillResult[cat].map((sk) => (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => addSkill(cat, sk)}
                          className="rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 hover:bg-blue-700 hover:text-white hover:border-blue-700 cursor-pointer"
                        >
                          + {sk}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              ))}
            </div>
          )}
        </div>
      )}

      {tool === 'project' && (
        <div className="space-y-2.5">
          <input
            type="text"
            value={projTitle}
            onChange={(e) => setProjTitle(e.target.value)}
            placeholder="Project title"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={projTech}
            onChange={(e) => setProjTech(e.target.value)}
            placeholder="Technologies used"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <textarea
            rows={3}
            value={projNotes}
            onChange={(e) => setProjNotes(e.target.value)}
            placeholder="Brief factual notes about what you built and the result..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleProject}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Generate Description
          </button>
          {projectResult && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2 text-xs bg-white dark:bg-slate-950">
              <p className="text-slate-700 dark:text-slate-300">{projectResult.description}</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                {projectResult.highlights.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
              <button
                type="button"
                onClick={() => {
                  onChangeData({
                    ...data,
                    projects: [
                      ...data.projects,
                      {
                        id: `proj-${Date.now()}`,
                        title: projTitle,
                        description: projectResult.description,
                        technologies: projTech,
                        githubUrl: '',
                        liveUrl: '',
                        highlights: projectResult.highlights,
                      },
                    ],
                  });
                  pushToast('Added project to your resume.', 'success');
                }}
                className="font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Add to Projects Section
              </button>
            </div>
          )}
        </div>
      )}

      {tool === 'grammar' && (
        <div className="space-y-3">
          <textarea
            rows={4}
            value={grammarText}
            onChange={(e) => setGrammarText(e.target.value)}
            placeholder="Paste any paragraph or summary to check grammar and clarity..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleGrammar}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Check Grammar
          </button>
          {grammarResult && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2 text-xs bg-white dark:bg-slate-950">
              <div className="font-semibold">Proofread Version</div>
              <p className="text-slate-700 dark:text-slate-300">{grammarResult.correctedText}</p>
              {grammarResult.changes.length > 0 && (
                <ul className="border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1 text-slate-500">
                  {grammarResult.changes.map((c, i) => (
                    <li key={i}>“{c.original}” → “{c.replacement}” ({c.explanation})</li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                onClick={() => {
                  onChangeData({ ...data, summary: grammarResult.correctedText });
                  pushToast('Updated summary with proofread text.', 'success');
                }}
                className="font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Replace Summary with Proofread Text
              </button>
            </div>
          )}
        </div>
      )}

      {tool === 'draft' && (
        <div className="space-y-3">
          <textarea
            rows={5}
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
            placeholder="Paste your raw notes: name, contact, past jobs, degrees, real skills, and accomplishments. Missing fields remain blank."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleDraftResume}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Structure Resume from My Notes
          </button>
        </div>
      )}

      {tool === 'interview' && (
        <div className="space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleInterview}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Generate Interview Prep Guide
          </button>
          {interviewGuide && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-950 text-xs whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-slate-300 max-h-96 overflow-y-auto studio-scroll">
              {interviewGuide}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
