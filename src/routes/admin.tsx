import { rememberNotice } from '../components/notifications'
import { SessionLoader } from '../components/session-loader'
import { Button } from '@/components/ui/button'
import { StaffSidebar } from '../components/staff-sidebar'
import wordmark from '../../IT project- Kreosphere build logo white secondary.png'
import {
  createFileRoute,
  Link,
  Outlet,
  useLocation,
  Navigate,
} from '@tanstack/react-router'
import { useApi, api, useAction } from '../lib/api'
import { StaffContext, type StaffUser } from '../components/staff-access'
import '../staff.css'
export const Route = createFileRoute('/admin')({ component: Workspace })
function Workspace() {
  const path = useLocation({ select: (l) => l.pathname })
  const login = path === '/admin/login'
  const { data, error, reload } = useApi<{ user: StaffUser } | null>(
    'auth/get-session',
  )
  const action = useAction()
  const user = data?.user
  const recovery = ['/admin/forgot-password', '/admin/reset-password'].includes(
    path,
  )
  // Password recovery works independently of an existing session.
  if (!recovery && !error && data === undefined) return <SessionLoader />
  const dashboard = !!user && !login && !recovery
  return (
    <div className={dashboard ? 'workspace workspace-dashboard' : 'workspace'}>
      {dashboard && (
        <StaffSidebar
          user={user}
          path={path}
          busy={action.busy}
          onSignOut={() =>
            void action.run(async () => {
              await api('auth/sign-out', 'POST', {})
              rememberNotice('signedOut')
              location.assign('/admin/login')
            })
          }
        />
      )}
      {!dashboard && (
        <header>
          <Link to="/">
            <img className="staff-wordmark" src={wordmark} alt="Kreosphere" />
          </Link>
          <span>Staff workspace</span>
        </header>
      )}
      <main>
        {recovery ? (
          <Outlet />
        ) : error ? (
          <p role="alert">
            {error} <Button onClick={reload}>Retry</Button>
          </p>
        ) : !user ? (
          login ? (
            <Outlet />
          ) : (
            <Navigate to="/admin/login" replace />
          )
        ) : login ? (
          <Navigate to="/admin" replace />
        ) : (
          <StaffContext.Provider value={user}>
            {action.error && <p role="alert">{action.error}</p>}
            <Outlet />
          </StaffContext.Provider>
        )}
      </main>
    </div>
  )
}
