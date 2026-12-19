import { sql } from 'drizzle-orm'
import {
  integer,
  pgTable,
  text,
  timestamp,
  index,
  uuid,
} from 'drizzle-orm/pg-core'
import { inquiries } from './inquiries'

// Before: timestamp(name) stored a local wall-clock value. Use withTimezone
// below so audit and scheduling fields represent instants across time zones.
export const inquiryNotifications = pgTable(
  'inquiry_notifications',
  {
    // Before: text('id') with $defaultFn(crypto.randomUUID). Use uuid/defaultRandom
    // below so PostgreSQL validates IDs and generates them for every writer.
    id: uuid('id').primaryKey().defaultRandom(),

    // Before: text('inquiry_id'). Match the referenced UUID primary key.

    inquiryId: uuid('inquiry_id')
      // Before: references(...).notNull() allowed duplicate notifications.
      .unique()
      .references(() => inquiries.id)
      .notNull(),
    // Before: text('recipient') allowed a job without an email destination.
    recipient: text('recipient').notNull(),
    attempts: integer('attempts').default(0).notNull(),
    nextAttemptAt: timestamp('next_attempt_at', {
      withTimezone: true,
    }).notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }),
  },
  (t) => [
    index('inquiry_notifications_pending_idx')
      .on(t.nextAttemptAt)
      .where(sql`${t.sentAt} is null`),
  ],
)
