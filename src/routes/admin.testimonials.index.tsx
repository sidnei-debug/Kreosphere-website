import { createFileRoute } from '@tanstack/react-router'
import { ContentList } from '../components/content-list'
export const Route = createFileRoute('/admin/testimonials/')({
  component: () => <ContentList collection="testimonials" />,
})
