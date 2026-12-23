import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  defaultTemplateId: text('default_template_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const resumes = pgTable('resumes', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  templateId: text('template_id').notNull().default('swiss-executive'),
  data: jsonb('data').notNull(),
  customization: jsonb('customization').notNull(),
  targetRole: text('target_role'),
  atsScore: integer('ats_score'),
  versionLabel: text('version_label').notNull().default('v1'),
  parentResumeId: integer('parent_resume_id'),
  isFavorite: boolean('is_favorite').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const resumeVersions = pgTable('resume_versions', {
  id: serial('id').primaryKey(),
  resumeId: integer('resume_id')
    .references(() => resumes.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  label: text('label').notNull(),
  templateId: text('template_id').notNull(),
  data: jsonb('data').notNull(),
  customization: jsonb('customization').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const coverLetters = pgTable('cover_letters', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  resumeId: integer('resume_id').references(() => resumes.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  templateId: text('template_id').notNull().default('editorial-letter'),
  data: jsonb('data').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const savedDesigns = pgTable('saved_designs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  templateId: text('template_id').notNull(),
  customization: jsonb('customization').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const favoriteTemplates = pgTable(
  'favorite_templates',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    templateId: text('template_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('favorite_templates_user_tpl_idx').on(table.userId, table.templateId)],
);

export const atsReports = pgTable('ats_reports', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  resumeId: integer('resume_id').references(() => resumes.id, { onDelete: 'set null' }),
  sourceLabel: text('source_label').notNull(),
  jobTitle: text('job_title'),
  estimatedScore: integer('estimated_score').notNull(),
  report: jsonb('report').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  resumes: many(resumes),
  coverLetters: many(coverLetters),
  savedDesigns: many(savedDesigns),
  favoriteTemplates: many(favoriteTemplates),
  atsReports: many(atsReports),
}));

export const resumesRelations = relations(resumes, ({ one, many }) => ({
  user: one(users, { fields: [resumes.userId], references: [users.id] }),
  versions: many(resumeVersions),
}));

export const resumeVersionsRelations = relations(resumeVersions, ({ one }) => ({
  resume: one(resumes, { fields: [resumeVersions.resumeId], references: [resumes.id] }),
  user: one(users, { fields: [resumeVersions.userId], references: [users.id] }),
}));

export const coverLettersRelations = relations(coverLetters, ({ one }) => ({
  user: one(users, { fields: [coverLetters.userId], references: [users.id] }),
  resume: one(resumes, { fields: [coverLetters.resumeId], references: [resumes.id] }),
}));

export const savedDesignsRelations = relations(savedDesigns, ({ one }) => ({
  user: one(users, { fields: [savedDesigns.userId], references: [users.id] }),
}));

export const favoriteTemplatesRelations = relations(favoriteTemplates, ({ one }) => ({
  user: one(users, { fields: [favoriteTemplates.userId], references: [users.id] }),
}));

export const atsReportsRelations = relations(atsReports, ({ one }) => ({
  user: one(users, { fields: [atsReports.userId], references: [users.id] }),
  resume: one(resumes, { fields: [atsReports.resumeId], references: [resumes.id] }),
}));
