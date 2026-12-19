import { sql } from 'drizzle-orm'
import type { Database } from '../lib/db'

type Collection = 'projects' | 'testimonials'
export type ContentTransaction = Parameters<
  Parameters<Database['transaction']>[0]
>[0]

export function problem(
  statusCode: number,
  message: string,
  fields?: Record<string, string>,
) {
  return Object.assign(new Error(message), { statusCode, fields })
}

// Serialize changes to membership and positions, including first publication.
export async function lockCollection(
  tx: ContentTransaction,
  collection: Collection,
) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${collection}))`)
}

export async function unpublish(
  db: Database,
  collection: Collection,
  id: string,
) {
  const table = sql.identifier(collection)
  const singular = collection === 'projects' ? 'project' : 'testimonial'
  await db.transaction(async (tx) => {
    await lockCollection(tx, collection)
    const removed = await tx.execute<{
      id: number
    }>(sql`delete from ${sql.identifier(singular + '_versions')}
      where ${sql.identifier(singular + '_id')} = ${id} and stage = 'published' returning 1`)
    if (!removed.rows.length) throw problem(404, 'Publication not found')
    await tx.execute(
      sql`update ${table} set display_order = null where id = ${id}`,
    )
  })
}

export async function reorder(
  db: Database,
  collection: Collection,
  ids: string[],
) {
  const ordered = ids.map((id) => id.toLowerCase())
  if (new Set(ordered).size !== ordered.length)
    throw problem(400, 'Each ID must appear once')
  const table = sql.identifier(collection)
  await db.transaction(async (tx) => {
    await lockCollection(tx, collection)
    const { rows } = await tx.execute<{ id: string }>(
      sql`select id from ${table} where display_order is not null`,
    )
    const published = new Set(rows.map((row) => row.id))
    if (
      ordered.length !== published.size ||
      ordered.some((id) => !published.has(id))
    ) {
      throw problem(409, 'Published items have changed. Reload the list.')
    }
    // Free occupied positions before assigning the requested permutation.
    await tx.execute(
      sql`update ${table} set display_order = null where display_order is not null`,
    )
    await tx.execute(sql`update ${table} as item set display_order = ordered.position
      from jsonb_array_elements_text(${JSON.stringify(ordered)}::jsonb) with ordinality as ordered(id,position)
      where item.id = ordered.id::uuid`)
  })
}
