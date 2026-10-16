import { sqliteTable, text, integer, index, uniqueIndex, primaryKey } from 'drizzle-orm/sqlite-core';

export const profiles = sqliteTable('profiles', {
  userId: text('user_id').primaryKey(), name: text('name').notNull(),
  timezone: text('timezone').notNull().default('Africa/Mogadishu'),
  weeklyGoal: integer('weekly_goal').notNull().default(150),
});
export const courses = sqliteTable('courses', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), title: text('title').notNull(),
  platform: text('platform').notNull(), url: text('url').notNull(),
  total: integer('total').notNull(), completed: integer('completed').notNull().default(0),
  createdAt: text('created_at').notNull(),
}, t => [index('courses_user').on(t.userId)]);
export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(),
  courseId: text('course_id').notNull().references(() => courses.id),
  topic: text('topic').notNull(), date: text('date').notNull(), time: text('time').notNull(),
  minutes: integer('minutes').notNull(), done: integer('done').notNull().default(0),
  actualMinutes: integer('actual_minutes').notNull().default(0), units: integer('units').notNull().default(0),
  note: text('note').notNull().default(''), completedDate: text('completed_date'),
  completedAt: text('completed_at'),
}, t => [index('sessions_user_date').on(t.userId, t.date)]);
export const restDays = sqliteTable('rest_days', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), date: text('date').notNull(), week: text('week').notNull(),
}, t => [uniqueIndex('rest_user_week').on(t.userId, t.week)]);
export const circles = sqliteTable('circles', {
  id: text('id').primaryKey(), ownerId: text('owner_id').notNull(), name: text('name').notNull(),
  description: text('description').notNull(), topic: text('topic').notNull(), createdAt: text('created_at').notNull(),
});
export const members = sqliteTable('members', {
  circleId: text('circle_id').notNull().references(() => circles.id), userId: text('user_id').notNull(),
  joinedAt: text('joined_at').notNull(),
}, t => [primaryKey({ columns: [t.circleId, t.userId] }), index('members_user').on(t.userId)]);
export const posts = sqliteTable('posts', {
  id: text('id').primaryKey(), circleId: text('circle_id').notNull().references(() => circles.id),
  userId: text('user_id').notNull(), name: text('name').notNull(), body: text('body').notNull(),
  kind: text('kind').notNull(), createdAt: text('created_at').notNull(),
}, t => [index('posts_circle_time').on(t.circleId, t.createdAt)]);
