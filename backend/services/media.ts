import type { FastifyRequest, FastifyReply } from 'fastify'
import sharp from 'sharp'
import { mkdir, writeFile, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { eq, sql, and, exists } from 'drizzle-orm'
import { db } from '../lib/db'
import { mediaAssets, projectImages } from '../schema/schema'
import { problem } from '../repositories/publication'

// Configured buckets use private S3 objects. Local development uses a private directory.
const bucket = process.env.S3_BUCKET
  ? new Bun.S3Client({ bucket: process.env.S3_BUCKET })
  : null
const directory = resolve(process.env.MEDIA_DIR || '.private-media')
export async function uploadImage(req: FastifyRequest) {
  if (!req.isMultipart()) throw problem(415, 'Expected a multipart image')
  let bytes: Buffer | undefined
  let mimeType = ''
  for await (const part of req.parts()) {
    if (part.type !== 'file' || part.fieldname !== 'file' || bytes)
      throw problem(400, 'Supply one file field')
    bytes = await part.toBuffer()
    mimeType = part.mimetype
  }
  if (!bytes) throw problem(400, 'Image is required')
  const allowed: Record<string, string> = {
    'image/jpeg': 'jpeg',
    'image/png': 'png',
    'image/webp': 'webp',
  }
  try {
    const image = sharp(bytes, {
      limitInputPixels: 24_000_000,
      failOn: 'warning',
    })
    const meta = await image.metadata()
    if (
      !allowed[mimeType] ||
      meta.format !== allowed[mimeType] ||
      (meta.pages ?? 1) > 1
    )
      throw new Error()
    // Full decoding detects corrupt images and strips attached metadata.
    bytes = await image.rotate().toBuffer()
  } catch {
    throw problem(415, 'Supply a valid JPEG, PNG, or WebP image')
  }
  const key = crypto.randomUUID()
  const file = join(directory, key)
  if (bucket) await bucket.write(key, bytes, { type: mimeType })
  else {
    await mkdir(directory, { recursive: true, mode: 0o700 })
    await writeFile(file, bytes, { flag: 'wx', mode: 0o600 })
  }
  try {
    const [asset] = await db
      .insert(mediaAssets)
      .values({
        objectKey: key,
        mimeType,
        sizeBytes: BigInt(bytes.length),
        uploadedBy: req.getDecorator('contentUser'),
      })
      .returning({ id: mediaAssets.id })
    return { id: asset!.id, mimeType, sizeBytes: bytes.length }
  } catch (error) {
    if (bucket) await bucket.delete(key)
    else await unlink(file)
    throw error
  }
}
export async function serveImage(
  id: string,
  staff: boolean,
  reply: FastifyReply,
) {
  const publicReference = exists(
    db
      .select({ one: sql`1` })
      .from(projectImages)
      .where(
        and(
          eq(projectImages.mediaAssetId, mediaAssets.id),
          eq(projectImages.stage, 'published'),
        ),
      ),
  )
  const [asset] = await db
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, id), staff ? undefined : publicReference))
  if (!asset) throw problem(404, 'Image not found')
  const file = bucket
    ? bucket.file(asset.objectKey)
    : Bun.file(join(directory, asset.objectKey))
  return reply
    .header('Cache-Control', 'private, no-store')
    .header('X-Content-Type-Options', 'nosniff')
    .type(asset.mimeType)
    .send(file.stream())
}
