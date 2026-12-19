import {
  check,
  bigint,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from '../auth-schema'
import { sql } from 'drizzle-orm'

// Before: timestamp(name) stored a local wall-clock value. Use withTimezone
// below so audit and scheduling fields represent instants across time zones.
export const mediaAssets = pgTable(
  'media_assets',
  {
    // Before: text('id') with $defaultFn(crypto.randomUUID). Use uuid/defaultRandom
    // below so PostgreSQL validates IDs and generates them for every writer.
    id: uuid('id').primaryKey().defaultRandom(),
    objectKey: text('object_key').notNull().unique(),
    mimeType: text('mime_type').notNull(),
    // Before: integer('size_bytes') capped file sizes at the signed 32-bit limit.
    sizeBytes: bigint('size_bytes', { mode: 'bigint' }).notNull(),
    // Before: references(() => user.id) allowed an unknown uploader. Require the staff ID.
    uploadedBy: text('uploaded_by')
      .references(() => user.id)
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check('size_bytes_positive', sql`${table.sizeBytes} > 0`)],
)
