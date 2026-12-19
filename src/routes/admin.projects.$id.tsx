import { createFileRoute } from '@tanstack/react-router'
import { ProjectEditor } from '../components/project-editor'
import { useApi } from '../lib/api'
import { Button } from '../components/ui/button'
import type { ProjectDraftResponse } from '../../backend/dto/content-responses'
export const Route = createFileRoute('/admin/projects/$id')({ component: Page })
function Page() {
  const { id } = Route.useParams()
  const { data, error, reload } = useApi<ProjectDraftResponse>(
    'v1/staff/projects/' + id + '/draft',
  )
  if (error)
    return (
      <p role="alert">
        {error} <Button onClick={reload}>Retry</Button>
      </p>
    )
  return data ? (
    <ProjectEditor key={id} initial={data} />
  ) : (
    <p>Loading draft…</p>
  )
}
