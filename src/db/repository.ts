import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  atsReports,
  coverLetters,
  favoriteTemplates,
  resumes,
  resumeVersions,
  savedDesigns,
  users,
} from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null, photoUrl?: string | null) {
  try {
    const [user] = await db
      .insert(users)
      .values({
        uid,
        email: email || '',
        displayName: displayName ?? null,
        photoUrl: photoUrl ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || '',
          ...(displayName !== undefined ? { displayName } : {}),
          ...(photoUrl !== undefined ? { photoUrl } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Could not sync user account.', { cause: error });
  }
}

export async function updateUserProfile(uid: string, patch: { displayName?: string | null; defaultTemplateId?: string | null }) {
  try {
    const [updated] = await db
      .update(users)
      .set({
        ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
        ...(patch.defaultTemplateId !== undefined ? { defaultTemplateId: patch.defaultTemplateId } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database user update failed:', error);
    throw new Error('Could not update account settings.', { cause: error });
  }
}

export async function listResumesForUser(userId: number) {
  try {
    return await db
      .select()
      .from(resumes)
      .where(eq(resumes.userId, userId))
      .orderBy(desc(resumes.updatedAt));
  } catch (error) {
    console.error('Database listResumes failed:', error);
    throw new Error('Could not load saved resumes.', { cause: error });
  }
}

export async function getResumeById(userId: number, resumeId: number) {
  try {
    const [row] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)));
    return row ?? null;
  } catch (error) {
    console.error('Database getResume failed:', error);
    throw new Error('Could not load resume.', { cause: error });
  }
}

export async function createResumeForUser(
  userId: number,
  payload: {
    title: string;
    templateId: string;
    data: unknown;
    customization: unknown;
    targetRole?: string | null;
    atsScore?: number | null;
    versionLabel?: string;
    parentResumeId?: number | null;
  },
) {
  try {
    const [created] = await db
      .insert(resumes)
      .values({
        userId,
        title: payload.title,
        templateId: payload.templateId,
        data: payload.data,
        customization: payload.customization,
        targetRole: payload.targetRole ?? null,
        atsScore: payload.atsScore ?? null,
        versionLabel: payload.versionLabel ?? 'v1',
        parentResumeId: payload.parentResumeId ?? null,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database createResume failed:', error);
    throw new Error('Could not create resume.', { cause: error });
  }
}

export async function updateResumeForUser(
  userId: number,
  resumeId: number,
  patch: Partial<{
    title: string;
    templateId: string;
    data: unknown;
    customization: unknown;
    targetRole: string | null;
    atsScore: number | null;
    versionLabel: string;
    isFavorite: boolean;
  }>,
) {
  try {
    const [updated] = await db
      .update(resumes)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database updateResume failed:', error);
    throw new Error('Could not save resume changes.', { cause: error });
  }
}

export async function deleteResumeForUser(userId: number, resumeId: number) {
  try {
    const [deleted] = await db
      .delete(resumes)
      .where(and(eq(resumes.id, resumeId), eq(resumes.userId, userId)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database deleteResume failed:', error);
    throw new Error('Could not delete resume.', { cause: error });
  }
}

export async function listVersionsForResume(userId: number, resumeId: number) {
  try {
    return await db
      .select()
      .from(resumeVersions)
      .where(and(eq(resumeVersions.userId, userId), eq(resumeVersions.resumeId, resumeId)))
      .orderBy(desc(resumeVersions.createdAt));
  } catch (error) {
    console.error('Database listVersions failed:', error);
    throw new Error('Could not load resume versions.', { cause: error });
  }
}

export async function createResumeVersion(
  userId: number,
  resumeId: number,
  payload: { label: string; templateId: string; data: unknown; customization: unknown },
) {
  try {
    const owns = await getResumeById(userId, resumeId);
    if (!owns) return null;
    const [created] = await db
      .insert(resumeVersions)
      .values({
        resumeId,
        userId,
        label: payload.label,
        templateId: payload.templateId,
        data: payload.data,
        customization: payload.customization,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database createResumeVersion failed:', error);
    throw new Error('Could not save version snapshot.', { cause: error });
  }
}

export async function listCoverLettersForUser(userId: number) {
  try {
    return await db
      .select()
      .from(coverLetters)
      .where(eq(coverLetters.userId, userId))
      .orderBy(desc(coverLetters.updatedAt));
  } catch (error) {
    console.error('Database listCoverLetters failed:', error);
    throw new Error('Could not load cover letters.', { cause: error });
  }
}

export async function createCoverLetterForUser(
  userId: number,
  payload: { title: string; templateId: string; resumeId?: number | null; data: unknown },
) {
  try {
    const [created] = await db
      .insert(coverLetters)
      .values({
        userId,
        resumeId: payload.resumeId ?? null,
        title: payload.title,
        templateId: payload.templateId,
        data: payload.data,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database createCoverLetter failed:', error);
    throw new Error('Could not save cover letter.', { cause: error });
  }
}

export async function updateCoverLetterForUser(
  userId: number,
  letterId: number,
  patch: Partial<{ title: string; templateId: string; data: unknown; resumeId: number | null }>,
) {
  try {
    const [updated] = await db
      .update(coverLetters)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(and(eq(coverLetters.id, letterId), eq(coverLetters.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database updateCoverLetter failed:', error);
    throw new Error('Could not update cover letter.', { cause: error });
  }
}

export async function deleteCoverLetterForUser(userId: number, letterId: number) {
  try {
    const [deleted] = await db
      .delete(coverLetters)
      .where(and(eq(coverLetters.id, letterId), eq(coverLetters.userId, userId)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database deleteCoverLetter failed:', error);
    throw new Error('Could not delete cover letter.', { cause: error });
  }
}

export async function listSavedDesignsForUser(userId: number) {
  try {
    return await db
      .select()
      .from(savedDesigns)
      .where(eq(savedDesigns.userId, userId))
      .orderBy(desc(savedDesigns.createdAt));
  } catch (error) {
    console.error('Database listSavedDesigns failed:', error);
    throw new Error('Could not load saved designs.', { cause: error });
  }
}

export async function createSavedDesignForUser(
  userId: number,
  payload: { name: string; templateId: string; customization: unknown },
) {
  try {
    const [created] = await db
      .insert(savedDesigns)
      .values({ userId, ...payload })
      .returning();
    return created;
  } catch (error) {
    console.error('Database createSavedDesign failed:', error);
    throw new Error('Could not save custom design.', { cause: error });
  }
}

export async function deleteSavedDesignForUser(userId: number, designId: number) {
  try {
    const [deleted] = await db
      .delete(savedDesigns)
      .where(and(eq(savedDesigns.id, designId), eq(savedDesigns.userId, userId)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database deleteSavedDesign failed:', error);
    throw new Error('Could not delete saved design.', { cause: error });
  }
}

export async function listFavoriteTemplateIds(userId: number) {
  try {
    const rows = await db
      .select({ templateId: favoriteTemplates.templateId })
      .from(favoriteTemplates)
      .where(eq(favoriteTemplates.userId, userId));
    return rows.map((r) => r.templateId);
  } catch (error) {
    console.error('Database listFavoriteTemplates failed:', error);
    throw new Error('Could not load favorite templates.', { cause: error });
  }
}

export async function toggleFavoriteTemplateForUser(userId: number, templateId: string) {
  try {
    const existing = await db
      .select()
      .from(favoriteTemplates)
      .where(and(eq(favoriteTemplates.userId, userId), eq(favoriteTemplates.templateId, templateId)));

    if (existing.length > 0) {
      await db
        .delete(favoriteTemplates)
        .where(and(eq(favoriteTemplates.userId, userId), eq(favoriteTemplates.templateId, templateId)));
      return { templateId, favorited: false };
    }

    await db
      .insert(favoriteTemplates)
      .values({ userId, templateId })
      .onConflictDoNothing();
    return { templateId, favorited: true };
  } catch (error) {
    console.error('Database toggleFavoriteTemplate failed:', error);
    throw new Error('Could not update favorite template.', { cause: error });
  }
}

export async function listAtsReportsForUser(userId: number) {
  try {
    return await db
      .select()
      .from(atsReports)
      .where(eq(atsReports.userId, userId))
      .orderBy(desc(atsReports.createdAt));
  } catch (error) {
    console.error('Database listAtsReports failed:', error);
    throw new Error('Could not load ATS reports.', { cause: error });
  }
}

export async function createAtsReportForUser(
  userId: number,
  payload: {
    resumeId?: number | null;
    sourceLabel: string;
    jobTitle?: string | null;
    estimatedScore: number;
    report: unknown;
  },
) {
  try {
    const [created] = await db
      .insert(atsReports)
      .values({
        userId,
        resumeId: payload.resumeId ?? null,
        sourceLabel: payload.sourceLabel,
        jobTitle: payload.jobTitle ?? null,
        estimatedScore: payload.estimatedScore,
        report: payload.report,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database createAtsReport failed:', error);
    throw new Error('Could not save ATS report.', { cause: error });
  }
}

export async function exportAllUserData(userId: number) {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    const [userResumes, userLetters, userDesigns, userFavs, userReports] = await Promise.all([
      listResumesForUser(userId),
      listCoverLettersForUser(userId),
      listSavedDesignsForUser(userId),
      listFavoriteTemplateIds(userId),
      listAtsReportsForUser(userId),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      account: user ? { email: user.email, displayName: user.displayName, createdAt: user.createdAt } : null,
      resumes: userResumes,
      coverLetters: userLetters,
      savedDesigns: userDesigns,
      favoriteTemplates: userFavs,
      atsReports: userReports,
    };
  } catch (error) {
    console.error('Database exportAllUserData failed:', error);
    throw new Error('Could not export account data.', { cause: error });
  }
}

export async function deleteUserAccountData(userId: number) {
  try {
    await db.delete(users).where(eq(users.id, userId));
    return { deleted: true };
  } catch (error) {
    console.error('Database deleteUser failed:', error);
    throw new Error('Could not delete account data.', { cause: error });
  }
}
