import { rememberNotice } from '../components/notifications'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { createFileRoute, Link } from '@tanstack/react-router'
import { api, useAction } from '../lib/api'
export const Route = createFileRoute('/admin/reset-password')({
  validateSearch: (s: Record<string, unknown>) => ({
    token: typeof s.token === 'string' ? s.token : undefined,
  }),
  component: ResetPassword,
})
function ResetPassword() {
  const { token } = Route.useSearch()
  const action = useAction()
  return (
    <section>
      <h1>Choose a new password</h1>
      {token ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const newPassword = new FormData(e.currentTarget).get('password')
            void action.run(async () => {
              await api('auth/reset-password', 'POST', { token, newPassword })
              rememberNotice('reset')
              location.replace('/admin/login')
            })
          }}
        >
          <Label>
            New password
            <Input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              name="password"
            />
          </Label>
          <Button disabled={action.busy}>Reset password</Button>
          {action.error && <p role="alert">{action.error}</p>}
        </form>
      ) : (
        <p>This link is invalid or expired.</p>
      )}
      <Link to="/admin/forgot-password">Request another link</Link>
    </section>
  )
}
