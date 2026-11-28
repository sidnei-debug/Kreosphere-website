import { sql } from 'drizzle-orm'
import {
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

// Before: timestamp(name) stored a local wall-clock value. Use withTimezone
// below so audit and scheduling fields represent instants across time zones.
export const projects = pgTable(
  'projects',
  {
    // Before: text('id') with $defaultFn(crypto.randomUUID). Use uuid/defaultRandom
    // below so PostgreSQL validates IDs and generates them for every writer.
    id: uuid('id').primaryKey().defaultRandom(),
    // Before: unique() alone allowed NULL slugs. Every project needs its URL key.
    slug: text('slug').notNull().unique(),
    // Before: integer('display_order') allowed ties. Unique still permits multiple NULL drafts.
    displayOrder: integer('display_order').unique(),
    // Before: defaultNow() alone allowed explicit NULL. Require the creation time.
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [check('display_order_positive', sql`${table.displayOrder} > 0`)],
)
