import { pgTable, text, timestamp, uuid, boolean, integer } from 'drizzle-orm/pg-core';

export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull().default('新对话'),
  type: text('type').notNull().default('chat'), // 'chat' | 'skill'
  skillId: text('skill_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  conversationId: uuid('conversation_id')
    .notNull()
    .references(() => conversations.id, { onDelete: 'cascade' }),
  role: text('role').notNull(), // 'user' | 'assistant' | 'system'
  content: text('content').notNull().default(''),
  parts: text('parts'),
  skillId: text('skill_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const skills = pgTable('skills', {
  id: text('id').primaryKey(), // e.g. 'schengen-itinerary'
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  description: text('description').notNull(),
  detail: text('detail').notNull().default(''),
  examples: text('examples').notNull().default('[]'), // JSON array of {input, output}
  author: text('author').notNull().default('官方'),
  isOfficial: boolean('is_official').notNull().default(false),
  version: text('version').notNull().default('1.0.0'),
  files: text('files').notNull().default('{}'), // JSON: { "SKILL.md": "content...", "prompt.txt": "content..." }
  prompt: text('prompt').notNull().default(''), // The skill's system prompt (from prompt.txt)
  status: text('status').notNull().default('draft'), // 'draft' | 'reviewing' | 'published' | 'offline'
  sortOrder: integer('sort_order').notNull().default(0), // lower = higher priority in store
  conversationId: uuid('conversation_id').references(() => conversations.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sandboxSnapshots = pgTable('sandbox_snapshots', {
  id: uuid('id').primaryKey().defaultRandom(),
  conversationId: uuid('conversation_id')
    .notNull()
    .references(() => conversations.id, { onDelete: 'cascade' }),
  files: text('files').notNull().default('{}'), // JSON: { "path": "content" }
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const installedSkills = pgTable('installed_skills', {
  id: uuid('id').primaryKey().defaultRandom(),
  skillId: text('skill_id')
    .notNull()
    .references(() => skills.id, { onDelete: 'cascade' }),
  installedAt: timestamp('installed_at', { withTimezone: true }).notNull().defaultNow(),
});
