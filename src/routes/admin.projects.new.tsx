import { createFileRoute } from '@tanstack/react-router'
import { ProjectEditor } from '../components/project-editor'
export const Route = createFileRoute('/admin/projects/new')({
  component: () => <ProjectEditor />,
})
