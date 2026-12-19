import { createFileRoute } from '@tanstack/react-router'
import { ContentList } from '../components/content-list'
export const Route = createFileRoute('/admin/projects/')({
  component: () => <ContentList collection="projects" />,
})
