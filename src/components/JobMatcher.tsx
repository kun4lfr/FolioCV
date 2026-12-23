import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { resumeDataToPlainText } from '../lib/resumeText.ts';
import { useStudioStore } from '../store/useStudioStore.ts';

interface TailorResult {
  requiredSkills: string[];
  preferredQualifications: string[];
  importantKeywords: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  tailoredSummary: string;
  suggestions: string[];
}

export const JobMatcher: React.FC = () => {
  const { resumes, getActiveResume, createResume, setView, pushToast } = useStudioStore();
  const active = getActiveResume();
  const [selectedId, setSelectedId] = useState(String(active?.id ?? ''));
  const [jobTitle, setJobTitle] = useState('');
  const [jd, setJd] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TailorResult | null>(null);

  const selectedResume = resumes.find((r) => String(r.id) === selectedId) ?? active;

  const handleAnalyze = async () => {
    if (!selectedResume) return;
    setBusy(true);
    setError('');
    try {
      const resp = await fetch('/api/ai/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: resumeDataToPlainText(selectedResume.data),
          jobDescription: jd,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Analysis failed.');
      setResult(json as TailorResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze job description.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTailoredVersion = async () => {
    if (!selectedResume || !result) return;
    await createResume({
      title: `${selectedResume.title} — ${jobTitle || 'Tailored'}`,
      templateId: selectedResume.templateId,
      targetRole: jobTitle || selectedResume.targetRole || undefined,
      parentResumeId: selectedResume.id,
      data: {
        ...structuredClone(selectedResume.data),
        summary: result.tailoredSummary || selectedResume.data.summary,
      },
    });
    pushToast('Created a tailored resume version — original remains untouched.', 'success');
    setView('editor');
  };

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 space-y-8">
      <div className="pb-8 border-b border-slate-200 dark:border-slate-800">
        <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Honest Keyword Alignment · Never Fabricates Skills</p>
        <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Job Description Analyzer
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Paste any job posting to extract required skills, compare against your real experience, and create a tailored copy without adding claims you do not possess.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Source Resume</label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            >
              {resumes.map((r) => <option key={String(r.id)} value={String(r.id)}>{r.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Target Job Title (for version naming)</label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Staff Frontend Engineer at Acme"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Paste Job Description</label>
            <textarea
              rows={9}
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the full role responsibilities, required skills, and preferred qualifications..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs leading-relaxed"
            />
          </div>
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 dark:bg-rose-950/50 dark:border-rose-900 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}
          <button
            type="button"
            disabled={busy || jd.trim().length < 20}
            onClick={handleAnalyze}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Analyze &amp; Compare
          </button>
        </div>

        <div className="lg:col-span-7">
          {!result ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
              <h3 className="font-display text-lg font-bold">No job description analyzed yet</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Paste a posting on the left to extract requirements and generate a truthful tailored resume version.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-2">Required Skills</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {result.requiredSkills.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-2">Preferred Qualifications</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {result.preferredQualifications.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-slate-100 dark:border-slate-800 pt-5 text-xs">
                <div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">Matched Keywords</div>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-300">{result.matchedKeywords.join(' · ') || 'None'}</p>
                </div>
                <div>
                  <div className="font-bold text-rose-700 dark:text-rose-400 mb-1.5">Missing Keywords (Add only if true)</div>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-300">{result.missingKeywords.join(' · ') || 'None'}</p>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">Suggested Tailored Summary</h3>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 rounded-lg bg-slate-50 dark:bg-slate-950 p-3.5 border border-slate-200 dark:border-slate-800">
                  {result.tailoredSummary}
                </p>
                <button
                  type="button"
                  onClick={handleCreateTailoredVersion}
                  className="mt-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Create Tailored Resume Version
                </button>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 text-xs space-y-1.5">
                <h3 className="font-bold text-slate-900 dark:text-slate-100">Improvement Suggestions</h3>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {result.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
