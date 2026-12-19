import { test, expect, mock } from 'bun:test'
import sharp from 'sharp'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Pool } from 'pg'

// Each run migrates an isolated schema. Email is captured in-process.
test('staff, inquiry, publishing, media and session contracts', async () => {
  const database = process.env.TEST_DATABASE_URL
  if (!database)
    throw new Error('Set TEST_DATABASE_URL to a disposable PostgreSQL database')
  const schema = 'kreo_test_' + crypto.randomUUID().replaceAll('-', '')
  const control = new Pool({ connectionString: database })
  const url = new URL(database)
  url.searchParams.set('options', '-c search_path=' + schema)
  const directory = await mkdtemp(join(tmpdir(), 'kreosphere-media-'))
  Object.assign(process.env, {
    DATABASE_URL: url.href,
    MEDIA_DIR: directory,
    S3_BUCKET: '',
    RESEND_API_KEY: 'test-only',
    RESEND_FROM_EMAIL: 'studio@example.test',
    BETTER_AUTH_URL: 'http://localhost:5050',
    BETTER_AUTH_SECRET: 'test-only-74j8Gf2pSQQw4Zajp9xZ6neFd6Ed8aP8',
    DASHBOARD_URL: 'http://localhost:3000',
    INQUIRY_NOTIFICATION_EMAIL: 'inbox@example.test',
  })
  // Keep the application's message construction and replace only provider delivery.
  const mail: { to: string; text: string }[] = []
  mock.module('resend', () => ({
    Resend: class {
      emails = {
        send: async (message: { to: string; text: string }) => {
          mail.push(message)
          return { data: { id: 'test-receipt' }, error: null }
        },
      }
    },
  }))
  function resetUrl() {
    const message = mail.at(-1)
    expect(message?.to).toBe('editor@example.test')
    return new URL(message!.text.split(' ').at(-1)!)
  }
  await control.query('create schema ' + schema)
  const { db } = await import('../lib/db')
  const { app } = await import('../index')
  const { auth } = await import('../lib/auth')
  const pool = db.$client
  try {
    await pool.query(
      await readFile(
        new URL(
          '../drizzle/20261128225816_wealthy_slapstick/migration.sql',
          import.meta.url,
        ),
        'utf8',
      ),
    )
    const origin = 'http://localhost:3000'
    async function call(
      method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
      path: string,
      status: number,
      cookie = '',
      body?: Record<string, unknown>,
    ) {
      const res = await app.inject({
        method,
        url: path,
        headers: { cookie, origin, host: 'localhost:5050' },
        payload: body,
      })
      expect(
        res.statusCode,
        method + ' ' + path + ' ' + (res.statusCode === status ? '' : res.body),
      ).toBe(status)
      // Reordering and unpublishing must return an empty response.
      if (status === 204) expect(res.body).toBe('')
      return res
    }
    const authPath = '/api/auth',
      v = '/api/v1',
      staff = v + '/staff',
      password = 'test-password-123!'
    const adminUser = await auth.api.createUser({
      body: {
        email: 'admin@example.test',
        name: 'Admin',
        role: 'admin',
        password,
      },
    })
    async function login(email: string, pass = password) {
      const res = await call('POST', authPath + '/sign-in/email', 200, '', {
        email,
        password: pass,
      })
      return res.cookies.map((c) => c.name + '=' + c.value).join('; ')
    }
    const admin = await login(adminUser.user.email)
    const editorEmail = 'editor@example.test'
    const editorUser = (
      await call('POST', authPath + '/admin/create-user', 200, admin, {
        name: 'Editor',
        email: editorEmail,
        password,
        role: 'editor',
      })
    ).json().user
    const editor = await login(editorEmail)
    await call('GET', authPath + '/admin/list-users', 200, admin)
    await call('POST', authPath + '/admin/set-role', 200, admin, {
      userId: editorUser.id,
      role: 'editor',
    })
    await call('GET', authPath + '/admin/list-users', 403, editor)
    await call('POST', authPath + '/admin/create-user', 403, editor, {
      name: 'Denied',
      email: 'no@example.test',
      password,
      role: 'admin',
    })
    await call('POST', authPath + '/admin/set-role', 403, editor, {
      userId: editorUser.id,
      role: 'admin',
    })
    const signup = await app.inject({
      method: 'POST',
      url: authPath + '/sign-up/email',
      payload: { email: 'public@example.test', password, name: 'Public' },
    })
    expect(signup.statusCode).toBeGreaterThanOrEqual(400)
    const inquiry = v + '/inquiries',
      inbox = v + '/admin/inquiries'
    await call('GET', inbox, 401)
    await call('GET', inbox, 403, editor)
    await call('POST', inquiry, 400, '', { name: 'Incomplete' })
    const input = {
      name: 'Studio',
      company: 'Company',
      email: 'lead@example.test',
      phone: '12345',
      service: 'Branding',
      message: 'Private brief',
      budget: '100',
      timeline: 'Soon',
      source: 'Website',
    }
    // Reject invalid contact details before storing the one valid inquiry.
    await call('POST', inquiry, 400, '', { ...input, email: 'invalid' })
    await call('POST', inquiry, 400, '', { ...input, message: '   ' })
    expect((await call('POST', inquiry, 201, '', input)).json()).toEqual({
      received: true,
    })
    const { processNextNotification } =
      await import('../workers/inquiry-notifications')
    await processNextNotification(async () => {
      throw new Error('Simulated delivery failure')
    })
    expect(
      (await pool.query('select attempts,sent_at from inquiry_notifications'))
        .rows[0],
    ).toMatchObject({ attempts: 1, sent_at: null })
    await pool.query('update inquiry_notifications set next_attempt_at=now()')
    await processNextNotification()
    const notice = mail[0]!
    expect(notice.to).toBe('inbox@example.test')
    expect(notice.text).not.toContain(input.message)
    const notificationId = (
      await pool.query('select inquiry_id from inquiry_notifications')
    ).rows[0].inquiry_id
    expect(notice.text).toContain(origin + '/admin/inquiries/' + notificationId)
    expect(
      (await pool.query('select sent_at from inquiry_notifications')).rows[0]
        .sent_at,
    ).toBeTruthy()
    await call('POST', inquiry, 201, '', input)
    const page = (await call('GET', inbox + '?limit=1', 200, admin)).json()
    const inquiryId = page.items[0].id
    expect(
      (
        await call(
          'GET',
          inbox + '?cursor=' + encodeURIComponent(page.nextCursor),
          200,
          admin,
        )
      ).json().items[0].id,
    ).not.toBe(inquiryId)
    expect((await call('GET', inbox + '/counts', 200, admin)).json().new).toBe(
      2,
    )
    for (const status of ['in_progress', 'closed', 'new'])
      await call('PATCH', inbox + '/' + inquiryId, 200, admin, { status })
    await call('POST', inbox + '/' + inquiryId + '/notes', 201, admin, {
      body: 'Call tomorrow',
    })
    const detail = (
      await call('GET', inbox + '/' + inquiryId, 200, admin)
    ).json()
    expect(detail.status).toBe('new')
    expect(detail.notes[0].author.id).toBe(adminUser.user.id)
    const image = await sharp({
      create: { width: 2, height: 2, channels: 3, background: 'red' },
    })
      .png()
      .toBuffer()
    async function upload(bytes: Buffer, status: number) {
      const boundary = 'kreo-boundary'
      const reply = await app.inject({
        method: 'POST',
        url: staff + '/media',
        headers: {
          cookie: editor,
          'content-type': 'multipart/form-data; boundary=' + boundary,
        },
        payload: Buffer.concat([
          Buffer.from(
            '--' +
              boundary +
              '\r\nContent-Disposition: form-data; name="file"; filename="cover.png"\r\nContent-Type: image/png\r\n\r\n',
          ),
          bytes,
          Buffer.from('\r\n--' + boundary + '--\r\n'),
        ]),
      })
      expect(reply.statusCode, reply.body).toBe(status)
      return reply.json().id
    }
    await upload(Buffer.from('invalid'), 415)
    const first = await upload(image, 201),
      second = await upload(image, 201)
    await call('GET', staff + '/media/' + first, 401)
    await call('GET', staff + '/media/' + first, 200, editor)
    await call('GET', v + '/media/' + first, 404)
    for (const collection of ['projects', 'testimonials']) {
      const base = staff + '/' + collection,
        publicPath = v + '/' + collection
      const project = collection === 'projects'
      const draft = project
        ? {
            title: 'First',
            summary: 'Summary',
            liveUrl: null,
            cover: { assetId: first, altText: 'Cover' },
            caseStudy: {
              challenge: 'C',
              solution: 'S',
              outcome: 'O',
              screenshots: [
                { assetId: second, altText: 'Screenshot' },
                { assetId: first, altText: 'Detail' },
              ],
            },
          }
        : {
            quote: 'First',
            attribution: 'Client',
            clientRole: null,
            company: null,
          }
      await call('GET', base, 401)
      expect((await call('GET', base, 200, editor)).json().items).toEqual([])
      // Both collections start at revision one. Only projects reserve a slug.
      const create = async (slug: string) => {
        const saved = (
          await call(
            'POST',
            base,
            201,
            editor,
            project ? { slug, draft } : { draft },
          )
        ).json()
        expect(saved.revision).toBe(1)
        return saved.id
      }
      const a = await create('first'),
        b = await create('second')
      if (project)
        await call('POST', base, 409, editor, { slug: 'first', draft })
      const item = base + '/' + a
      // Verify the dashboard can open an unpublished item from its summary.
      const summaries = (await call('GET', base, 200, editor)).json().items
      expect(summaries).toHaveLength(2)
      expect(summaries.find((row: { id: string }) => row.id === a)).toEqual({
        id: a,
        label: project ? 'First' : 'Client',
        draftRevision: 1,
        publishedRevision: null,
        displayOrder: null,
        updatedAt: expect.any(String),
      })
      expect((await call('GET', item + '/draft', 200, editor)).json()).toEqual({
        id: a,
        revision: 1,
        draft,
        ...(project ? { slug: 'first' } : {}),
      })
      await call('POST', item + '/publish', 403, editor, {
        expectedRevision: 1,
      })
      await call('DELETE', item + '/publication', 403, editor)
      await call('PUT', base + '/order', 403, editor, { ids: [] })
      const published = await call('POST', item + '/publish', 200, admin, {
        expectedRevision: 1,
      })
      expect(published.json()).toEqual({ id: a, publishedRevision: 1 })
      await call('POST', base + '/' + b + '/publish', 200, admin, {
        expectedRevision: 1,
      })
      const changes = project
        ? {
            ...draft,
            title: 'Changed',
            cover: { assetId: second, altText: 'Replacement' },
            caseStudy: null,
          }
        : { ...draft, quote: 'Changed' }
      const saved = await call('PUT', item + '/draft', 200, editor, {
        expectedRevision: 1,
        draft: changes,
      })
      expect(saved.json()).toEqual({ id: a, revision: 2 })
      await call('PUT', item + '/draft', 409, editor, {
        expectedRevision: 1,
        draft: changes,
      })
      await call('POST', item + '/publish', 409, admin, { expectedRevision: 1 })
      // Public reads must still show the complete original snapshot.
      const live = (await call('GET', publicPath, 200)).json().items[0]
      if (project) {
        const media = v + '/media/'
        expect(live).toEqual({
          id: a,
          slug: 'first',
          title: 'First',
          summary: 'Summary',
          liveUrl: null,
          hasCaseStudy: true,
          cover: { url: media + first, altText: 'Cover' },
        })
        expect((await call('GET', publicPath + '/first', 200)).json()).toEqual({
          ...live,
          challenge: 'C',
          solution: 'S',
          outcome: 'O',
          screenshots: [
            { url: media + second, altText: 'Screenshot' },
            { url: media + first, altText: 'Detail' },
          ],
        })
        const asset = await call('GET', media + first, 200)
        expect(asset.headers['content-type']).toBe('image/png')
        expect(asset.rawPayload).toEqual(image)
      } else {
        expect(live).toEqual({ id: a, ...draft })
      }
      await call('PUT', base + '/order', 400, admin, { ids: [a, a] })
      await call('PUT', base + '/order', 409, admin, { ids: [a] })
      await call('PUT', base + '/order', 204, admin, { ids: [b, a] })
      await call('POST', item + '/publish', 200, admin, { expectedRevision: 2 })
      expect(
        (await call('GET', publicPath, 200))
          .json()
          .items.map((row: { id: string }) => row.id),
      ).toEqual([b, a])
      if (project) await call('GET', publicPath + '/first', 404)
      await call('DELETE', item + '/publication', 204, admin)
      if (project) await call('GET', v + '/media/' + first, 200)
      await call('DELETE', base + '/' + b + '/publication', 204, admin)
      if (project) await call('GET', v + '/media/' + first, 404)
      expect(
        (await call('GET', item + '/draft', 200, editor)).json().revision,
      ).toBe(2)
      await call('PUT', item + '/draft', 200, editor, {
        expectedRevision: 2,
        draft: project ? { ...changes, title: '' } : { ...changes, quote: '' },
      })
      await call('POST', item + '/publish', 422, admin, { expectedRevision: 3 })

      // A first publication racing an order change must yield a complete list.
      await call('POST', base + '/' + b + '/publish', 200, admin, {
        expectedRevision: 1,
      })
      const c = await create('third')
      const [ordering] = await Promise.all([
        app.inject({
          method: 'PUT',
          url: base + '/order',
          headers: { cookie: admin, origin },
          payload: { ids: [b] },
        }),
        call('POST', base + '/' + c + '/publish', 200, admin, {
          expectedRevision: 1,
        }),
      ])
      expect([204, 409]).toContain(ordering.statusCode)
      expect(
        (await call('GET', publicPath, 200))
          .json()
          .items.map((row: { id: string }) => row.id),
      ).toEqual([b, c])
    }
    const reset = {
      email: editorEmail,
      redirectTo: origin + '/admin/reset-password',
    }
    const known = (
      await call('POST', authPath + '/request-password-reset', 200, '', reset)
    ).json()
    expect(
      (
        await call('POST', authPath + '/request-password-reset', 200, '', {
          ...reset,
          email: 'absent@example.test',
        })
      ).json(),
    ).toEqual(known)
    const emailed = resetUrl()
    const callback = await app.inject({
      url: emailed.pathname + emailed.search,
    })
    expect(callback.statusCode).toBe(302)
    const destination = new URL(String(callback.headers.location))
    expect(destination.origin + destination.pathname).toBe(reset.redirectTo)
    const token = destination.searchParams.get('token')
    await call('POST', authPath + '/reset-password', 200, '', {
      token,
      newPassword: password + 'new',
    })
    await call('POST', authPath + '/reset-password', 400, '', {
      token,
      newPassword: password + 'other',
    })
    await login(editorEmail, password + 'new')
    await call('POST', authPath + '/request-password-reset', 200, '', reset)
    await pool.query(
      "update verification set expires_at=timestamp '2000-01-01'",
    )
    await call('POST', authPath + '/reset-password', 400, '', {
      token: resetUrl().pathname.split('/').pop(),
      newPassword: password,
    })
    await call('POST', authPath + '/sign-out', 200, admin, {})
    await call('GET', inbox, 401, admin)
    await pool.query("update session set expires_at=now()-interval '1 day'")
    await call('GET', staff + '/projects', 401, editor)
  } finally {
    await app.close()
    await pool.end()
    await control.query('drop schema ' + schema + ' cascade')
    await control.end()
    await rm(directory, { recursive: true, force: true })
  }
}, 60000)
