import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { InquiryList } from '../components/inquiry-list'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminOnly } from '../components/staff-access'
import { useApi } from '../lib/api'
import type { ListInquiriesResponse } from '../../backend/dto/inquiry-responses'
export const Route = createFileRoute('/admin/inquiries/')({
  component: () => (
    <AdminOnly>
      <Inbox />
    </AdminOnly>
  ),
})
function Inbox() {
  const [status, filter] = useState(''),
    [pages, setPages] = useState<string[]>([])
  const query = new URLSearchParams()
  if (status) query.set('status', status)
  if (pages.length) query.set('cursor', pages[pages.length - 1])
  const { data, error, reload } = useApi<ListInquiriesResponse>(
    'v1/admin/inquiries?' + query,
  )
  return (
    <section>
      <div className="heading">
        <h1>Inquiries</h1>
        <Label>
          Filter by status
          <Select
            value={status || 'all'}
            onValueChange={(value) => {
              filter(value === 'all' ? '' : value)
              setPages([])
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="in_progress">In progress</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </Label>
      </div>
      {error ? (
        <p role="alert">
          {error} <Button onClick={reload}>Retry</Button>
        </p>
      ) : !data ? (
        <p>Loading inquiries…</p>
      ) : (
        <>
          {data.items.length === 0 ? (
            <p className="panel">No inquiries match this view.</p>
          ) : (
            <InquiryList items={data.items} />
          )}
          <div className="pager">
            <Button
              disabled={!pages.length}
              onClick={() => setPages((p) => p.slice(0, -1))}
            >
              Previous
            </Button>
            <span>Page {pages.length + 1}</span>
            <Button
              disabled={!data.nextCursor}
              onClick={() => {
                if (data.nextCursor) setPages([...pages, data.nextCursor])
              }}
            >
              Next
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
