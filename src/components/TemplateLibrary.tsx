import React, { useMemo, useState } from 'react';
import { Heart, Search, X } from 'lucide-react';
import { DEFAULT_RESUME_CUSTOMIZATION, SAMPLE_RESUME_SOFTWARE } from '../data/samples.ts';
import { RESUME_TEMPLATES, getTemplateById } from '../data/templates.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import {
  TEMPLATE_CATEGORIES,
  type ResumeTemplateSpec,
  type TemplateCategory,
} from '../types/resume.ts';
import { ResumeRenderer } from './ResumeRenderer.tsx';

export const TemplateLibrary: React.FC = () => {
  const {
    favoriteTemplateIds,
    toggleFavoriteTemplate,
    getActiveResume,
    applyTemplateToActive,
    setView,
    pushToast,
  } = useStudioStore();

  const activeResume = getActiveResume();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | 'Favorites' | TemplateCategory>('All');
  const [atsOnly, setAtsOnly] = useState(false);
  const [useOwnData, setUseOwnData] = useState(true);
  const [previewTpl, setPreviewTpl] = useState<ResumeTemplateSpec | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);

  const previewData = useOwnData && activeResume?.data?.personal?.fullName
    ? activeResume.data
    : SAMPLE_RESUME_SOFTWARE;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESUME_TEMPLATES.filter((tpl) => {
      if (category === 'Favorites' && !favoriteTemplateIds.includes(tpl.id)) return false;
      if (category !== 'All' && category !== 'Favorites' && tpl.category !== category) return false;
      if (atsOnly && !tpl.atsFriendly) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.layout.toLowerCase().includes(q) ||
        tpl.headingFont.toLowerCase().includes(q) ||
        tpl.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, category, atsOnly, favoriteTemplateIds]);

  const displayed = filtered.slice(0, visibleCount);

  const handleSelect = (tpl: ResumeTemplateSpec) => {
    applyTemplateToActive(tpl.id);
    pushToast(`Applied "${tpl.name}" — all your content was preserved.`, 'success');
    setPreviewTpl(null);
    setView('editor');
  };

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            {RESUME_TEMPLATES.length} Free Templates · 11 Categories · 12 Layouts
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Resume Template Library
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Every template is free, customizable, and preserves your entered information when switching.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder="Search name, font, layout..."
              className="w-64 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="button"
            onClick={() => setAtsOnly((v) => !v)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              atsOnly
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            ATS-Friendly Only
          </button>

          <button
            type="button"
            onClick={() => setUseOwnData((v) => !v)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              useOwnData
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            {useOwnData ? 'Preview: My Resume' : 'Preview: Sample'}
          </button>
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-5 studio-scroll">
        {(['All', 'Favorites', ...TEMPLATE_CATEGORIES] as const).map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setVisibleCount(24);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-700 text-white dark:bg-blue-600'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {cat === 'Favorites' ? `Favorites (${favoriteTemplateIds.length})` : cat}
            </button>
          );
        })}
      </div>

      <p className="mb-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        Showing {displayed.length} of {filtered.length} templates
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">No matching templates</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Try clearing your search query or switching back to all categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setAtsOnly(false);
            }}
            className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {displayed.map((tpl) => {
            const isFav = favoriteTemplateIds.includes(tpl.id);
            const isActive = activeResume?.templateId === tpl.id;
            return (
              <div
                key={tpl.id}
                className={`rounded-xl border bg-white dark:bg-slate-900 p-3.5 flex flex-col gap-3 transition-colors ${
                  isActive
                    ? 'border-blue-700 dark:border-blue-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setPreviewTpl(tpl)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setPreviewTpl(tpl);
                  }}
                  className="relative aspect-[1/1.28] w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white cursor-pointer"
                >
                  <div className="absolute top-0 left-0 origin-top-left w-[794px] scale-[0.35] sm:scale-[0.36] lg:scale-[0.34] xl:scale-[0.36] pointer-events-none">
                    <ResumeRenderer
                      data={previewData}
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

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{tpl.name}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {tpl.category} · {tpl.atsFriendly ? 'ATS' : 'Visual'} · {tpl.headingFont}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={isFav ? `Remove ${tpl.name} from favorites` : `Favorite ${tpl.name}`}
                    onClick={() => toggleFavoriteTemplate(tpl.id)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSelect(tpl)}
                    className="flex-1 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    {isActive ? 'Currently Active' : 'Use Template'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(tpl)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Preview
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filtered.length > visibleCount && (
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + 24)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Load More Templates ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}

      {/* Full Template Preview Modal */}
      {previewTpl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-5xl max-h-[92vh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">{previewTpl.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {previewTpl.category} · {previewTpl.layout.replace(/-/g, ' ')} · {previewTpl.headingFont} / {previewTpl.bodyFont} · {previewTpl.atsFriendly ? 'ATS-Friendly' : 'Visual Edition'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!previewTpl.atsFriendly && previewTpl.atsVariantId !== previewTpl.id && (
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(getTemplateById(previewTpl.atsVariantId))}
                    className="rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                  >
                    View ATS Version
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSelect(previewTpl)}
                  className="rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Apply to My Resume
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTpl(null)}
                  aria-label="Close preview"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-200/70 dark:bg-slate-950 p-6 studio-scroll">
              <div className="mx-auto w-[210mm] shadow-lg bg-white">
                <ResumeRenderer
                  data={previewData}
                  template={previewTpl}
                  customization={{
                    ...DEFAULT_RESUME_CUSTOMIZATION,
                    headingFont: previewTpl.headingFont,
                    bodyFont: previewTpl.bodyFont,
                    accentColor: previewTpl.accentColor,
                    headerAlign: previewTpl.headerAlign,
                    sectionDivider: previewTpl.sectionDivider,
                    bulletStyle: previewTpl.bulletStyle,
                    photoPosition: previewTpl.photoPosition,
                    photoShape: previewTpl.photoShape,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
