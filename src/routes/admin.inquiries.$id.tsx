import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { createFileRoute, Link } from '@tanstack/react-router'
import { AdminOnly } from '../components/staff-access'
import { api, useAction, useApi } from '../lib/api'
import type { InquiryDetail } from '../../backend/dto/inquiry-responses'
export const Route = createFileRoute('/admin/inquiries/$id')({
  component: DetailPage,
})
function DetailPage() {
  const { id } = Route.useParams()
  return (
    <AdminOnly>
      <Detail key={id} id={id} />
    </AdminOnly>
  )
}
function Detail({ id }: { id: string }) {
  const path = 'v1/admin/inquiries/' + encodeURIComponent(id)
  const { data, error, reload } = useApi<InquiryDetail>(path)
  const action = useAction()
  if (error)
    return (
      <p role="alert">
        {error} <Button onClick={reload}>Retry</Button>
      </p>
    )
  if (!data) return <p>Loading inquiry…</p>
  return (
    <section>
      <Link to="/admin/inquiries">← Inquiries</Link>
      <div className="heading">
        <div>
          <h1>{data.name}</h1>
          <p>
            {data.service} · {new Date(data.createdAt).toLocaleDateString()}
          </p>
        </div>{' '}
        <Label>
          Status
          <Select
            value={data.status}
            disabled={action.busy}
            onValueChange={(value) => {
              const status = value
              void action.run(async () => {
                await api(path, 'PATCH', { status })
                reload()
                return 'Inquiry status updated.'
              })
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="in_progress">In progress</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </Label>
      </div>
      <div className="detail-grid">
        <div className="panel">
          <dl className="details">
            {Object.entries({
              Email: data.email,
              Phone: data.phone,
              Company: data.company,
              Budget: data.budget,
              Timeline: data.timeline,
              Source: data.source,
            })
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          <h2>Project brief</h2>
          <p className="prose-lines">{data.message}</p>
          <Button asChild>
            <a href={'mailto:' + data.email}>Reply by email ↗</a>
          </Button>
        </div>
        <div className="panel">
          <h2>Internal notes</h2>
          <p className="muted">Only administrators can read these notes.</p>
          {data.notes.map((n) => (
            <article key={n.id}>
              <strong>{n.author.name}</strong> ·{' '}
              {new Date(n.createdAt).toLocaleString()}
              <p className="prose-lines">{n.body}</p>
            </article>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = e.currentTarget
              const body = String(new FormData(f).get('body')).trim()
              if (!body) return
              void action.run(async () => {
                await api(path + '/notes', 'POST', { body })
                f.reset()
                reload()
                return 'Internal note added.'
              })
            }}
          >
            <Label>
              New note
              <Textarea required name="body" rows={3} />
            </Label>
            <Button disabled={action.busy}>Add note</Button>
          </form>
          {action.error && <p role="alert">{action.error}</p>}
        </div>
      </div>
    </section>
  )
}
