import { sql } from 'drizzle-orm'
import {
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  check,
  uuid,
} from 'drizzle-orm/pg-core'
import { mediaAssets } from './media-assets'
import { projectVersions, projectVersionStatus } from './project-version'

export const projectImages = pgTable(
  'project_images',
  {
    // Before: text('project_id'). Match the referenced UUID primary key.
    projectId: uuid('project_id').notNull(),
    // Before: text('stage') could not reference the PostgreSQL enum in the parent key.
    stage: projectVersionStatus('stage').notNull(),
    position: integer('position').notNull(),
    // Before: text('media_asset_id'). Match the referenced UUID primary key.
    mediaAssetId: uuid('media_asset_id')
      .notNull()
      .references(() => mediaAssets.id, { onDelete: 'restrict' }),
    altText: text('alt_text').notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.projectId, table.stage, table.position],
    }),
    foreignKey({
      name: 'project_images_version_fk',
      columns: [table.projectId, table.stage],
      foreignColumns: [projectVersions.projectId, projectVersions.stage],
    }).onDelete('cascade'),
    index('project_images_asset_stage_idx').on(table.mediaAssetId, table.stage),
    check('project_images_position_check', sql`${table.position} >= 0`),
  ],
)
