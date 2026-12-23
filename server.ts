import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  createAtsReportForUser,
  createCoverLetterForUser,
  createResumeForUser,
  createResumeVersion,
  createSavedDesignForUser,
  deleteCoverLetterForUser,
  deleteResumeForUser,
  deleteSavedDesignForUser,
  deleteUserAccountData,
  exportAllUserData,
  getOrCreateUser,
  getResumeById,
  listAtsReportsForUser,
  listCoverLettersForUser,
  listFavoriteTemplateIds,
  listResumesForUser,
  listSavedDesignsForUser,
  listVersionsForResume,
  toggleFavoriteTemplateForUser,
  updateCoverLetterForUser,
  updateResumeForUser,
  updateUserProfile,
} from './src/db/repository.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { runStructuredAi, runTextAi } from './src/server/ai.ts';
import { analyzeResumeForAts, extractTextFromUpload, resumeDataToPlainText } from './src/server/ats.ts';
import type { ResumeData } from './src/types/resume.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

// Lightweight in-memory rate limiter for free server-side AI routes (per IP/UID)
const aiRateBuckets = new Map<string, { count: number; resetAt: number }>();
const AI_RATE_LIMIT = 30;
const AI_WINDOW_MS = 60_000;

function aiRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const key = (req as AuthRequest).user?.uid || req.ip || 'anonymous';
  const now = Date.now();
  const bucket = aiRateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    aiRateBuckets.set(key, { count: 1, resetAt: now + AI_WINDOW_MS });
    next();
    return;
  }
  if (bucket.count >= AI_RATE_LIMIT) {
    res.status(429).json({
      error: 'Free AI rate limit reached (30 requests per minute). Please wait a moment and try again.',
    });
    return;
  }
  bucket.count += 1;
  next();
}

async function resolveDbUser(req: AuthRequest) {
  const decoded = req.user!;
  return getOrCreateUser(
    decoded.uid,
    decoded.email ?? '',
    (decoded.name as string | undefined) ?? null,
    (decoded.picture as string | undefined) ?? null,
  );
}

function parseNumericId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// ---------------- Authenticated Account Routes ----------------
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load profile' });
  }
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      displayName: z.string().max(120).nullable().optional(),
      defaultTemplateId: z.string().max(80).nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile update payload.' });
      return;
    }
    await resolveDbUser(req);
    const updated = await updateUserProfile(req.user!.uid, parsed.data);
    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update profile' });
  }
});

app.get('/api/me/export', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const payload = await exportAllUserData(user.id);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to export data' });
  }
});

app.delete('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    await deleteUserAccountData(user.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete account data' });
  }
});

// ---------------- Resumes CRUD + Versions ----------------
const resumeBodySchema = z.object({
  title: z.string().min(1).max(160),
  templateId: z.string().min(1).max(100),
  data: z.record(z.string(), z.unknown()),
  customization: z.record(z.string(), z.unknown()),
  targetRole: z.string().max(160).nullable().optional(),
  atsScore: z.number().int().min(0).max(100).nullable().optional(),
  versionLabel: z.string().max(40).optional(),
  parentResumeId: z.number().int().positive().nullable().optional(),
  isFavorite: z.boolean().optional(),
});

app.get('/api/resumes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const rows = await listResumesForUser(user.id);
    res.json({ resumes: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load resumes' });
  }
});

app.post('/api/resumes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = resumeBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid resume payload.' });
      return;
    }
    const user = await resolveDbUser(req);
    const created = await createResumeForUser(user.id, parsed.data);
    res.status(201).json({ resume: created });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create resume' });
  }
});

app.get('/api/resumes/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid resume ID.' });
      return;
    }
    const user = await resolveDbUser(req);
    const row = await getResumeById(user.id, id);
    if (!row) {
      res.status(404).json({ error: 'Resume not found.' });
      return;
    }
    res.json({ resume: row });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load resume' });
  }
});

app.patch('/api/resumes/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid resume ID.' });
      return;
    }
    const parsed = resumeBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid resume update payload.' });
      return;
    }
    const user = await resolveDbUser(req);
    const updated = await updateResumeForUser(user.id, id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Resume not found.' });
      return;
    }
    res.json({ resume: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update resume' });
  }
});

app.delete('/api/resumes/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid resume ID.' });
      return;
    }
    const user = await resolveDbUser(req);
    const deleted = await deleteResumeForUser(user.id, id);
    if (!deleted) {
      res.status(404).json({ error: 'Resume not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete resume' });
  }
});

