import { and, eq, sql } from 'drizzle-orm'
import { db } from '../lib/db'
import { projects, projectVersions, projectImages } from '../schema/schema'
import type { ProjectDraft, ImageRef } from '../dto/content-drafts'
import type { DraftSummary, ProjectCard } from '../dto/content-responses'
import { lockCollection, problem, type ContentTransaction } from './publication'

function content(draft: ProjectDraft, userId: string) {
  return {
    title: draft.title,
    summary: draft.summary,
    liveUrl: draft.liveUrl,
    challenge: draft.caseStudy?.challenge ?? null,
    solution: draft.caseStudy?.solution ?? null,
    outcome: draft.caseStudy?.outcome ?? null,
    updatedBy: userId,
  }
}
async function replaceImages(
  tx: ContentTransaction,
  projectId: string,
  draft: ProjectDraft,
) {
  await tx
    .delete(projectImages)
    .where(
      and(
        eq(projectImages.projectId, projectId),
        eq(projectImages.stage, 'draft'),
      ),
    )
  const images = [draft.cover, ...(draft.caseStudy?.screenshots ?? [])].flatMap(
    (image, position) =>
      image
        ? [
            {
              projectId,
              stage: 'draft' as const,
              position,
              mediaAssetId: image.assetId,
              altText: image.altText,
            },
          ]
        : [],
  )
  if (images.length) await tx.insert(projectImages).values(images)
}

export async function createProject(
  slug: string,
  draft: ProjectDraft,
  userId: string,
) {
  return db.transaction(async (tx) => {
    const [item] = await tx
      .insert(projects)
      .values({ slug })
      .onConflictDoNothing()
      .returning({ id: projects.id })
    if (!item) throw problem(409, 'Project slug already exists')
    await tx
      .insert(projectVersions)
      .values({ ...content(draft, userId), projectId: item.id, revision: 1 })
    await replaceImages(tx, item.id, draft)
    return { ...item, revision: 1 }
  })
}

export async function saveProject(
  id: string,
  expectedRevision: number,
  draft: ProjectDraft,
  userId: string,
) {
  return db.transaction(async (tx) => {
    const condition = and(
      eq(projectVersions.projectId, id),
      eq(projectVersions.stage, 'draft'),
    )
    const [saved] = await tx
      .update(projectVersions)
      .set({ ...content(draft, userId), revision: expectedRevision + 1 })
      .where(and(condition, eq(projectVersions.revision, expectedRevision)))
      .returning({
        id: projectVersions.projectId,
        revision: projectVersions.revision,
      })
    if (!saved) {
      const [existing] = await tx
        .select({ id: projectVersions.projectId })
        .from(projectVersions)
        .where(condition)
      throw existing
        ? problem(409, 'Draft changed. Reload the draft.')
        : problem(404, 'Draft not found')
    }
    await replaceImages(tx, id, draft)
    return saved
  })
}

export async function projectSummaries() {
  const { rows } = await db.execute<DraftSummary>(sql`
    select p.id, d.title as label, d.revision as "draftRevision", live.revision as "publishedRevision",
      p.display_order as "displayOrder", d.updated_at as "updatedAt"
    from projects p join project_versions d on d.project_id=p.id and d.stage='draft'
    left join project_versions live on live.project_id=p.id and live.stage='published'
    order by d.updated_at desc, p.id`)
  return { items: rows }
}

