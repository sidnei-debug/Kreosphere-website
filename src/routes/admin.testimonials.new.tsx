import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { api, useAction } from '../lib/api'
import { Button } from '../components/ui/button'
import {
  TestimonialFields,
  readTestimonial,
} from '../components/testimonial-fields'
import type { CreateContentResponse } from '../../backend/dto/content-responses'

export const Route = createFileRoute('/admin/testimonials/new')({
  component: NewDraft,
})
function NewDraft() {
  const action = useAction()
  const navigate = useNavigate()
  return (
    <section>
      <Link to="/admin/testimonials">← Testimonials</Link>
      <h1>New testimonial</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const draft = readTestimonial(e.currentTarget)
          void action.run(async () => {
            const saved = await api<CreateContentResponse>(
              'v1/staff/testimonials',
              'POST',
              { draft },
            )
            await navigate({
              to: '/admin/testimonials/$id',
              params: { id: saved.id },
            })
            return 'Testimonial draft created.'
          })
        }}
      >
        <TestimonialFields />
        <Button disabled={action.busy}>Create draft</Button>
        <p role="alert">{action.error}</p>
      </form>
    </section>
  )
}
