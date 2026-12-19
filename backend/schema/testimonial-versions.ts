import {
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from '../auth-schema'
import { projectVersionStatus } from './project-version'
import { testimonials } from './testimonials'

export const testimonialVersions = pgTable(
  'testimonial_versions',
  {
    testimonialId: uuid('testimonial_id')
      .notNull()
      .references(() => testimonials.id, { onDelete: 'cascade' }),
    stage: projectVersionStatus('stage').default('draft').notNull(),
    revision: integer('revision').notNull(),
    quote: text('quote').notNull(),
    attribution: text('attribution').notNull(),
    clientRole: text('client_role'),
    company: text('company'),
    updatedBy: text('updated_by')
      .notNull()
      .references(() => user.id),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.testimonialId, t.stage] })],
)
