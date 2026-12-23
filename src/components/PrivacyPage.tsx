import React from 'react';
import { useStudioStore } from '../store/useStudioStore.ts';

export const PrivacyPage: React.FC = () => {
  const { setView } = useStudioStore();
  return (
    <div className="mx-auto max-w-[820px] px-6 py-14 space-y-8">
      <div>
        <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Transparency &amp; Free Access</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Privacy Policy &amp; Fair Usage Limits
        </h1>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">1. Completely Free Platform</h2>
          <p>
            FolioCraft does not sell subscriptions, credits, premium templates, or watermarked exports. Every feature on the platform is free for students, graduates, and experienced professionals.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">2. What Data We Store</h2>
          <p>
            When you use FolioCraft without signing in, your resumes and preferences stay inside your own browser’s local storage. When you sign in, your resumes, version snapshots, cover letters, saved custom designs, template favorites, and ATS reports are stored in our PostgreSQL database strictly so you can access them across sessions and devices. We never sell or rent personal information.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">3. Transparent AI &amp; Upload Limits</h2>
          <p>
            Because AI features run on our shared server API key so you never have to bring your own key, AI writing endpoints are capped at <strong>30 requests per minute per user</strong> to keep the free service responsive. Uploaded files for ATS analysis are limited to <strong>5 MB</strong> (PDF, DOCX, or TXT). Editing, templates, ATS scoring, and PDF/DOCX/TXT exports have no usage limits.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">4. Export &amp; Deletion Rights</h2>
          <p>
            You can download a complete JSON archive of your account data or permanently delete your stored cloud records anytime from the Dashboard.
          </p>
        </section>
      </div>

      <button
        type="button"
        onClick={() => setView('dashboard')}
        className="rounded-lg bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
      >
        Go to Dashboard
      </button>
    </div>
  );
};
