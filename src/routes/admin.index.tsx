import { Button } from '@/components/ui/button'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Inbox,
  Clock3,
  CircleCheck,
  Plus,
  MessageSquareQuote,
  ArrowRight,
} from 'lucide-react'
import { useStaff } from '../components/staff-access'
import { InquiryList, statuses } from '../components/inquiry-list'
import { useApi } from '../lib/api'
import type {
  InquiryCountsResponse,
  ListInquiriesResponse,
} from '../../backend/dto/inquiry-responses'
export const Route = createFileRoute('/admin/')({ component: Overview })

function Overview() {
  const user = useStaff()
  return (
    <section>
      <div className="heading">
        <h1>Welcome back, {user?.name.trim().split(/\s+/)[0]}</h1>
        <div className="staff-actions">
          <Button variant="outline" asChild>
            <Link to="/admin/testimonials/new">
              <MessageSquareQuote />
              New testimonial
            </Link>
          </Button>
          <Button asChild>
            <Link to="/admin/projects/new">
              <Plus />
              New project
            </Link>
          </Button>
        </div>
      </div>
      {user?.role === 'admin' ? (
        <AdminOverview />
      ) : (
        <div className="panel">
          <h2>Studio content</h2>
          <p>Continue editing drafts or review what’s live on the website.</p>
          <div className="staff-actions">
            <Link to="/admin/projects">Browse projects →</Link>
            <Link to="/admin/testimonials">Browse testimonials →</Link>
          </div>
        </div>
      )}
    </section>
  )
}

// Only mount privileged requests for admins. Failures can be retried independently.
function AdminOverview() {
  const counts = useApi<InquiryCountsResponse>('v1/admin/inquiries/counts')
  const recent = useApi<ListInquiriesResponse>('v1/admin/inquiries?limit=5')
  const icons = { new: Inbox, in_progress: Clock3, closed: CircleCheck }
  return (
    <>
      <h2>Inquiry overview</h2>
      {counts.error ? (
        <p role="alert">
          {counts.error} <Button onClick={counts.reload}>Retry</Button>
        </p>
      ) : (
        <dl className="metrics" aria-busy={!counts.data}>
          {(['new', 'in_progress', 'closed'] as const).map((key) => {
            const Icon = icons[key]
            return (
              <div key={key}>
                <dt>
                  <span data-tone={key}>
                    <Icon />
                  </span>
                  {statuses[key]}
                </dt>
                <dd>{counts.data?.[key] ?? '—'}</dd>
              </div>
            )
          })}
        </dl>
      )}
      <div className="panel recent">
        <div className="heading">
          <h2>Recent inquiries</h2>
          <Link to="/admin/inquiries">
            View all <ArrowRight />
          </Link>
        </div>
        {recent.error ? (
          <p role="alert">
            {recent.error} <Button onClick={recent.reload}>Retry</Button>
          </p>
        ) : !recent.data ? (
          <p role="status">Loading inquiries…</p>
        ) : recent.data.items.length ? (
          <InquiryList items={recent.data.items} />
        ) : (
          <p className="muted">
            New contact form submissions will appear here.
          </p>
        )}
      </div>
    </>
  )
}
