import { Button } from '@/components/ui/button'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useStaff } from '../components/staff-access'
import { useApi } from '../lib/api'
import type { InquiryCountsResponse } from '../../backend/dto/inquiry-responses'
export const Route = createFileRoute('/admin/')({ component: Overview })
function Overview() {
  const user = useStaff()
  const { data, error, reload } = useApi<InquiryCountsResponse>(
    user?.role === 'admin' ? 'v1/admin/inquiries/counts' : null,
  )
  return (
    <section>
      <h1>Workspace overview</h1>
      <p>Signed in as {user?.name}</p>
      {user?.role === 'admin' && (
        <>
          <h2>Inquiry counts</h2>
          {error ? (
            <p role="alert">
              {error} <Button onClick={reload}>Retry</Button>
            </p>
          ) : data ? (
            <dl className="metrics">
              {Object.entries(data).map(([key, value]) => (
                <div key={key}>
                  <dt>{key.replace('_', ' ')}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>Loading counts…</p>
          )}
          <Link to="/admin/inquiries">View inquiries →</Link>
        </>
      )}
      <p>
        <Link to="/admin/testimonials/new">Create a testimonial draft →</Link>
      </p>
    </section>
  )
}
