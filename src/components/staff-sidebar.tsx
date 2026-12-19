import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Dialog } from 'radix-ui'
import {
  LayoutDashboard,
  Inbox,
  Folder,
  Users,
  MessageSquareQuote,
  PanelLeft,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
} from 'lucide-react'
import wordmark from '../../IT project- Kreosphere build logo white secondary.png'
import mark from '../../Logomark.png'
import type { StaffUser } from './staff-access'

// Keep desktop and mobile destinations in sync, including nested edit views.
const destinations = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/inquiries', label: 'Inquiries', icon: Inbox, admin: true },
  { to: '/admin/projects', label: 'Projects', icon: Folder },
  {
    to: '/admin/testimonials',
    label: 'Testimonials',
    icon: MessageSquareQuote,
  },
  { to: '/admin/accounts', label: 'Accounts', icon: Users, admin: true },
] as const

export function StaffSidebar({
  user,
  path,
  onSignOut,
  busy,
}: {
  user: StaffUser
  path: string
  onSignOut: () => void
  busy: boolean
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  // Persist desktop width only. A mobile drawer always starts closed.
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem('staff-sidebar') === 'collapsed')
    } catch {
      /* Storage may be unavailable. */
    }
    const desktop = matchMedia('(min-width: 49rem)')
    const close = () => setOpen(false)
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])
  useEffect(() => setOpen(false), [path])
  function toggle() {
    setCollapsed(!collapsed)
    try {
      localStorage.setItem('staff-sidebar', collapsed ? 'open' : 'collapsed')
    } catch {
      /* Keep the in-memory preference. */
    }
  }
  const links = destinations.filter(
    (d) => !('admin' in d) || user.role === 'admin',
  )
  const current = links.find((d) =>
    d.to === '/admin'
      ? path.replace(/\/$/, '') === d.to
      : path === d.to || path.startsWith(d.to + '/'),
  )
  function navigation(compact: boolean) {
    return (
      <>
        <Link to="/" className="rail-brand" aria-label="Kreosphere home">
          <img src={compact ? mark : wordmark} alt="Kreosphere" />
        </Link>
        <nav aria-label="Staff navigation">
          {links.map((d) => (
            <Link
              key={d.to}
              to={d.to}
              title={compact ? d.label : undefined}
              aria-label={d.label}
              onClick={() => setOpen(false)}
              data-selected={current === d}
              activeOptions={{ exact: d.to === '/admin' }}
            >
              <d.icon aria-hidden="true" />
              {!compact && d.label}
            </Link>
          ))}
        </nav>
        <button
          className="rail-exit"
          title="Sign out"
          aria-label="Sign out"
          onClick={onSignOut}
          disabled={busy}
        >
          <LogOut />
          {!compact && 'Sign out'}
        </button>
      </>
    )
  }
  return (
    <>
      <aside className="staff-sidebar" data-compact={collapsed}>
        {navigation(collapsed)}
      </aside>
      <header className="staff-bar">
        <button
          className="desktop-toggle"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={toggle}
        >
          <PanelLeft />
        </button>
        {/* A modal drawer traps focus and supports Escape and outside clicks. */}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger
            className="mobile-toggle"
            aria-label="Open navigation"
          >
            <Menu />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="staff-overlay" />
            <Dialog.Content
              className="staff-sidebar staff-drawer"
              aria-describedby={undefined}
            >
              <Dialog.Title className="sr-only">Staff navigation</Dialog.Title>
              <Dialog.Close
                className="drawer-close"
                aria-label="Close navigation"
              >
                <X />
              </Dialog.Close>
              {navigation(false)}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <strong>{current?.label ?? 'Workspace'}</strong>
        <Link to="/" className="site-link" aria-label="View website">
          <span>View website</span>
          <ArrowUpRight />
        </Link>
        <span className="staff-avatar" aria-hidden="true">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="identity">
          {user.name}
          <small>{user.role}</small>
        </div>
      </header>
    </>
  )
}
