import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { AdminOnly } from '../components/staff-access'
import { api, useAction } from '../lib/api'
export const Route = createFileRoute('/admin/accounts/new')({
  component: () => (
    <AdminOnly>
      <NewAccount />
    </AdminOnly>
  ),
})
function NewAccount() {
  const action = useAction(),
    navigate = useNavigate()
  return (
    <section>
      <Link to="/admin/accounts">← Accounts</Link>
      <h1>Create staff account</h1>
      <p className="muted">
        Editors manage drafts. Admins can also publish, read inquiries and
        manage accounts.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const body = Object.fromEntries(new FormData(e.currentTarget))
          void action.run(async () => {
            await api('auth/admin/create-user', 'POST', body)
            await navigate({ to: '/admin/accounts' })
            return 'Staff account created.'
          })
        }}
      >
        <Label>
          Name
          <Input required name="name" />
        </Label>
        <Label>
          Email
          <Input required type="email" name="email" />
        </Label>
        <Label>
          Initial password
          <Input
            required
            type="password"
            minLength={8}
            name="password"
            autoComplete="new-password"
          />
        </Label>
        <Label>
          Role
          <Select name="role" defaultValue="editor">
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="editor">Editor</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </Label>
        <Button disabled={action.busy}>Create account</Button>
        {action.error && <p role="alert">{action.error}</p>}
      </form>
    </section>
  )
}