app.get('/api/resumes/:id/versions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid resume ID.' });
      return;
    }
    const user = await resolveDbUser(req);
    const versions = await listVersionsForResume(user.id, id);
    res.json({ versions });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load versions' });
  }
});

app.post('/api/resumes/:id/versions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid resume ID.' });
      return;
    }
    const schema = z.object({
      label: z.string().min(1).max(80),
      templateId: z.string().min(1).max(100),
      data: z.record(z.string(), z.unknown()),
      customization: z.record(z.string(), z.unknown()),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid version snapshot payload.' });
      return;
    }
    const user = await resolveDbUser(req);
    const created = await createResumeVersion(user.id, id, parsed.data);
    if (!created) {
      res.status(404).json({ error: 'Resume not found.' });
      return;
    }
    res.status(201).json({ version: created });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save version' });
  }
});

// ---------------- Cover Letters ----------------
const coverLetterSchema = z.object({
  title: z.string().min(1).max(160),
  templateId: z.string().min(1).max(80),
  resumeId: z.number().int().positive().nullable().optional(),
  data: z.record(z.string(), z.unknown()),
});

app.get('/api/cover-letters', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const rows = await listCoverLettersForUser(user.id);
    res.json({ coverLetters: rows });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load cover letters' });
  }
});

app.post('/api/cover-letters', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = coverLetterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid cover letter payload.' });
      return;
    }
    const user = await resolveDbUser(req);
    const created = await createCoverLetterForUser(user.id, parsed.data);
    res.status(201).json({ coverLetter: created });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save cover letter' });
  }
});

app.patch('/api/cover-letters/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid cover letter ID.' });
      return;
    }
    const parsed = coverLetterSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid cover letter update payload.' });
      return;
    }
    const user = await resolveDbUser(req);
    const updated = await updateCoverLetterForUser(user.id, id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Cover letter not found.' });
      return;
    }
    res.json({ coverLetter: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update cover letter' });
  }
});

app.delete('/api/cover-letters/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid cover letter ID.' });
      return;
    }
    const user = await resolveDbUser(req);
    const deleted = await deleteCoverLetterForUser(user.id, id);
    if (!deleted) {
      res.status(404).json({ error: 'Cover letter not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete cover letter' });
  }
});

// ---------------- Saved Custom Designs & Template Favorites ----------------
app.get('/api/designs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const designs = await listSavedDesignsForUser(user.id);
    res.json({ designs });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load designs' });
  }
});

app.post('/api/designs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      name: z.string().min(1).max(100),
      templateId: z.string().min(1).max(100),
      customization: z.record(z.string(), z.unknown()),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid design payload.' });
      return;
    }
    const user = await resolveDbUser(req);
    const created = await createSavedDesignForUser(user.id, parsed.data);
    res.status(201).json({ design: created });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save design' });
  }
});

app.delete('/api/designs/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid design ID.' });
      return;
    }
    const user = await resolveDbUser(req);
    await deleteSavedDesignForUser(user.id, id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete design' });
  }
});

app.get('/api/favorites', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const templateIds = await listFavoriteTemplateIds(user.id);
    res.json({ templateIds });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load favorites' });
  }
});

app.post('/api/favorites/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({ templateId: z.string().min(1).max(100) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid templateId.' });
      return;
    }
    const user = await resolveDbUser(req);
    const result = await toggleFavoriteTemplateForUser(user.id, parsed.data.templateId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update favorite' });
  }
});

// ---------------- ATS Extraction & Analysis (Free, Local Processing) ----------------
app.post('/api/ats/extract', async (req, res) => {
  try {
    const schema = z.object({
      fileName: z.string().min(1).max(200),
      mimeType: z.string().max(150).default('application/octet-stream'),
      base64: z.string().min(1).max(7_000_000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid PDF, DOCX, or TXT file (under 5 MB).' });
      return;
    }
    const safeName = path.basename(parsed.data.fileName);
    const allowedExt = /\.(pdf|docx|txt)$/i;
    if (!allowedExt.test(safeName)) {
      res.status(400).json({ error: 'Only PDF, DOCX, and TXT files are supported.' });
      return;
    }
    const buffer = Buffer.from(parsed.data.base64, 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'File size exceeds 5 MB limit.' });
      return;
    }
    const text = await extractTextFromUpload(buffer, safeName, parsed.data.mimeType);
    res.json({ fileName: safeName, text });
  } catch (err) {
    console.error('File extraction error:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not extract text from this file.' });
  }
});

