import {
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { projects } from './projects'
import { user } from '../auth-schema'

// Before: timestamp(name) stored a local wall-clock value. Use withTimezone
// below so audit and scheduling fields represent instants across time zones.
export const projectVersionStatus = pgEnum('project_status', [
  'draft',
  'published',
])

export const projectVersions = pgTable(
  'project_versions',
  {
    // Before: text('project_id'). Match the referenced UUID primary key.
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    stage: projectVersionStatus().default('draft').notNull(),
    revision: integer('revision').notNull(),
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    liveUrl: text('live_url'),
    challenge: text('challenge'),
    solution: text('solution'),
    outcome: text('outcome'),
    // Before: nullable updated_by and updated_at lost the last editor and edit time.
    updatedBy: text('updated_by')
      .references(() => user.id)
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    // Before: no version key. This prevents duplicate stages and gives project_images a valid FK target.
    primaryKey({ columns: [t.projectId, t.stage] }),
  ],
)
