import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Loader2, Upload } from 'lucide-react';
import { resumeDataToPlainText } from '../lib/resumeText.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import type { AtsReportData } from '../types/resume.ts';

export const AtsChecker: React.FC = () => {
  const { resumes, getActiveResume, updateActiveResume, saveAtsReport, pushToast, setView } = useStudioStore();
  const active = getActiveResume();

  const [sourceMode, setSourceMode] = useState<'active' | 'upload' | 'paste'>('active');
  const [selectedResumeId, setSelectedResumeId] = useState<string>(String(active?.id ?? ''));
  const [pastedText, setPastedText] = useState('');
  const [uploadedName, setUploadedName] = useState('');
  const [uploadedText, setUploadedText] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState<AtsReportData | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('File exceeds the 5 MB limit.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);

      const resp = await fetch('/api/ats/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, base64 }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Could not parse uploaded file.');
      setUploadedName(file.name);
      setUploadedText(json.text);
      setSourceMode('upload');
      pushToast(`Extracted readable text from ${file.name}.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File extraction failed.');
    } finally {
      setUploading(false);
    }
  };

  const runAnalysis = async () => {
    setBusy(true);
    setError('');
    try {
      const targetResume = resumes.find((r) => String(r.id) === selectedResumeId) ?? active;
      const text =
        sourceMode === 'upload'
          ? uploadedText
          : sourceMode === 'paste'
            ? pastedText
            : targetResume
              ? resumeDataToPlainText(targetResume.data)
              : '';

      if (!text.trim()) {
        throw new Error('Select a resume, upload a PDF/DOCX/TXT file, or paste text first.');
      }

      const resp = await fetch('/api/ats/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, jobDescription }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Analysis failed.');

      const result: AtsReportData = json.report;
      setReport(result);

      if (sourceMode === 'active' && targetResume && String(targetResume.id) === String(active?.id)) {
        updateActiveResume({ atsScore: result.estimatedScore });
      }
      await saveAtsReport({
        resumeId: sourceMode === 'active' ? targetResume?.id : null,
        sourceLabel: sourceMode === 'upload' ? uploadedName : sourceMode === 'paste' ? 'Pasted Resume' : (targetResume?.title ?? 'Active Resume'),
        jobTitle: jobTitle || null,
        estimatedScore: result.estimatedScore,
        report: result,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not run ATS analysis.');
    } finally {
      setBusy(false);
    }
  };

  const downloadReport = () => {
    if (!report) return;
    const lines = [
      'FOLIOCRAFT ATS OPTIMIZATION REPORT',
      `Estimated Compatibility Score: ${report.estimatedScore}/100`,
      `Notice: ${report.disclaimer}`,
      '',
      'FACTOR BREAKDOWN:',
      ...report.factors.map((f) => `- ${f.name}: ${f.score}/${f.maxScore} (${f.detail})`),
      '',
      `Detected Sections: ${report.detectedSections.join(', ') || 'None'}`,
      `Missing Sections: ${report.missingSections.join(', ') || 'None'}`,
      `Matched Keywords: ${report.matchedKeywords.join(', ') || 'None'}`,
      `Missing Keywords: ${report.missingKeywords.join(', ') || 'None'}`,
      '',
      'RECOMMENDATIONS:',
      ...report.recommendations.map((r) => `- ${r}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ats_optimization_report.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Free Diagnostic Module · PDF, DOCX &amp; TXT</p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            ATS Resume Checker
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Inspect readability, section headers, passive verbs, formatting issues, and keyword overlap against a real job posting.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setView('job-matcher')}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          Open AI Job Matcher
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Input Column */}
        <div className="lg:col-span-5 space-y-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {([
              ['active', 'Saved Resume'],
              ['upload', 'Upload File'],
              ['paste', 'Paste Text'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSourceMode(id)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  sourceMode === id
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {sourceMode === 'active' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Choose a saved resume
              </label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {resumes.map((r) => (
                  <option key={String(r.id)} value={String(r.id)}>{r.title}</option>
                ))}
              </select>
            </div>
          )}

          {sourceMode === 'upload' && (
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-6 text-center cursor-pointer hover:border-blue-600 transition-colors">
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
              ) : (
                <Upload className="h-6 w-6 text-slate-400" />
              )}
              <span className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                {uploadedName || 'Click to upload PDF, DOCX, or TXT (max 5 MB)'}
              </span>
              <span className="mt-1 text-[11px] text-slate-500">Text is extracted locally on our server.</span>
              <input type="file" accept=".pdf,.docx,.txt" onChange={handleFileChange} className="hidden" />
            </label>
          )}

          {sourceMode === 'paste' && (
            <textarea
              rows={7}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste your plain resume text here..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
          )}

          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Target job title (optional)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <textarea
              rows={5}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description to compare required keywords (optional)..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={busy || uploading}
            onClick={runAnalysis}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Analyze Resume
          </button>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-7 space-y-6">
          {!report ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Ready to run a diagnostic check</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Choose your resume on the left and click Analyze Resume to generate a structured breakdown with actionable improvements.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                <div>
                  <div className="text-xs font-medium text-slate-500">Estimated ATS Compatibility</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {report.estimatedScore}
                    </span>
                    <span className="text-sm text-slate-500">/ 100 · {report.wordCount} words · {report.readingLevel}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={downloadReport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Download Report
                </button>
              </div>

              <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex gap-2.5 text-xs text-amber-900 dark:text-amber-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{report.disclaimer}</span>
              </div>

              {/* Factor Bars */}
              <div className="space-y-3.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Score Breakdown</h3>
                {report.factors.map((f) => {
                  const pct = Math.round((f.score / f.maxScore) * 100);
                  const barColor =
                    f.status === 'strong'
                      ? 'bg-emerald-600'
                      : f.status === 'fair'
                        ? 'bg-amber-500'
                        : 'bg-rose-600';
                  const statusLabel =
                    f.status === 'strong' ? 'Strong' : f.status === 'fair' ? 'Fair' : 'Needs work';
                  return (
                    <div key={f.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{f.name}</span>
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {f.score}/{f.maxScore} · {statusLabel}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{f.detail}</p>
                    </div>
                  );
                })}
              </div>

              {/* Keywords */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Matched Keywords ({report.matchedKeywords.length})
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {report.matchedKeywords.join(' · ') || 'None detected yet.'}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-rose-700 dark:text-rose-400 mb-1.5">
                    Missing / Unmatched Terms ({report.missingKeywords.length})
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {report.missingKeywords.join(' · ') || 'No major gaps detected.'}
                  </p>
                </div>
              </div>

              {/* Weak Verbs */}
              {report.weakVerbs.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 mb-2">Weak / Generic Verbs</div>
                  <div className="space-y-1.5">
                    {report.weakVerbs.map((w) => (
                      <div key={w.verb} className="text-slate-600 dark:text-slate-400">
                        <strong className="text-slate-900 dark:text-slate-100">“{w.verb}”</strong> ({w.count}×) — consider: {w.suggestions.join(', ')}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actionable Recommendations */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs space-y-2">
                <div className="font-semibold text-slate-900 dark:text-slate-100">Actionable Recommendations</div>
                <ul className="list-disc pl-4 space-y-1.5 text-slate-600 dark:text-slate-300">
                  {report.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                </ul>
              </div>

              {/* Extracted Text Preview */}
              <details className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <summary className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Inspect extracted plain text preview
                </summary>
                <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-slate-50 dark:bg-slate-950 p-3 font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                  {report.extractedPreview}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
