import { Link } from '@tanstack/react-router'
import type { InquirySummary } from '../../backend/dto/inquiry-responses'

// Reuse the same status vocabulary on the dashboard and in the inbox.
export const statuses = {
  new: 'New',
  in_progress: 'In progress',
  closed: 'Closed',
}

export function InquiryList({ items }: { items: InquirySummary[] }) {
  return (
    <table className="inquiry-table" aria-label="Inquiries">
      <thead>
        <tr>
          <th>Contact</th>
          <th>Service</th>
          <th>Status</th>
          <th>Received</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <td>
              <Link to="/admin/inquiries/$id" params={{ id: item.id }}>
                {item.name}
              </Link>
              <small>{item.company || item.email}</small>
            </td>
            <td>{item.service}</td>
            <td>
              <span className="badge" data-tone={item.status}>
                {statuses[item.status]}
              </span>
            </td>
            <td>
              <time dateTime={item.createdAt}>
                {new Date(item.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
