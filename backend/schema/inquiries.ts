import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

// Before: timestamp(name) stored a local wall-clock value. Use withTimezone
// below so audit and scheduling fields represent instants across time zones.
export const statusEnum = pgEnum('status', ['new', 'in_progress', 'closed'])

export const inquiries = pgTable(
  'inquiries',
  {
    // Before: text('id') with $defaultFn(crypto.randomUUID). Use uuid/defaultRandom
    // below so PostgreSQL validates IDs and generates them for every writer.
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    service: text('service').notNull(),
    message: text('message').notNull(),
    company: text('company'),
    budget: text('budget'),
    timeline: text('timeline'),
    source: text('source'),
    // Before: statusEnum() allowed NULL. New submissions start as new.
    status: statusEnum().notNull().default('new'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Before: timestamp('updated_at') allowed missing or stale modification times.
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('inquiries_recent_idx').on(t.createdAt, t.id)],
)

export type Inquiries = typeof inquiries.$inferSelect
