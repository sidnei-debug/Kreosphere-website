import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { api, useAction } from '../lib/api'
export const Route = createFileRoute('/admin/forgot-password')({
  component: ForgotPassword,
})
function ForgotPassword() {
  const [sent, setSent] = useState(false)
  const action = useAction()
  return (
    <section>
      <h1>Reset your password</h1>
      {sent ? (
        <p role="status">
          If your account exists, check your inbox for a reset link.
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const email = new FormData(e.currentTarget).get('email')
            void action.run(async () => {
              await api('auth/request-password-reset', 'POST', {
                email,
                redirectTo: location.origin + '/admin/reset-password',
              })
              setSent(true)
              return 'Password reset requested. Check your inbox.'
            })
          }}
        >
          <Label>
            Staff email
            <Input required type="email" name="email" autoComplete="email" />
          </Label>
          <Button disabled={action.busy}>Email reset link</Button>
          {action.error && <p role="alert">{action.error}</p>}
        </form>
      )}
      <Link to="/admin/login">Back to sign-in</Link>
    </section>
  )
}
