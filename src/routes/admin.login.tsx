import { rememberNotice } from '../components/notifications'
import { SessionLoader } from '../components/session-loader'
import { Label } from '@/components/ui/label'
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { api, useAction } from '../lib/api'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
export const Route = createFileRoute('/admin/login')({ component: Login })
function Login() {
  const [visible, setVisible] = useState(false)
  const { busy, error, run } = useAction()
  const [redirecting, setRedirecting] = useState(false)
  return (
    <section>
      {/* Preserve the form on failed sign-in and cover the redirect on success. */}
      {(busy || redirecting) && <SessionLoader />}
      <h1>Staff sign-in</h1>
      <p className="muted">Use your studio account to open the workspace.</p>
      <form
        inert={busy || redirecting}
        onSubmit={(e) => {
          e.preventDefault()
          const body = Object.fromEntries(new FormData(e.currentTarget))
          void run(async () => {
            await api('auth/sign-in/email', 'POST', body)
            setRedirecting(true)
            rememberNotice('signedIn')
            location.assign('/admin')
          })
        }}
      >
        <Label>
          Email
          <Input required type="email" name="email" autoComplete="username" />
        </Label>
        <div>
          <Label htmlFor="staff-password">Password</Label>
          <div className="password-field">
            <Input
              required
              id="staff-password"
              type={visible ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </Button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <Button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <Link to="/admin/forgot-password">Forgot your password?</Link>
    </section>
  )
}
