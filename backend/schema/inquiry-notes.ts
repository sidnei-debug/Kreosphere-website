import { sql } from 'drizzle-orm'
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { inquiries } from './inquiries'
import { user } from '../auth-schema'

// Before: timestamp(name) stored a local wall-clock value. Use withTimezone
// below so audit and scheduling fields represent instants across time zones.
export const inquiryNotes = pgTable(
  'inquiry_notes',
  {
    // Before: text('id') with $defaultFn(crypto.randomUUID). Use uuid/defaultRandom
    // below so PostgreSQL validates IDs and generates them for every writer.
    id: uuid('id').primaryKey().defaultRandom(),
    // Before: text('inquiry_id'). Match the referenced UUID primary key.
    inquiryId: uuid('inquiry_id')
      .references(() => inquiries.id)
      .notNull(), // Former FK alone allowed orphaned notes with NULL inquiry_id.
    authorId: text('author_id')
      .references(() => user.id)
      .notNull(),
    // Before: text('body').notNull() accepted blank notes. The check below rejects blanks.
    body: text('body').notNull(),
    // Before: timestamp('created_at') allowed undated notes. Set the insert time.
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check('inquiry_note_nonblank', sql`${t.body} ~ '[^[:space:]]'`),
    index('inquiry_notes_timeline_idx').on(t.inquiryId, t.createdAt),
  ],
)