app.post('/api/ats/analyze', async (req, res) => {
  try {
    const schema = z.object({
      text: z.string().max(60_000).optional(),
      resumeData: z.record(z.string(), z.unknown()).optional(),
      jobDescription: z.string().max(30_000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ATS analysis request.' });
      return;
    }
    const sourceText = parsed.data.text?.trim()
      ? parsed.data.text.trim()
      : parsed.data.resumeData
        ? resumeDataToPlainText(parsed.data.resumeData as unknown as ResumeData)
        : '';

    if (!sourceText) {
      res.status(400).json({ error: 'Provide resume text, upload a file, or select a saved resume to analyze.' });
      return;
    }

    const report = analyzeResumeForAts(sourceText, parsed.data.jobDescription ?? '');
    res.json({ report });
  } catch (err) {
    console.error('ATS analysis error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'ATS analysis failed.' });
  }
});

app.get('/api/ats/reports', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const reports = await listAtsReportsForUser(user.id);
    res.json({ reports });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load ATS reports' });
  }
});

app.post('/api/ats/reports', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      resumeId: z.number().int().positive().nullable().optional(),
      sourceLabel: z.string().min(1).max(160),
      jobTitle: z.string().max(160).nullable().optional(),
      estimatedScore: z.number().int().min(0).max(100),
      report: z.record(z.string(), z.unknown()),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ATS report payload.' });
      return;
    }
    const user = await resolveDbUser(req);
    const created = await createAtsReportForUser(user.id, parsed.data);
    res.status(201).json({ report: created });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save ATS report' });
  }
});

// ---------------- Free Server-Side AI Routes (Gemini API) ----------------
app.post('/api/ai/summary', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      targetRole: z.string().min(1).max(160),
      currentSummary: z.string().max(2000).optional(),
      experienceHighlights: z.string().max(4000).optional(),
      skills: z.string().max(1500).optional(),
      tone: z.enum(['concise', 'executive', 'technical', 'fresh-graduate']).default('concise'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide your target role.' });
      return;
    }
    const result = await runStructuredAi<{ suggestions: { label: string; text: string }[] }>({
      systemInstruction: 'You are an expert resume writer. Return 3 distinct professional summary options tailored to the user’s actual facts only.',
      prompt: `Target Role: ${parsed.data.targetRole}\nTone: ${parsed.data.tone}\nCurrent Summary: ${parsed.data.currentSummary || '(none)'}\nExperience Facts: ${parsed.data.experienceHighlights || '(none provided)'}\nSkills: ${parsed.data.skills || '(none provided)'}\n\nWrite 3 distinct 2-3 sentence professional summaries. Never invent metrics, employers, years of experience, or skills not supplied above.`,
      thinkingLevel: 'minimal',
      schema: {
        type: 'object',
        properties: {
          suggestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                text: { type: 'string' },
              },
              required: ['label', 'text'],
            },
          },
        },
        required: ['suggestions'],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI summary error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'AI summary generation failed.' });
  }
});

app.post('/api/ai/enhance-bullet', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      bullet: z.string().min(3).max(1200),
      role: z.string().max(160).optional(),
      context: z.string().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a bullet point to improve.' });
      return;
    }
    const result = await runStructuredAi<{ options: string[]; note: string }>({
      systemInstruction: 'Transform rough resume responsibilities into clear, active, achievement-oriented bullet points without inventing numbers or fake outcomes. Use [X%] or [metric] placeholders when a number would help.',
      prompt: `Role: ${parsed.data.role || 'Not specified'}\nContext: ${parsed.data.context || 'Not specified'}\nOriginal bullet: "${parsed.data.bullet}"\n\nProvide 3 stronger rewrites plus a short coaching note.`,
      thinkingLevel: 'minimal',
      schema: {
        type: 'object',
        properties: {
          options: { type: 'array', items: { type: 'string' } },
          note: { type: 'string' },
        },
        required: ['options', 'note'],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI enhance bullet error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Bullet enhancement failed.' });
  }
});

app.post('/api/ai/improve-resume', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      resumeText: z.string().min(20).max(20_000),
      targetRole: z.string().max(160).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Add some resume content before running an AI review.' });
      return;
    }
    const result = await runStructuredAi<{
      strengths: string[];
      weaknesses: { section: string; issue: string; suggestion: string }[];
      careerSuggestions: string[];
      grammarFixes: { original: string; corrected: string; reason: string }[];
    }>({
      systemInstruction: 'You are a candid, helpful career editor. Identify concrete writing weaknesses, grammar issues, and realistic career positioning tips grounded strictly in the provided resume.',
      prompt: `Target Role: ${parsed.data.targetRole || 'Not specified'}\n\nResume Content:\n${parsed.data.resumeText}`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          strengths: { type: 'array', items: { type: 'string' } },
          weaknesses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                section: { type: 'string' },
                issue: { type: 'string' },
                suggestion: { type: 'string' },
              },
              required: ['section', 'issue', 'suggestion'],
            },
          },
          careerSuggestions: { type: 'array', items: { type: 'string' } },
          grammarFixes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                corrected: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['original', 'corrected', 'reason'],
            },
          },
        },
        required: ['strengths', 'weaknesses', 'careerSuggestions', 'grammarFixes'],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI improve error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Resume improvement review failed.' });
  }
});

