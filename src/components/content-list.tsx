import { Link } from '@tanstack/react-router'
import { useStaff } from './staff-access'
import { Button } from './ui/button'
import { api, useAction, useApi } from '../lib/api'
import type { StaffContentListResponse } from '../../backend/dto/content-responses'

export function ContentList({
  collection,
}: {
  collection: 'projects' | 'testimonials'
}) {
  const path = 'v1/staff/' + collection
  const { data, error, reload } = useApi<StaffContentListResponse>(path)
  const action = useAction()
  const admin = useStaff()?.role === 'admin'
  const project = collection === 'projects'
  const live = (data?.items ?? [])
    .filter((row) => row.publishedRevision !== null)
    .sort((a, b) => a.displayOrder! - b.displayOrder!)
  async function move(index: number, offset: number) {
    const ids = live.map((row) => row.id)
    ;[ids[index], ids[index + offset]] = [ids[index + offset], ids[index]]
    await api(path + '/order', 'PUT', { ids })
    reload()
  }
  return (
    <section>
      <h1>{project ? 'Projects' : 'Testimonials'}</h1>
      <Button asChild>
        <Link to={project ? '/admin/projects/new' : '/admin/testimonials/new'}>
          New {project ? 'project' : 'testimonial'}
        </Link>
      </Button>
      <h2>Drafts</h2>
      {error ? (
        <p role="alert">
          {error} <Button onClick={reload}>Retry</Button>
        </p>
      ) : !data ? (
        <p>Loading drafts…</p>
      ) : !data.items.length ? (
        <p>No drafts yet.</p>
      ) : (
        <ul>
          {data.items.map((item) => (
            <li key={item.id}>
              <Link
                to={project ? '/admin/projects/$id' : '/admin/testimonials/$id'}
                params={{ id: item.id }}
              >
                {item.label || 'Untitled draft'}
              </Link>{' '}
              · Draft {item.draftRevision} ·{' '}
              {item.publishedRevision === null
                ? 'Unpublished'
                : 'Published ' + item.publishedRevision}
            </li>
          ))}
        </ul>
      )}
      {admin && live.length > 0 && (
        <>
          <h2>Publication order</h2>
          <ol>
            {live.map((item, index) => (
              <li key={item.id}>
                {item.label}
                <Button
                  disabled={action.busy || index === 0}
                  onClick={() => void action.run(() => move(index, -1))}
                >
                  Move up
                </Button>
                <Button
                  disabled={action.busy || index === live.length - 1}
                  onClick={() => void action.run(() => move(index, 1))}
                >
                  Move down
                </Button>
                <Button
                  disabled={action.busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        'Remove this item from the public site? Its draft will be kept.',
                      )
                    )
                      void action.run(async () => {
                        await api(
                          path + '/' + item.id + '/publication',
                          'DELETE',
                        )
                        reload()
                      })
                  }}
                >
                  Unpublish
                </Button>
              </li>
            ))}
          </ol>
        </>
      )}
      {action.error && (
        <p role="alert">
          {action.error} <Button onClick={reload}>Refresh list</Button>
        </p>
      )}
    </section>
  )
}
