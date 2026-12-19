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
  const dashboard =
    !!user &&
    !login &&
    !['/admin/forgot-password', '/admin/reset-password'].includes(path)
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
        {['/admin/forgot-password', '/admin/reset-password'].includes(path) ? (
          <Outlet />
        ) : error ? (
          <p role="alert">
            {error} <Button onClick={reload}>Retry</Button>
          </p>
        ) : data === undefined ? (
          <p>Checking session…</p>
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
