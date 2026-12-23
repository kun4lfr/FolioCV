import { create } from 'zustand';
import { DEFAULT_RESUME_CUSTOMIZATION, SAMPLE_COVER_LETTER, SAMPLE_RESUME_SOFTWARE } from '../data/samples.ts';
import { DEFAULT_TEMPLATE_ID, getTemplateById } from '../data/templates.ts';
import { authFetch } from '../lib/firebase.ts';
import type {
  AtsReportRecord,
  CoverLetterData,
  CoverLetterRecord,
  ResumeCustomization,
  ResumeData,
  ResumeRecord,
  SavedDesignRecord,
} from '../types/resume.ts';

export type AppView =
  | 'landing'
  | 'templates'
  | 'dashboard'
  | 'editor'
  | 'ats'
  | 'job-matcher'
  | 'cover-letters'
  | 'privacy';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'local' | 'error';

export interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'error';
  text: string;
}

const LOCAL_RESUMES_KEY = 'foliocraft_resumes_v1';
const LOCAL_FAVS_KEY = 'foliocraft_favorites_v1';
const LOCAL_DESIGNS_KEY = 'foliocraft_designs_v1';
const LOCAL_LETTERS_KEY = 'foliocraft_letters_v1';
const THEME_KEY = 'foliocraft_theme';

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function createInitialGuestResume(): ResumeRecord {
  const now = new Date().toISOString();
  const tpl = getTemplateById(DEFAULT_TEMPLATE_ID);
  return {
    id: 'local-starter-1',
    title: 'Senior Software Engineer Resume',
    templateId: tpl.id,
    data: structuredClone(SAMPLE_RESUME_SOFTWARE),
    customization: {
      ...DEFAULT_RESUME_CUSTOMIZATION,
      headingFont: tpl.headingFont,
      bodyFont: tpl.bodyFont,
      accentColor: tpl.accentColor,
      headerAlign: tpl.headerAlign,
      sectionDivider: tpl.sectionDivider,
      bulletStyle: tpl.bulletStyle,
      photoPosition: tpl.photoPosition,
      photoShape: tpl.photoShape,
    },
    targetRole: 'Senior Full-Stack Software Engineer',
    atsScore: null,
    versionLabel: 'v1',
    parentResumeId: null,
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
  };
}

function createInitialGuestLetter(): CoverLetterRecord {
  const now = new Date().toISOString();
  return {
    id: 'local-letter-1',
    resumeId: null,
    title: 'Staff Frontend Engineer — Cascade Analytics',
    templateId: 'editorial-letter',
    data: structuredClone(SAMPLE_COVER_LETTER),
    createdAt: now,
    updatedAt: now,
  };
}

export interface StudioUser {
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
}

interface StudioState {
  view: AppView;
  darkMode: boolean;
  user: StudioUser | null;
  authModalOpen: boolean;
  authModalMode: 'login' | 'signup' | 'forgot';
  resumes: ResumeRecord[];
  activeResumeId: number | string | null;
  coverLetters: CoverLetterRecord[];
  savedDesigns: SavedDesignRecord[];
  favoriteTemplateIds: string[];
  atsReports: AtsReportRecord[];
  saveStatus: SaveStatus;
  loadingCloud: boolean;
  toasts: ToastMessage[];

  setView: (view: AppView) => void;
  toggleDarkMode: () => void;
  openAuthModal: (mode?: 'login' | 'signup' | 'forgot') => void;
  closeAuthModal: () => void;
  pushToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;

  setUser: (user: StudioUser | null) => void;
  hydrateFromCloud: () => Promise<void>;

  getActiveResume: () => ResumeRecord | null;
  setActiveResumeId: (id: number | string) => void;
  createResume: (opts?: { title?: string; templateId?: string; data?: ResumeData; targetRole?: string; parentResumeId?: number | string | null }) => Promise<ResumeRecord>;
  updateActiveResume: (patch: { title?: string; templateId?: string; data?: ResumeData; customization?: ResumeCustomization; targetRole?: string | null; atsScore?: number | null }) => void;
  persistResumeNow: (id: number | string) => Promise<void>;
  duplicateResume: (id: number | string, newTitle?: string) => Promise<ResumeRecord | null>;
  deleteResume: (id: number | string) => Promise<void>;
  renameResume: (id: number | string, title: string) => Promise<void>;
  applyTemplateToActive: (templateId: string) => void;

  toggleFavoriteTemplate: (templateId: string) => Promise<void>;
  saveCustomDesign: (name: string, templateId: string, customization: ResumeCustomization) => Promise<void>;
  deleteCustomDesign: (id: number | string) => Promise<void>;

