import { and, asc, eq, isNull, lte, sql } from 'drizzle-orm'
import { db } from '../lib/db'
import { sendEmailNotification } from '../lib/email'
import { inquiryNotifications as jobs } from '../schema/inquiry-notifications'

export async function processNextNotification(send = sendEmailNotification) {
  const job = await db.transaction(async (tx) => {
    const [due] = await tx
      .select({ id: jobs.id })
      .from(jobs)
      .where(and(isNull(jobs.sentAt), lte(jobs.nextAttemptAt, sql`now()`)))
      .orderBy(asc(jobs.nextAttemptAt), asc(jobs.id))
      .limit(1)
      .for('update', { skipLocked: true })
    if (!due) return
    const [claimed] = await tx
      .update(jobs)
      .set({
        attempts: sql`${jobs.attempts} + 1`,
        nextAttemptAt: sql`now() + interval '5 minutes'`,
      })
      .where(eq(jobs.id, due.id))
      .returning()
    return claimed
  })
  if (!job) return false

  // A worker recovering an expired claim owns the newer attempt.
  const claim = and(
    eq(jobs.id, job.id),
    eq(jobs.attempts, job.attempts),
    isNull(jobs.sentAt),
  )
  try {
    await send(job)
  } catch (error) {
    const delaySeconds = Math.min(3600, 30 * 2 ** (job.attempts - 1))
    await db
      .update(jobs)
      .set({
        nextAttemptAt: sql`now() + ${delaySeconds} * interval '1 second'`,
      })
      .where(claim)
    console.error('Inquiry notification scheduled for retry', job.id, error)
    return true
  }
  await db
    .update(jobs)
    .set({ sentAt: sql`now()` })
    .where(claim)
  return true
}

if (import.meta.main) {
  while (true) {
    try {
      if (await processNextNotification()) continue
    } catch (error) {
      console.error('Inquiry notification worker failed', error)
    }
    await Bun.sleep(5000)
  }
}
