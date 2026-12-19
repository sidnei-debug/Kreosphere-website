import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import {
  TestimonialFields,
  readTestimonial,
} from '../components/testimonial-fields'
import { Button } from '../components/ui/button'
import { useStaff } from '../components/staff-access'
import { api, useAction, useApi } from '../lib/api'
import type {
  TestimonialDraftResponse,
  SaveDraftResponse,
  PublishResponse,
} from '../../backend/dto/content-responses'

export const Route = createFileRoute('/admin/testimonials/$id')({
  component: DraftPage,
})
function DraftPage() {
  const { id } = Route.useParams()
  const path = 'v1/staff/testimonials/' + encodeURIComponent(id)
  const { data, error, reload } = useApi<TestimonialDraftResponse>(
    path + '/draft',
  )
  return (
    <section>
      <Link to="/admin/testimonials">← Testimonials</Link>
      <h1>Edit testimonial</h1>
      {error ? (
        <p role="alert">
          {error} <Button onClick={reload}>Retry</Button>
        </p>
      ) : data ? (
        <DraftEditor key={data.id} initial={data} path={path} />
      ) : (
        <p>Loading draft…</p>
      )}
    </section>
  )
}
function DraftEditor({
  initial,
  path,
}: {
  initial: TestimonialDraftResponse
  path: string
}) {
  const user = useStaff()
  const action = useAction()
  const [saved, setSaved] = useState(initial)
  // Preview unsaved wording without changing the revision used for publishing.
  const [preview, setPreview] = useState(initial.draft)
  const [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState('')
  return (
    <>
      <p>Draft revision {saved.revision}</p>
      <div className="edit-grid">
        <form
          onChange={(event) => {
            setPreview(readTestimonial(event.currentTarget))
            setDirty(true)
            setMessage('')
          }}
          onSubmit={(e) => {
            e.preventDefault()
            const draft = readTestimonial(e.currentTarget)
            setMessage('')
            void action.run(async () => {
              const result = await api<SaveDraftResponse>(
                path + '/draft',
                'PUT',
                { expectedRevision: saved.revision, draft },
              )
              setSaved({ ...result, draft })
              setDirty(false)
              setMessage('Draft saved.')
            })
          }}
        >
          <fieldset disabled={action.busy}>
            <TestimonialFields draft={initial.draft} />
          </fieldset>
          <Button disabled={!dirty || action.busy}>Save changes</Button>
        </form>
        <div className="preview-column">
          <div className="panel">
            <h2>Testimonial preview</h2>
            <blockquote className="prose-lines">
              “{preview.quote || 'Add a quote'}”
            </blockquote>
            <strong>{preview.attribution || 'Client name'}</strong>
            <p className="muted">
              {[preview.clientRole, preview.company]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          {dirty && (
            <p className="muted">Save your changes before publishing.</p>
          )}
          {user?.role === 'admin' && (
            <Button
              disabled={dirty || action.busy}
              onClick={() => {
                setMessage('')
                void action.run(async () => {
                  if (
                    !saved.draft.quote.trim() ||
                    !saved.draft.attribution.trim()
                  )
                    throw new Error(
                      'Add a quote and attribution and save before publishing.',
                    )
                  if (
                    !window.confirm(
                      'Approve this wording and attribution for publication?',
                    )
                  )
                    return
                  const result = await api<PublishResponse>(
                    path + '/publish',
                    'POST',
                    { expectedRevision: saved.revision },
                  )
                  setMessage(
                    'Published revision ' + result.publishedRevision + '.',
                  )
                })
              }}
            >
              Publish saved revision
            </Button>
          )}
          <p role={action.error ? 'alert' : 'status'}>
            {action.error || message}
          </p>
          {action.error && (
            <Button variant="outline" onClick={() => location.reload()}>
              Discard local edits and reload
            </Button>
          )}
        </div>
      </div>
    </>
  )
}
