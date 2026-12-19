import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { api, useAction } from '../lib/api'
import { useStaff } from './staff-access'
import { Button } from './ui/button'
import { Label } from './ui/label'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import type { ProjectDraft, ImageRef } from '../../backend/dto/content-drafts'
import type {
  ProjectDraftResponse,
  SaveDraftResponse,
  PublishResponse,
} from '../../backend/dto/content-responses'

const blank: ProjectDraft = {
  title: '',
  summary: '',
  cover: null,
  liveUrl: null,
  caseStudy: null,
}
export function ProjectEditor({ initial }: { initial?: ProjectDraftResponse }) {
  const navigate = useNavigate()
  const admin = useStaff()?.role === 'admin'
  const action = useAction()
  const [draft, setDraft] = useState(initial?.draft ?? blank)
  const [saved, setSaved] = useState(initial?.draft)
  const [revision, setRevision] = useState(initial?.revision)
  const [slug, setSlug] = useState(initial?.slug ?? '')
  const path = 'v1/staff/projects'
  function change(patch: Partial<ProjectDraft>) {
    setDraft({ ...draft, ...patch })
  }
  const study = draft.caseStudy
  function files(screenshots: ImageRef[]) {
    if (study) change({ caseStudy: { ...study, screenshots } })
  }
  async function upload(file: File, cover: boolean) {
    const form = new FormData()
    form.append('file', file)
    const asset = await api<{ id: string }>('v1/staff/media', 'POST', form)
    const image = { assetId: asset.id, altText: '' }
    if (cover) change({ cover: image })
    else files([...(study?.screenshots ?? []), image])
    return 'Image uploaded. Save the draft to keep this change.'
  }
  function picker(label: string, cover: boolean) {
    return (
      <Label className="upload-field">
        {label}
        <span className="muted">JPEG, PNG or WebP · Up to 8 MiB</span>
        <Input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void action.run(() => upload(file, cover))
          }}
        />
      </Label>
    )
  }
  function photo(image: ImageRef, update: (altText: string) => void) {
    return (
      <>
        <img
          style={{ maxWidth: '100%', maxHeight: '14rem' }}
          src={'/api/v1/staff/media/' + image.assetId}
          alt={image.altText}
        />
        <Label>
          Alt text
          <Input
            value={image.altText}
            onChange={(e) => update(e.target.value)}
          />
        </Label>
      </>
    )
  }
  return (
    <section>
      <Link to="/admin/projects">← Projects</Link>
      <h1>{initial ? 'Edit project' : 'New project'}</h1>
      <div className="edit-grid">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void action.run(async () => {
              if (!initial) {
                const created = await api<SaveDraftResponse>(path, 'POST', {
                  slug,
                  draft,
                })
                await navigate({
                  to: '/admin/projects/$id',
                  params: { id: created.id },
                })
                return 'Project draft created.'
              } else {
                const result = await api<SaveDraftResponse>(
                  path + '/' + initial.id + '/draft',
                  'PUT',
                  { expectedRevision: revision, draft },
                )
                setRevision(result.revision)
                setSaved(draft)
                return 'Project revision ' + result.revision + ' saved.'
              }
            })
          }}
        >
          <fieldset disabled={action.busy}>
            <Label>
              Slug{' '}
              <span className="muted">
                {initial
                  ? 'The project URL is permanent.'
                  : 'Use lowercase letters, numbers and hyphens. This cannot change later.'}
              </span>
              <Input
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                readOnly={!!initial}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
            </Label>
            <Label>
              Title
              <Input
                value={draft.title}
                onChange={(e) => change({ title: e.target.value })}
              />
            </Label>
            <Label>
              Summary
              <Textarea
                value={draft.summary}
                onChange={(e) => change({ summary: e.target.value })}
              />
            </Label>
            <Label>
              Live URL
              <Input
                type="url"
                value={draft.liveUrl ?? ''}
                onChange={(e) => change({ liveUrl: e.target.value || null })}
              />
            </Label>
            {picker('Upload cover', true)}
            {draft.cover && (
              <>
                {photo(draft.cover, (altText) =>
                  change({ cover: { ...draft.cover!, altText } }),
                )}
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => change({ cover: null })}
                >
                  Remove cover
                </Button>
              </>
            )}
            <Button
              variant="outline"
              type="button"
              onClick={() =>
                change({
                  caseStudy: study
                    ? null
                    : {
                        challenge: '',
                        solution: '',
                        outcome: '',
                        screenshots: [],
                      },
                })
              }
            >
              {study ? 'Remove case study' : 'Add case study'}
            </Button>
            {study && (
              <>
                {(['challenge', 'solution', 'outcome'] as const).map(
                  (field) => (
                    <Label key={field}>
                      {field.charAt(0).toUpperCase() + field.slice(1)}
                      <Textarea
                        value={study[field]}
                        onChange={(e) =>
                          change({
                            caseStudy: { ...study, [field]: e.target.value },
                          })
                        }
                      />
                    </Label>
                  ),
                )}
                {picker('Add screenshot', false)}
                {study.screenshots.map((image, index) => (
                  <div key={index}>
                    {photo(image, (altText) =>
                      files(
                        study.screenshots.map((entry, i) =>
                          i === index ? { ...entry, altText } : entry,
                        ),
                      ),
                    )}
                    <Button
                      variant="outline"
                      type="button"
                      disabled={!index}
                      onClick={() => {
                        const next = study.screenshots.slice()
                        next.splice(index - 1, 0, ...next.splice(index, 1))
                        files(next)
                      }}
                    >
                      Move up
                    </Button>
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() =>
                        files(study.screenshots.filter((_, i) => i !== index))
                      }
                    >
                      Remove screenshot
                    </Button>
                  </div>
                ))}
              </>
            )}
            <Button disabled={!!initial && draft === saved}>Save draft</Button>
          </fieldset>
        </form>
        {/* Preview the local draft, but publish only the last saved revision. */}
        <div className="preview-column">
          <details open>
            <summary>Project preview</summary>
            <h2>{draft.title || 'Untitled project'}</h2>
            {draft.cover && (
              <img
                width="320"
                src={'/api/v1/staff/media/' + draft.cover.assetId}
                alt={draft.cover.altText}
              />
            )}
            <p className="prose-lines">
              {draft.summary || 'Add a summary to introduce this project.'}
            </p>
            {study && (
              <>
                <strong>Challenge</strong>
                <p className="prose-lines">{study.challenge}</p>
                <strong>Solution</strong>
                <p className="prose-lines">{study.solution}</p>
                <strong>Outcome</strong>
                <p className="prose-lines">{study.outcome}</p>
                {study.screenshots.map((image, i) => (
                  <img
                    key={i}
                    width="240"
                    src={'/api/v1/staff/media/' + image.assetId}
                    alt={image.altText}
                  />
                ))}
              </>
            )}
          </details>
          {initial && (
            <p className="muted">
              {draft !== saved
                ? 'Unsaved changes'
                : 'Saved revision ' + revision}
            </p>
          )}
          {admin && initial && (
            <Button
              disabled={action.busy || draft !== saved}
              onClick={() =>
                void action.run(async () => {
                  const result = await api<PublishResponse>(
                    path + '/' + initial.id + '/publish',
                    'POST',
                    { expectedRevision: revision },
                  )
                  return (
                    'Project revision ' +
                    result.publishedRevision +
                    ' published.'
                  )
                })
              }
            >
              Publish revision {revision}
            </Button>
          )}
          {action.error && <p>{action.error}</p>}
          {action.error && initial && (
            <Button onClick={() => location.reload()}>
              Discard local edits and reload
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
