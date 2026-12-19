import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminOnly, useStaff, type StaffUser } from '../components/staff-access'
import { api, useApi, useAction } from '../lib/api'
export const Route = createFileRoute('/admin/accounts/')({
  component: () => (
    <AdminOnly>
      <Accounts />
    </AdminOnly>
  ),
})
function Accounts() {
  const [offset, setOffset] = useState(0)
  const staff = useStaff()
  const { data, error, reload } = useApi<{
    users: (StaffUser & { email: string })[]
    total: number
  }>('auth/admin/list-users?limit=25&offset=' + offset)
  const action = useAction()
  return (
    <section>
      <div className="heading">
        <h1>Staff accounts</h1>
        <Button asChild>
          <Link to="/admin/accounts/new">Create account</Link>
        </Button>
      </div>
      {error ? (
        <p role="alert">
          {error} <Button onClick={reload}>Retry</Button>
        </p>
      ) : !data ? (
        <p>Loading accounts…</p>
      ) : (
        <>
          <ul className="records accounts">
            {data.users.map((u) => (
              <li key={u.id}>
                <span className="staff-avatar" aria-hidden="true">
                  {u.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <strong>{u.name}</strong>{' '}
                  {u.id === staff?.id && <span className="badge">You</span>}
                  <p className="muted">{u.email}</p>
                </div>
                <Label>
                  Role
                  <Select
                    disabled={action.busy || u.id === staff?.id}
                    value={u.role}
                    onValueChange={(value) => {
                      const role = value
                      void action.run(async () => {
                        await api('auth/admin/set-role', 'POST', {
                          userId: u.id,
                          role,
                        })
                        reload()
                        return 'Staff role updated.'
                      })
                    }}
                  >
                    <SelectTrigger aria-label={'Role for ' + u.name}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      {!['editor', 'admin'].includes(u.role) && (
                        <SelectItem value={u.role}>{u.role}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </Label>
              </li>
            ))}
          </ul>
          <div className="pager">
            <Button disabled={!offset} onClick={() => setOffset(offset - 25)}>
              Previous
            </Button>
            <Button
              disabled={offset + 25 >= data.total}
              onClick={() => setOffset(offset + 25)}
            >
              Next
            </Button>
          </div>
        </>
      )}
      {action.error && <p role="alert">{action.error}</p>}
    </section>
  )
}