app.post('/api/ai/skills', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      targetRole: z.string().min(2).max(160),
      currentSkills: z.string().max(2000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please specify a target role.' });
      return;
    }
    const result = await runStructuredAi<{
      technical: string[];
      tools: string[];
      soft: string[];
      languages: string[];
      reminder: string;
    }>({
      systemInstruction: 'Recommend relevant skills to review for a target role. Remind the user to select ONLY skills they genuinely possess.',
      prompt: `Target Role: ${parsed.data.targetRole}\nExisting Skills: ${parsed.data.currentSkills || '(none)'}\nSuggest up to 6 items per category not already listed.`,
      thinkingLevel: 'minimal',
      schema: {
        type: 'object',
        properties: {
          technical: { type: 'array', items: { type: 'string' } },
          tools: { type: 'array', items: { type: 'string' } },
          soft: { type: 'array', items: { type: 'string' } },
          languages: { type: 'array', items: { type: 'string' } },
          reminder: { type: 'string' },
        },
        required: ['technical', 'tools', 'soft', 'languages', 'reminder'],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI skills error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Skill recommendation failed.' });
  }
});

app.post('/api/ai/project-description', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().min(2).max(160),
      technologies: z.string().max(500).optional(),
      notes: z.string().min(5).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a project title and brief notes about what you built.' });
      return;
    }
    const result = await runStructuredAi<{ description: string; highlights: string[] }>({
      systemInstruction: 'Write a concise resume project description and 2 sharp highlight bullets strictly from the user’s notes.',
      prompt: `Project Title: ${parsed.data.title}\nTechnologies: ${parsed.data.technologies || 'Not specified'}\nNotes: ${parsed.data.notes}`,
      thinkingLevel: 'minimal',
      schema: {
        type: 'object',
        properties: {
          description: { type: 'string' },
          highlights: { type: 'array', items: { type: 'string' } },
        },
        required: ['description', 'highlights'],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI project description error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Project description generation failed.' });
  }
});

app.post('/api/ai/grammar', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({ text: z.string().min(3).max(8000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide text to proofread.' });
      return;
    }
    const result = await runStructuredAi<{
      correctedText: string;
      changes: { original: string; replacement: string; explanation: string }[];
    }>({
      systemInstruction: 'Proofread resume prose for grammar, spelling, punctuation, and tense consistency while preserving every fact.',
      prompt: parsed.data.text,
      thinkingLevel: 'minimal',
      schema: {
        type: 'object',
        properties: {
          correctedText: { type: 'string' },
          changes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                replacement: { type: 'string' },
                explanation: { type: 'string' },
              },
              required: ['original', 'replacement', 'explanation'],
            },
          },
        },
        required: ['correctedText', 'changes'],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI grammar error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Grammar check failed.' });
  }
});

app.post('/api/ai/generate-resume', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      prompt: z.string().min(15).max(8000),
      targetRole: z.string().max(160).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide your background details so the draft reflects your real experience.' });
      return;
    }
    const result = await runStructuredAi<{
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
    }>({
      systemInstruction: 'Structure ONLY the facts supplied by the user into a clean resume draft. Leave blank strings for missing fields — never invent employers, degrees, dates, metrics, or skills.',
      prompt: `Target Role: ${parsed.data.targetRole || 'Infer from user text if clearly stated'}\n\nUser Background Facts:\n${parsed.data.prompt}`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          fullName: { type: 'string' },
          title: { type: 'string' },
          email: { type: 'string' },
          phone: { type: 'string' },
          location: { type: 'string' },
          summary: { type: 'string' },
          experience: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                company: { type: 'string' },
                role: { type: 'string' },
                location: { type: 'string' },
                startDate: { type: 'string' },
                endDate: { type: 'string' },
                bullets: { type: 'array', items: { type: 'string' } },
                technologies: { type: 'string' },
              },
              required: ['company', 'role', 'location', 'startDate', 'endDate', 'bullets', 'technologies'],
            },
          },
          education: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                institution: { type: 'string' },
                degree: { type: 'string' },
                field: { type: 'string' },
                endDate: { type: 'string' },
                gpa: { type: 'string' },
              },
              required: ['institution', 'degree', 'field', 'endDate', 'gpa'],
            },
          },
          technicalSkills: { type: 'array', items: { type: 'string' } },
          tools: { type: 'array', items: { type: 'string' } },
          softSkills: { type: 'array', items: { type: 'string' } },
          note: { type: 'string' },
        },
        required: ['fullName', 'title', 'email', 'phone', 'location', 'summary', 'experience', 'education', 'technicalSkills', 'tools', 'softSkills', 'note'],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI generate resume error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Resume draft generation failed.' });
  }
});