  createCoverLetter: (title: string, templateId: string, data: CoverLetterData, resumeId?: number | string | null) => Promise<CoverLetterRecord>;
  updateCoverLetter: (id: number | string, patch: { title?: string; templateId?: string; data?: CoverLetterData }) => Promise<void>;
  deleteCoverLetter: (id: number | string) => Promise<void>;

  saveAtsReport: (payload: { resumeId?: number | string | null; sourceLabel: string; jobTitle?: string | null; estimatedScore: number; report: AtsReportRecord['report'] }) => Promise<void>;
}

const initialLocalResumes = loadLocal<ResumeRecord[]>(LOCAL_RESUMES_KEY, []);
const seededResumes = initialLocalResumes.length ? initialLocalResumes : [createInitialGuestResume()];
const initialLocalLetters = loadLocal<CoverLetterRecord[]>(LOCAL_LETTERS_KEY, []);
const seededLetters = initialLocalLetters.length ? initialLocalLetters : [createInitialGuestLetter()];
const initialDark = loadLocal<boolean>(THEME_KEY, false);
if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('dark', initialDark);
}

let autosaveTimer: ReturnType<typeof setTimeout> | null = null;

export const useStudioStore = create<StudioState>((set, get) => ({
  view: 'landing',
  darkMode: initialDark,
  user: null,
  authModalOpen: false,
  authModalMode: 'login',
  resumes: seededResumes,
  activeResumeId: seededResumes[0]?.id ?? null,
  coverLetters: seededLetters,
  savedDesigns: loadLocal<SavedDesignRecord[]>(LOCAL_DESIGNS_KEY, []),
  favoriteTemplateIds: loadLocal<string[]>(LOCAL_FAVS_KEY, []),
  atsReports: [],
  saveStatus: 'local',
  loadingCloud: false,
  toasts: [],

  setView: (view) => {
    set({ view });
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  toggleDarkMode: () => {
    const next = !get().darkMode;
    set({ darkMode: next });
    saveLocal(THEME_KEY, next);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', next);
    }
  },

  openAuthModal: (mode = 'login') => set({ authModalOpen: true, authModalMode: mode }),
  closeAuthModal: () => set({ authModalOpen: false }),

  pushToast: (text, tone = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, tone, text }] }));
    setTimeout(() => get().dismissToast(id), 4200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setUser: (user) => {
    set({ user });
    if (!user) {
      set({ saveStatus: 'local' });
    }
  },

  hydrateFromCloud: async () => {
    const user = get().user;
    if (!user) return;
    set({ loadingCloud: true });
    try {
      await authFetch('/api/me');
      const [resRes, letterRes, designRes, favRes, atsRes] = await Promise.all([
        authFetch('/api/resumes'),
        authFetch('/api/cover-letters'),
        authFetch('/api/designs'),
        authFetch('/api/favorites'),
        authFetch('/api/ats/reports'),
      ]);

      const [resJson, letterJson, designJson, favJson, atsJson] = await Promise.all([
        resRes.json(),
        letterRes.json(),
        designRes.json(),
        favRes.json(),
        atsRes.json(),
      ]);

      let cloudResumes: ResumeRecord[] = Array.isArray(resJson.resumes) ? resJson.resumes : [];
      if (cloudResumes.length === 0) {
        // Seed one starter resume for first-time account convenience
        const starter = createInitialGuestResume();
        const createResp = await authFetch('/api/resumes', {
          method: 'POST',
          body: JSON.stringify({
            title: starter.title,
            templateId: starter.templateId,
            data: starter.data,
            customization: starter.customization,
            targetRole: starter.targetRole,
          }),
        });
        if (createResp.ok) {
          const created = await createResp.json();
          if (created.resume) cloudResumes = [created.resume];
        }
      }

      set({
        resumes: cloudResumes,
        activeResumeId: cloudResumes[0]?.id ?? null,
        coverLetters: Array.isArray(letterJson.coverLetters) ? letterJson.coverLetters : [],
        savedDesigns: Array.isArray(designJson.designs) ? designJson.designs : [],
        favoriteTemplateIds: Array.isArray(favJson.templateIds) ? favJson.templateIds : [],
        atsReports: Array.isArray(atsJson.reports) ? atsJson.reports : [],
        saveStatus: 'saved',
        loadingCloud: false,
      });
    } catch (error) {
      console.error('Cloud hydrate error:', error);
      set({ loadingCloud: false, saveStatus: 'error' });
      get().pushToast('Could not sync cloud workspace. Using local edits for now.', 'error');
    }
  },

  getActiveResume: () => {
    const { resumes, activeResumeId } = get();
    return resumes.find((r) => String(r.id) === String(activeResumeId)) ?? resumes[0] ?? null;
  },

  setActiveResumeId: (id) => set({ activeResumeId: id }),

  createResume: async (opts = {}) => {
    const tpl = getTemplateById(opts.templateId ?? DEFAULT_TEMPLATE_ID);
    const customization: ResumeCustomization = {
      ...DEFAULT_RESUME_CUSTOMIZATION,
      headingFont: tpl.headingFont,
      bodyFont: tpl.bodyFont,
      accentColor: tpl.accentColor,
      headerAlign: tpl.headerAlign,
      sectionDivider: tpl.sectionDivider,
      bulletStyle: tpl.bulletStyle,
      photoPosition: tpl.photoPosition,
      photoShape: tpl.photoShape,
    };
    const now = new Date().toISOString();
    const payload = {
      title: opts.title?.trim() || 'Untitled Resume',
      templateId: tpl.id,
      data: opts.data ? structuredClone(opts.data) : structuredClone(SAMPLE_RESUME_SOFTWARE),
      customization,
      targetRole: opts.targetRole ?? null,
      parentResumeId: typeof opts.parentResumeId === 'number' ? opts.parentResumeId : null,
    };

    if (get().user) {
      try {
        const resp = await authFetch('/api/resumes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!resp.ok) throw new Error('Server rejected resume creation');
        const json = await resp.json();
        const created: ResumeRecord = json.resume;
        set((s) => ({
          resumes: [created, ...s.resumes],
          activeResumeId: created.id,
          saveStatus: 'saved',
        }));
        return created;
      } catch (err) {
        console.error(err);
        get().pushToast('Could not save new resume to cloud.', 'error');
      }
    }

    const localRec: ResumeRecord = {
      id: `local-${Date.now()}`,
      ...payload,
      atsScore: null,
      versionLabel: 'v1',
      parentResumeId: opts.parentResumeId ?? null,
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };
    const next = [localRec, ...get().resumes];
    saveLocal(LOCAL_RESUMES_KEY, next);
    set({ resumes: next, activeResumeId: localRec.id, saveStatus: 'local' });
    return localRec;
  },

  updateActiveResume: (patch) => {
    const active = get().getActiveResume();
    if (!active) return;
    const now = new Date().toISOString();
    const updatedList = get().resumes.map((r) =>
      String(r.id) === String(active.id) ? { ...r, ...patch, updatedAt: now } : r,
    );
    set({
      resumes: updatedList,
      saveStatus: get().user ? 'saving' : 'local',
    });

    if (!get().user) {
      saveLocal(LOCAL_RESUMES_KEY, updatedList);
      return;
    }

    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      void get().persistResumeNow(active.id);
    }, 800);
  },

  persistResumeNow: async (id) => {
    const target = get().resumes.find((r) => String(r.id) === String(id));
    if (!target) return;
    if (!get().user || typeof target.id !== 'number') {
      saveLocal(LOCAL_RESUMES_KEY, get().resumes);
      set({ saveStatus: 'local' });
      return;
    }
    set({ saveStatus: 'saving' });
    try {
      const resp = await authFetch(`/api/resumes/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: target.title,
          templateId: target.templateId,
          data: target.data,
          customization: target.customization,
          targetRole: target.targetRole,
          atsScore: target.atsScore,
        }),
      });
      if (!resp.ok) throw new Error('Autosave failed');
      set({ saveStatus: 'saved' });
    } catch (err) {
      console.error('Autosave error:', err);
      set({ saveStatus: 'error' });
    }
  },

  duplicateResume: async (id, newTitle) => {
    const source = get().resumes.find((r) => String(r.id) === String(id));
    if (!source) return null;
    return get().createResume({
      title: newTitle || `${source.title} (Copy)`,
      templateId: source.templateId,
      data: source.data,
      targetRole: source.targetRole ?? undefined,
      parentResumeId: source.id,
    });
  },

  deleteResume: async (id) => {
    if (get().user && typeof id === 'number') {
      try {
        await authFetch(`/api/resumes/${id}`, { method: 'DELETE' });
      } catch (err) {
        console.error(err);
        get().pushToast('Failed to delete resume from cloud.', 'error');
        return;
      }
    }
    const next = get().resumes.filter((r) => String(r.id) !== String(id));
    if (!get().user) saveLocal(LOCAL_RESUMES_KEY, next);
    set((s) => ({
      resumes: next,
      activeResumeId: String(s.activeResumeId) === String(id) ? (next[0]?.id ?? null) : s.activeResumeId,
    }));
    get().pushToast('Resume deleted.', 'info');
  },

  renameResume: async (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const next = get().resumes.map((r) =>
      String(r.id) === String(id) ? { ...r, title: trimmed, updatedAt: new Date().toISOString() } : r,
    );
    set({ resumes: next });
    if (get().user && typeof id === 'number') {
      await get().persistResumeNow(id);
    } else {
      saveLocal(LOCAL_RESUMES_KEY, next);
    }
  },

  applyTemplateToActive: (templateId) => {
    const active = get().getActiveResume();
    if (!active) return;
    const tpl = getTemplateById(templateId);
    get().updateActiveResume({
      templateId: tpl.id,
      customization: {
        ...active.customization,
        headingFont: tpl.headingFont,
        bodyFont: tpl.bodyFont,
        accentColor: tpl.accentColor,
        headerAlign: tpl.headerAlign,
        sectionDivider: tpl.sectionDivider,
        bulletStyle: tpl.bulletStyle,
        photoPosition: tpl.photoPosition,
        photoShape: tpl.photoShape,
      },
    });
  },

  toggleFavoriteTemplate: async (templateId) => {
    const current = get().favoriteTemplateIds;
    const exists = current.includes(templateId);
    const optimistic = exists ? current.filter((id) => id !== templateId) : [...current, templateId];
    set({ favoriteTemplateIds: optimistic });
    if (!get().user) {
      saveLocal(LOCAL_FAVS_KEY, optimistic);
      return;
    }
    try {
      await authFetch('/api/favorites/toggle', {
        method: 'POST',
        body: JSON.stringify({ templateId }),
      });
    } catch {
      set({ favoriteTemplateIds: current });
      get().pushToast('Could not update favorite template.', 'error');
    }
  },

  saveCustomDesign: async (name, templateId, customization) => {
    if (get().user) {
      try {
        const resp = await authFetch('/api/designs', {
          method: 'POST',
          body: JSON.stringify({ name, templateId, customization }),
        });
        if (!resp.ok) throw new Error('Save design failed');
        const json = await resp.json();
        set((s) => ({ savedDesigns: [json.design, ...s.savedDesigns] }));
        get().pushToast(`Saved design "${name}".`, 'success');
        return;
      } catch {
        get().pushToast('Could not save design preset.', 'error');
        return;
      }
    }
    const localDesign: SavedDesignRecord = {
      id: `design-${Date.now()}`,
      name,
      templateId,
      customization: structuredClone(customization),
      createdAt: new Date().toISOString(),
    };
    const next = [localDesign, ...get().savedDesigns];
    saveLocal(LOCAL_DESIGNS_KEY, next);
    set({ savedDesigns: next });
    get().pushToast(`Saved design "${name}" locally.`, 'success');
  },

  deleteCustomDesign: async (id) => {
    if (get().user && typeof id === 'number') {
      await authFetch(`/api/designs/${id}`, { method: 'DELETE' });
    }
    const next = get().savedDesigns.filter((d) => String(d.id) !== String(id));
    if (!get().user) saveLocal(LOCAL_DESIGNS_KEY, next);
    set({ savedDesigns: next });
  },

  createCoverLetter: async (title, templateId, data, resumeId = null) => {
    if (get().user) {
      const resp = await authFetch('/api/cover-letters', {
        method: 'POST',
        body: JSON.stringify({
          title,
          templateId,
          resumeId: typeof resumeId === 'number' ? resumeId : null,
          data,
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        set((s) => ({ coverLetters: [json.coverLetter, ...s.coverLetters] }));
        return json.coverLetter;
      }
    }
    const now = new Date().toISOString();
    const localRec: CoverLetterRecord = {
      id: `local-letter-${Date.now()}`,
      resumeId,
      title,
      templateId,
      data: structuredClone(data),
      createdAt: now,
      updatedAt: now,
    };
    const next = [localRec, ...get().coverLetters];
    saveLocal(LOCAL_LETTERS_KEY, next);
    set({ coverLetters: next });
    return localRec;
  },

  updateCoverLetter: async (id, patch) => {
    const next = get().coverLetters.map((l) =>
      String(l.id) === String(id) ? { ...l, ...patch, updatedAt: new Date().toISOString() } : l,
    );
    set({ coverLetters: next });
    if (get().user && typeof id === 'number') {
      await authFetch(`/api/cover-letters/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    } else {
      saveLocal(LOCAL_LETTERS_KEY, next);
    }
  },

  deleteCoverLetter: async (id) => {
    if (get().user && typeof id === 'number') {
      await authFetch(`/api/cover-letters/${id}`, { method: 'DELETE' });
    }
    const next = get().coverLetters.filter((l) => String(l.id) !== String(id));
    if (!get().user) saveLocal(LOCAL_LETTERS_KEY, next);
    set({ coverLetters: next });
    get().pushToast('Cover letter removed.', 'info');
  },

  saveAtsReport: async (payload) => {
    if (get().user) {
      const resp = await authFetch('/api/ats/reports', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          resumeId: typeof payload.resumeId === 'number' ? payload.resumeId : null,
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        set((s) => ({ atsReports: [json.report, ...s.atsReports] }));
      }
    }
  },
}));
