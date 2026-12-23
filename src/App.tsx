import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { X } from 'lucide-react';
import { AtsChecker } from './components/AtsChecker.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { CoverLetterBuilder } from './components/CoverLetterBuilder.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { JobMatcher } from './components/JobMatcher.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { Navbar } from './components/Navbar.tsx';
import { PrivacyPage } from './components/PrivacyPage.tsx';
import { ResumeEditor } from './components/ResumeEditor.tsx';
import { TemplateLibrary } from './components/TemplateLibrary.tsx';
import { auth } from './lib/firebase.ts';
import { useStudioStore } from './store/useStudioStore.ts';

export default function App() {
  const { view, setUser, hydrateFromCloud, toasts, dismissToast } = useStudioStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName,
          photoUrl: firebaseUser.photoURL,
        });
        await hydrateFromCloud();
      } else {
        setUser(null);
      }
    });
    return () => unsubscribe();
  }, [setUser, hydrateFromCloud]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      <Navbar />

      <main>
        {view === 'landing' && <LandingPage />}
        {view === 'templates' && <TemplateLibrary />}
        {view === 'dashboard' && <Dashboard />}
        {view === 'editor' && <ResumeEditor />}
        {view === 'ats' && <AtsChecker />}
        {view === 'job-matcher' && <JobMatcher />}
        {view === 'cover-letters' && <CoverLetterBuilder />}
        {view === 'privacy' && <PrivacyPage />}
      </main>

      <AuthModal />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs font-medium shadow-lg ${
                t.tone === 'success'
                  ? 'border-emerald-200 bg-white text-emerald-900 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300'
                  : t.tone === 'error'
                    ? 'border-rose-200 bg-white text-rose-900 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300'
                    : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss message"
                className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