// Assemble content and ordered image references from one database snapshot.
type ProjectRow = {
  id: string
  slug: string
  revision: number
  draft: ProjectDraft
}
async function readVersions(stage: 'draft' | 'published', filter = sql`true`) {
  const { rows } = await db.execute<ProjectRow>(sql`
    select p.id,p.slug,v.revision,jsonb_build_object(
      'title',v.title,'summary',v.summary,'liveUrl',v.live_url,
      'cover',(select jsonb_build_object('assetId',i.media_asset_id,'altText',i.alt_text)
        from project_images i where (i.project_id,i.stage)=(v.project_id,v.stage) and i.position=0),
      'caseStudy',case when v.challenge is not null then jsonb_build_object(
        'challenge',v.challenge,'solution',v.solution,'outcome',v.outcome,
        'screenshots',coalesce((select jsonb_agg(jsonb_build_object('assetId',i.media_asset_id,'altText',i.alt_text) order by i.position)
          from project_images i where (i.project_id,i.stage)=(v.project_id,v.stage) and i.position>0),'[]'::jsonb)) end
    ) as draft from projects p join project_versions v on v.project_id=p.id
    where v.stage=${stage} and ${filter} order by p.display_order,p.id`)
  return rows
}
export async function readProjectDraft(id: string) {
  const [row] = await readVersions('draft', sql`p.id=${id}`)
  if (!row) throw problem(404, 'Draft not found')
  return row
}
function publicImage(image: ImageRef) {
  return { url: '/api/v1/media/' + image.assetId, altText: image.altText }
}
function card({ id, slug, draft }: ProjectRow): ProjectCard {
  if (!draft.cover) throw new Error('Published project has no cover')
  return {
    id,
    slug,
    title: draft.title,
    summary: draft.summary,
    liveUrl: draft.liveUrl,
    cover: publicImage(draft.cover),
    hasCaseStudy: !!draft.caseStudy,
  }
}
export async function projectCards() {
  try {
    return { items: (await readVersions('published')).map(card) }
  } catch (err) {
    const cause = (err as any).cause
    console.error({
      code: cause?.code,
      detail: cause?.detail,
      constraint: cause?.constraint ?? cause?.constraint_name,
      message: cause?.message,
    })
    throw err
  }
}
export async function publicCaseStudy(slug: string) {
  const [row] = await readVersions('published', sql`p.slug=${slug}`)
  if (!row?.draft.caseStudy) throw problem(404, 'Case study not found')
  const study = row.draft.caseStudy
  return {
    ...card(row),
    ...study,
    screenshots: study.screenshots.map(publicImage),
  }
}

export async function publishProject(
  id: string,
  expectedRevision: number,
  userId: string,
) {
  return db.transaction(async (tx) => {
    await lockCollection(tx, 'projects')
    const [draft] = await tx
      .select()
      .from(projectVersions)
      .where(
        and(
          eq(projectVersions.projectId, id),
          eq(projectVersions.stage, 'draft'),
        ),
      )
      .for('update')
    if (!draft) throw problem(404, 'Draft not found')
    if (draft.revision !== expectedRevision)
      throw problem(409, 'Draft changed. Reload the preview.')
    const images = await tx
      .select()
      .from(projectImages)
      .where(
        and(eq(projectImages.projectId, id), eq(projectImages.stage, 'draft')),
      )
    const fields: Record<string, string> = {}
    if (!draft.title.trim()) fields.title = 'Enter a title'
    if (!draft.summary.trim()) fields.summary = 'Enter a summary'
    if (!images.some((image) => image.position === 0))
      fields.cover = 'Choose a cover'
    if (draft.challenge !== null)
      for (const field of ['challenge', 'solution', 'outcome'] as const) {
        if (!draft[field]?.trim())
          fields[field] = 'Complete this case study field'
      }
    if (Object.keys(fields).length)
      throw problem(422, 'Complete the project before publishing', fields)
    // Cascading removal replaces the previous snapshot and its references together.
    await tx
      .delete(projectVersions)
      .where(
        and(
          eq(projectVersions.projectId, id),
          eq(projectVersions.stage, 'published'),
        ),
      )
    await tx.insert(projectVersions).values({
      ...draft,
      stage: 'published',
      updatedBy: userId,
      updatedAt: new Date(),
    })
    if (images.length)
      await tx
        .insert(projectImages)
        .values(
          images.map((image) => ({ ...image, stage: 'published' as const })),
        )
    await tx.execute(
      sql`update projects set display_order=(select coalesce(max(display_order),0)+1 from projects) where id=${id} and display_order is null`,
    )
    return { id, publishedRevision: expectedRevision }
  })
}
