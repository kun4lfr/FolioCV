import React, { useState } from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  FileText,
  History,
  LogOut,
  Moon,
  Pencil,
  Sun,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { BLANK_RESUME_DATA, SAMPLE_RESUME_SOFTWARE } from '../data/samples.ts';
import { getTemplateById } from '../data/templates.ts';
import { exportJsonBackup } from '../lib/exporters.ts';
import { authFetch, logOut } from '../lib/firebase.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import type { ResumeVersionRecord } from '../types/resume.ts';

export const Dashboard: React.FC = () => {
  const {
    user,
    openAuthModal,
    resumes,
    coverLetters,
    atsReports,
    darkMode,
    toggleDarkMode,
    createResume,
    duplicateResume,
    deleteResume,
    renameResume,
    setActiveResumeId,
    setView,
    pushToast,
    setUser,
  } = useStudioStore();

  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [versionModalResumeId, setVersionModalResumeId] = useState<string | number | null>(null);
  const [versions, setVersions] = useState<ResumeVersionRecord[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const filtered = resumes.filter(
    (r) =>
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      (r.targetRole ?? '').toLowerCase().includes(search.toLowerCase()),
  );

  const handleCreate = async (mode: 'blank' | 'sample') => {
    const created = await createResume({
      title: mode === 'blank' ? 'Untitled Resume' : 'New Software Engineer Resume',
      data: mode === 'blank' ? BLANK_RESUME_DATA : SAMPLE_RESUME_SOFTWARE,
    });
    setActiveResumeId(created.id);
    setView('editor');
  };

  const openVersions = async (resumeId: string | number) => {
    setVersionModalResumeId(resumeId);
    setVersions([]);
    if (!user || typeof resumeId !== 'number') return;
    setLoadingVersions(true);
    try {
      const resp = await authFetch(`/api/resumes/${resumeId}/versions`);
      if (resp.ok) {
        const json = await resp.json();
        setVersions(json.versions ?? []);
      }
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleExportAllData = async () => {
    if (user) {
      try {
        const resp = await authFetch('/api/me/export');
        if (resp.ok) {
          const json = await resp.json();
          exportJsonBackup(json, 'foliocraft_account_backup');
          pushToast('Downloaded full account backup (JSON).', 'success');
          return;
        }
      } catch {
        // fallback below
      }
    }
    exportJsonBackup({ resumes, coverLetters, exportedAt: new Date().toISOString() }, 'foliocraft_local_backup');
    pushToast('Downloaded local backup (JSON).', 'success');
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    try {
      await authFetch('/api/me', { method: 'DELETE' });
      await logOut();
      setUser(null);
      setDeleteConfirmOpen(false);
      pushToast('Your saved cloud data has been permanently deleted.', 'info');
    } catch {
      pushToast('Could not delete account data. Please try again.', 'error');
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setUser(null);
    pushToast('Signed out safely.', 'info');
  };

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 space-y-10">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            {user ? `Signed in as ${user.email} · Cloud synced` : 'Guest workspace · Saved in this browser'}
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Your Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Manage unlimited resumes, tailored versions, cover letters, and ATS reports for free.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCreate('blank')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4" />
            New Blank Resume
          </button>
          <button
            type="button"
            onClick={() => handleCreate('sample')}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Start from Example
          </button>
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle color theme"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-700 dark:border-blue-500 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Sign In to Sync
            </button>
          )}
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Saved Resumes', value: resumes.length },
          { label: 'Cover Letters', value: coverLetters.length },
          { label: 'ATS Reports Saved', value: atsReports.length },
          { label: 'Storage Limit', value: 'Unlimited' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">{s.value}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Resumes List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Resumes</h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter saved resumes..."
            className="w-full sm:w-64 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">No resumes match your filter yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Template</th>
                  <th className="py-3 px-4">Est. ATS</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((res) => {
                  const tpl = getTemplateById(res.templateId);
                  const isRenaming = String(editingId) === String(res.id);
                  return (
                    <tr key={String(res.id)} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4">
                        {isRenaming ? (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              await renameResume(res.id, renameDraft);
                              setEditingId(null);
                            }}
                            className="flex items-center gap-2"
                          >
                            <input
                              autoFocus
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              className="rounded-md border border-blue-600 bg-white dark:bg-slate-950 px-2 py-1 text-sm text-slate-900 dark:text-slate-100"
                            />
                            <button type="submit" className="text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer">Save</button>
                          </form>
                        ) : (
                          <div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveResumeId(res.id);
                                setView('editor');
                              }}
                              className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer text-left"
                            >
                              {res.title}
                            </button>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {res.targetRole || 'General'} · {res.versionLabel}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                        {tpl.name} · {tpl.category}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {res.atsScore !== null ? `${res.atsScore}/100` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {new Date(res.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveResumeId(res.id);
                              setView('editor');
                            }}
                            className="px-2.5 py-1 text-xs font-semibold rounded-md bg-blue-700 text-white hover:bg-blue-800 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            title="Rename"
                            onClick={() => {
                              setEditingId(res.id);
                              setRenameDraft(res.title);
                            }}
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={() => duplicateResume(res.id)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Version history"
                            onClick={() => openVersions(res.id)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => deleteResume(res.id)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Account Data & Privacy Controls */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Privacy &amp; Data Ownership</h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Export all your resumes, cover letters, and reports anytime as JSON, or permanently delete stored cloud data.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportAllData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export My Data (JSON)
          </button>
          <button
            type="button"
            onClick={() => setView('cover-letters')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            Cover Letters ({coverLetters.length})
          </button>
          {user && (
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(true)}
              className="rounded-lg border border-rose-300 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              Delete Cloud Data
            </button>
          )}
        </div>
      </section>

      {/* Version History Modal */}
      {versionModalResumeId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Version Snapshots</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {user
                ? 'Saved checkpoints for this resume stored in PostgreSQL.'
                : 'Sign in to save named cloud snapshots across devices.'}
            </p>
            <div className="mt-4 max-h-64 overflow-y-auto space-y-2">
              {loadingVersions ? (
                <p className="text-xs text-slate-500">Loading snapshots...</p>
              ) : versions.length === 0 ? (
                <p className="text-xs text-slate-500">No snapshots yet. Save a version from the Editor toolbar.</p>
              ) : (
                versions.map((v) => (
                  <div key={String(v.id)} className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{v.label}</div>
                      <div className="text-slate-500">{new Date(v.createdAt).toLocaleString()}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveResumeId(versionModalResumeId);
                        useStudioStore.getState().updateActiveResume({
                          templateId: v.templateId,
                          data: v.data,
                          customization: v.customization,
                        });
                        setVersionModalResumeId(null);
                        setView('editor');
                        pushToast(`Restored snapshot "${v.label}".`, 'success');
                      }}
                      className="font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setVersionModalResumeId(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Data Confirmation Modal */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 p-6">
            <h3 className="font-display text-lg font-bold text-rose-700 dark:text-rose-400">Delete all stored account data?</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              This permanently deletes all saved resumes, version snapshots, cover letters, custom designs, favorites, and ATS reports from our database. Export a JSON backup first if you want a copy.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="rounded-lg bg-rose-700 hover:bg-rose-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
