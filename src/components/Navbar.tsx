import React from 'react';
import { useStudioStore, type AppView } from '../store/useStudioStore.ts';

export const Navbar: React.FC = () => {
  const { view, setView, user } = useStudioStore();

  const navItems: { label: string; target: AppView }[] = [
    { label: 'Templates', target: 'templates' },
    { label: 'Editor', target: 'editor' },
    { label: 'ATS Checker', target: 'ats' },
    { label: 'Cover Letters', target: 'cover-letters' },
    { label: 'Dashboard', target: 'dashboard' },
  ];

  const handlePrimaryAction = () => {
    if (view === 'editor') {
      setView('templates');
      return;
    }
    setView(user ? 'dashboard' : 'editor');
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
        <button
          type="button"
          onClick={() => setView('landing')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm"
        >
          FolioCraft
        </button>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const active = view === item.target;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => setView(item.target)}
                className={`relative whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                  active
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-blue-700 dark:bg-blue-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
          >
            {view === 'editor' ? 'Explore Templates' : 'Build My Resume'}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row below desktop breakpoint */}
      <nav aria-label="Mobile navigation" className="flex md:hidden items-center gap-4 overflow-x-auto px-4 pb-2.5 text-xs font-medium border-t border-slate-100 dark:border-slate-900 pt-2">
        {navItems.map((item) => (
          <button
            key={item.target}
            type="button"
            onClick={() => setView(item.target)}
            className={`whitespace-nowrap shrink-0 px-1 py-0.5 ${
              view === item.target
                ? 'text-blue-700 dark:text-blue-400 font-semibold'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
};
