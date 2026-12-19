import {
  ArrowUp,
  ArrowDown,
  Plus,
  Folder,
  MessageSquareQuote,
} from 'lucide-react'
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
  const Icon = project ? Folder : MessageSquareQuote
  // Reorder only the published collection, independently of draft revisions.
  const live = (data?.items ?? [])
    .filter((row) => row.publishedRevision !== null)
    .sort((a, b) => a.displayOrder! - b.displayOrder!)
  async function move(index: number, offset: number) {
    const ids = live.map((row) => row.id)
    ;[ids[index], ids[index + offset]] = [ids[index + offset], ids[index]]
    await api(path + '/order', 'PUT', { ids })
    reload()
    return 'Publication order updated.'
  }
  return (
    <section>
      <div className="heading">
        <h1>{project ? 'Projects' : 'Testimonials'}</h1>
        <Button asChild>
          <Link
            to={project ? '/admin/projects/new' : '/admin/testimonials/new'}
          >
            <Plus /> New {project ? 'project' : 'testimonial'}
          </Link>
        </Button>
      </div>
      {error ? (
        <p role="alert">
          {error} <Button onClick={reload}>Retry</Button>
        </p>
      ) : !data ? (
        <p>Loading drafts…</p>
      ) : !data.items.length ? (
        <p className="panel">
          No {collection} yet. Create a draft to get started.
        </p>
      ) : (
        <ul className="draft-grid">
          {data.items.map((item) => (
            <li key={item.id}>
              <Link
                to={project ? '/admin/projects/$id' : '/admin/testimonials/$id'}
                params={{ id: item.id }}
              >
                <div className="heading">
                  <Icon />
                  <span
                    className="badge"
                    data-tone={
                      item.publishedRevision === null
                        ? 'draft'
                        : item.draftRevision === item.publishedRevision
                          ? 'closed'
                          : 'in_progress'
                    }
                  >
                    {item.publishedRevision === null
                      ? 'Draft'
                      : item.draftRevision === item.publishedRevision
                        ? 'Published'
                        : 'Unpublished changes'}
                  </span>
                </div>
                <strong>{item.label || 'Untitled draft'}</strong>
                <small>
                  Revision {item.draftRevision} · Updated{' '}
                  {new Date(item.updatedAt).toLocaleDateString('en-GB')}
                </small>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {admin && live.length > 0 && (
        <>
          <h2>Publication order</h2>
          <ol className="publish-order">
            {live.map((item, index) => (
              <li key={item.id}>
                <span className="order-label">
                  {index + 1}. {item.label || 'Untitled'}{' '}
                  <small>Live revision {item.publishedRevision}</small>
                </span>
                <div className="staff-actions">
                  <Button
                    variant="outline"
                    aria-label={'Move ' + item.label + ' up'}
                    disabled={action.busy || index === 0}
                    onClick={() => void action.run(() => move(index, -1))}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="outline"
                    aria-label={'Move ' + item.label + ' down'}
                    disabled={action.busy || index === live.length - 1}
                    onClick={() => void action.run(() => move(index, 1))}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="outline"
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
                          return project
                            ? 'Project unpublished. Draft retained.'
                            : 'Testimonial unpublished. Draft retained.'
                        })
                    }}
                  >
                    Unpublish
                  </Button>
                </div>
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