app.post('/api/ai/tailor', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      resumeText: z.string().min(20).max(20_000),
      jobDescription: z.string().min(20).max(20_000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide both your resume content and the target job description.' });
      return;
    }
    const result = await runStructuredAi<{
      requiredSkills: string[];
      preferredQualifications: string[];
      importantKeywords: string[];
      matchedKeywords: string[];
      missingKeywords: string[];
      tailoredSummary: string;
      suggestions: string[];
    }>({
      systemInstruction: 'Compare a candidate’s real resume against a job description. Extract required vs preferred items and draft a tailored summary using ONLY qualifications genuinely present in the resume. Never insert missing skills into the summary.',
      prompt: `RESUME:\n${parsed.data.resumeText}\n\nJOB DESCRIPTION:\n${parsed.data.jobDescription}`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          requiredSkills: { type: 'array', items: { type: 'string' } },
          preferredQualifications: { type: 'array', items: { type: 'string' } },
          importantKeywords: { type: 'array', items: { type: 'string' } },
          matchedKeywords: { type: 'array', items: { type: 'string' } },
          missingKeywords: { type: 'array', items: { type: 'string' } },
          tailoredSummary: { type: 'string' },
          suggestions: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'requiredSkills',
          'preferredQualifications',
          'importantKeywords',
          'matchedKeywords',
          'missingKeywords',
          'tailoredSummary',
          'suggestions',
        ],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI tailor error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Job description tailoring failed.' });
  }
});

app.post('/api/ai/cover-letter', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      resumeText: z.string().max(15_000).optional(),
      companyName: z.string().min(1).max(160),
      jobTitle: z.string().min(1).max(160),
      jobDescription: z.string().max(15_000).optional(),
      candidateName: z.string().max(120).optional(),
      tone: z.enum(['professional', 'warm', 'direct']).default('professional'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide the company name and job title.' });
      return;
    }
    const result = await runStructuredAi<{ salutation: string; paragraphs: string[]; closing: string }>({
      systemInstruction: 'Write a crisp, grounded 3-paragraph cover letter using ONLY the candidate’s real resume background. Avoid flattery clichés and fabricated claims.',
      prompt: `Candidate: ${parsed.data.candidateName || 'Not specified'}\nCompany: ${parsed.data.companyName}\nRole: ${parsed.data.jobTitle}\nTone: ${parsed.data.tone}\nJob Description:\n${parsed.data.jobDescription || '(not provided)'}\n\nResume Background:\n${parsed.data.resumeText || '(none provided)'}`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          salutation: { type: 'string' },
          paragraphs: { type: 'array', items: { type: 'string' } },
          closing: { type: 'string' },
        },
        required: ['salutation', 'paragraphs', 'closing'],
      },
    });
    res.json(result);
  } catch (err) {
    console.error('AI cover letter error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Cover letter generation failed.' });
  }
});

app.post('/api/ai/interview-prep', aiRateLimiter, async (req, res) => {
  try {
    const schema = z.object({
      targetRole: z.string().min(2).max(160),
      resumeText: z.string().max(15_000).optional(),
      jobDescription: z.string().max(10_000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a target role for interview preparation.' });
      return;
    }
    const answer = await runTextAi({
      systemInstruction: 'Create practical interview preparation notes grounded in the user’s resume and target role: 5 likely questions, concise STAR guidance referencing their real work, and 3 smart questions to ask the interviewer.',
      prompt: `Target Role: ${parsed.data.targetRole}\n\nResume:\n${parsed.data.resumeText || '(none)'}\n\nJob Description:\n${parsed.data.jobDescription || '(none)'}`,
      thinkingLevel: 'low',
    });
    res.json({ guide: answer });
  } catch (err) {
    console.error('AI interview prep error:', err);
    res.status(502).json({ error: err instanceof Error ? err.message : 'Interview prep generation failed.' });
  }
});

// Mount Vite in dev or static dist in production
async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';
  const PORT = Number(process.env['PORT'] || 3000);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FolioCraft server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FolioCraft server:', err);
  process.exit(1);
});
