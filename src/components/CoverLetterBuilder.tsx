import React, { useState } from 'react';
import { Loader2, Plus, Printer, Trash2 } from 'lucide-react';
import { SAMPLE_COVER_LETTER } from '../data/samples.ts';
import { COVER_LETTER_TEMPLATES } from '../data/templates.ts';
import { triggerPrintPdf } from '../lib/exporters.ts';
import { resumeDataToPlainText } from '../lib/resumeText.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import type { CoverLetterData } from '../types/resume.ts';

export const CoverLetterBuilder: React.FC = () => {
  const {
    coverLetters,
    createCoverLetter,
    updateCoverLetter,
    deleteCoverLetter,
    getActiveResume,
    pushToast,
  } = useStudioStore();

  const activeResume = getActiveResume();
  const [selectedId, setSelectedId] = useState<string | number>(coverLetters[0]?.id ?? '');
  const [jobDesc, setJobDesc] = useState('');
  const [tone, setTone] = useState<'professional' | 'warm' | 'direct'>('professional');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const current = coverLetters.find((l) => String(l.id) === String(selectedId)) ?? coverLetters[0] ?? null;

  const handleNewLetter = async () => {
    const p = activeResume?.data.personal;
    const base: CoverLetterData = {
      ...structuredClone(SAMPLE_COVER_LETTER),
      senderName: p?.fullName || '',
      senderTitle: p?.title || '',
      senderEmail: p?.email || '',
      senderPhone: p?.phone || '',
      senderLocation: p?.location || '',
      companyName: '',
      jobTitle: '',
      date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    };
    const created = await createCoverLetter('New Cover Letter', COVER_LETTER_TEMPLATES[0].id, base, activeResume?.id ?? null);
    setSelectedId(created.id);
    pushToast('Created new cover letter.', 'success');
  };

  const patchData = (patch: Partial<CoverLetterData>) => {
    if (!current) return;
    void updateCoverLetter(current.id, { data: { ...current.data, ...patch } });
  };

  const handleAiGenerate = async () => {
    if (!current) return;
    setBusy(true);
    setError('');
    try {
      const resp = await fetch('/api/ai/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: activeResume ? resumeDataToPlainText(activeResume.data) : '',
          companyName: current.data.companyName || 'the company',
          jobTitle: current.data.jobTitle || 'the role',
          jobDescription: jobDesc,
          candidateName: current.data.senderName,
          tone,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Cover letter generation failed.');
      patchData({
        salutation: json.salutation,
        paragraphs: json.paragraphs,
        closing: json.closing,
      });
      pushToast('Generated draft from your real resume background.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate cover letter.');
    } finally {
      setBusy(false);
    }
  };

  const tpl = COVER_LETTER_TEMPLATES.find((t) => t.id === current?.templateId) ?? COVER_LETTER_TEMPLATES[0];

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">5 Free Templates · Watermark-Free PDF</p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Cover Letter Studio
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNewLetter}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Letter
          </button>
          <button
            type="button"
            onClick={triggerPrintPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Export PDF
          </button>
        </div>
      </div>

      {!current ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">No cover letters yet.</p>
          <button type="button" onClick={handleNewLetter} className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
            Create Your First Cover Letter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form */}
          <div className="no-print lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <select
                value={String(current.id)}
                onChange={(e) => setSelectedId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium"
              >
                {coverLetters.map((l) => <option key={String(l.id)} value={String(l.id)}>{l.title}</option>)}
              </select>
              <button
                type="button"
                aria-label="Delete cover letter"
                onClick={() => deleteCoverLetter(current.id)}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={current.title}
                onChange={(e) => updateCoverLetter(current.id, { title: e.target.value })}
                placeholder="Document title"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
              />
              <select
                value={current.templateId}
                onChange={(e) => {
                  const chosen = COVER_LETTER_TEMPLATES.find((t) => t.id === e.target.value);
                  updateCoverLetter(current.id, {
                    templateId: e.target.value,
                    data: chosen ? { ...current.data, accentColor: chosen.accent, fontFamily: chosen.font } : current.data,
                  });
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
              >
                {COVER_LETTER_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input type="text" value={current.data.senderName} onChange={(e) => patchData({ senderName: e.target.value })} placeholder="Your name" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
              <input type="text" value={current.data.senderTitle} onChange={(e) => patchData({ senderTitle: e.target.value })} placeholder="Your title" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
              <input type="text" value={current.data.senderEmail} onChange={(e) => patchData({ senderEmail: e.target.value })} placeholder="Email" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
              <input type="text" value={current.data.senderPhone} onChange={(e) => patchData({ senderPhone: e.target.value })} placeholder="Phone" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
              <input type="text" value={current.data.companyName} onChange={(e) => patchData({ companyName: e.target.value })} placeholder="Company name" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
              <input type="text" value={current.data.jobTitle} onChange={(e) => patchData({ jobTitle: e.target.value })} placeholder="Job title" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
              <input type="text" value={current.data.recipientName} onChange={(e) => patchData({ recipientName: e.target.value })} placeholder="Recipient name" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
              <input type="text" value={current.data.date} onChange={(e) => patchData({ date: e.target.value })} placeholder="Date" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Generate with AI (Free)</div>
              <textarea
                rows={3}
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                placeholder="Optional: paste the job description to tailor the letter..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as typeof tone)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                >
                  <option value="professional">Professional</option>
                  <option value="warm">Warm</option>
                  <option value="direct">Direct</option>
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAiGenerate}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Draft Cover Letter
                </button>
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
            </div>

            <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
              <input type="text" value={current.data.salutation} onChange={(e) => patchData({ salutation: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
              <textarea
                rows={8}
                value={current.data.paragraphs.join('\n\n')}
                onChange={(e) => patchData({ paragraphs: e.target.value.split(/\n{2,}/) })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs leading-relaxed"
              />
              <input type="text" value={current.data.closing} onChange={(e) => patchData({ closing: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs" />
            </div>
          </div>

          {/* Right Live A4 Preview */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-900 p-6 overflow-x-auto">
            <div
              className="print-only-canvas resume-page-sheet mx-auto bg-white text-slate-900 shadow-lg"
              style={{
                width: '210mm',
                minHeight: '297mm',
                padding: '22mm 20mm',
                fontFamily: `'${current.data.fontFamily || tpl.font}', system-ui, sans-serif`,
                borderTop: tpl.headerStyle === 'banner' ? `8px solid ${current.data.accentColor || tpl.accent}` : undefined,
              }}
            >
              <header
                style={{
                  textAlign: tpl.headerStyle === 'center' ? 'center' : 'left',
                  paddingBottom: '14px',
                  marginBottom: '22px',
                  borderBottom: `1.5px solid ${current.data.accentColor || tpl.accent}`,
                }}
              >
                <h2 style={{ fontSize: '20pt', fontWeight: 700, margin: 0, color: '#0F172A' }}>
                  {current.data.senderName || 'Your Name'}
                </h2>
                <div style={{ fontSize: '10.5pt', color: current.data.accentColor || tpl.accent, marginTop: '2px', fontWeight: 500 }}>
                  {current.data.senderTitle}
                </div>
                <div style={{ fontSize: '8.5pt', color: '#475569', marginTop: '6px' }}>
                  {[current.data.senderEmail, current.data.senderPhone, current.data.senderLocation].filter(Boolean).join(' · ')}
                </div>
              </header>

              <div style={{ fontSize: '9.5pt', color: '#475569', marginBottom: '18px' }}>
                <div>{current.data.date}</div>
                <div style={{ marginTop: '12px', color: '#0F172A', fontWeight: 600 }}>{current.data.recipientName}</div>
                <div>{[current.data.recipientTitle, current.data.companyName].filter(Boolean).join(', ')}</div>
                {current.data.jobTitle && <div style={{ marginTop: '4px' }}>Re: Application for {current.data.jobTitle}</div>}
              </div>

              <div style={{ fontSize: '10pt', lineHeight: 1.65, color: '#1E293B', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <p style={{ margin: 0 }}>{current.data.salutation}</p>
                {current.data.paragraphs.map((p, i) => (
                  <p key={i} style={{ margin: 0 }}>{p}</p>
                ))}
                <div style={{ marginTop: '10px' }}>
                  <p style={{ margin: 0 }}>{current.data.closing}</p>
                  <p style={{ margin: '18px 0 0 0', fontWeight: 700, color: '#0F172A' }}>{current.data.senderName}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
