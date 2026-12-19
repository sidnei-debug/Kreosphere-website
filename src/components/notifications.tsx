import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Toast } from 'radix-ui'
import { CircleCheck, CircleAlert, X } from 'lucide-react'

type Notice = { id: number; message: string; tone: 'success' | 'error' }
type Notify = (message: string, tone?: Notice['tone']) => void
const Notifications = createContext<Notify | null>(null)
export function useNotify() {
  const notify = useContext(Notifications)
  if (!notify) throw new Error('Notification provider is missing')
  return notify
}

// Only carry known messages across full-page authentication redirects.
const redirectMessages = {
  signedIn: 'Signed in successfully.',
  signedOut: 'Signed out.',
  reset: 'Password updated. Sign in with your new password.',
  expired: 'Your session expired. Please sign in again.',
}
const storageKey = 'kreosphere.auth.notice'
export function rememberNotice(key: keyof typeof redirectMessages) {
  try {
    sessionStorage.setItem(storageKey, key)
  } catch {
    /* Authentication still works without storage. */
  }
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const sequence = useRef(0)
  const [notices, setNotices] = useState<Notice[]>([])
  // A small stack keeps successive saves visible without covering the page.
  const notify = useCallback<Notify>((message, tone = 'success') => {
    const notice = { id: ++sequence.current, message, tone }
    setNotices((current) => [...current.slice(-2), notice])
  }, [])
  useEffect(() => {
    try {
      const key = sessionStorage.getItem(storageKey)
      sessionStorage.removeItem(storageKey)
      if (key && Object.hasOwn(redirectMessages, key)) {
        notify(
          redirectMessages[key as keyof typeof redirectMessages],
          key === 'expired' ? 'error' : 'success',
        )
      }
    } catch {
      /* Storage is optional. */
    }
  }, [notify])
  return (
    <Notifications.Provider value={notify}>
      {children}
      <Toast.Provider duration={4500}>
        {notices.map(({ id, message, tone }) => (
          <Toast.Root
            key={id}
            className="site-toast"
            data-tone={tone}
            onOpenChange={(open) => {
              if (!open)
                setNotices((current) =>
                  current.filter((item) => item.id !== id),
                )
            }}
          >
            {tone === 'error' ? (
              <CircleAlert aria-hidden="true" />
            ) : (
              <CircleCheck aria-hidden="true" />
            )}
            <Toast.Description>{message}</Toast.Description>
            <Toast.Close aria-label="Dismiss notification">
              <X size={17} />
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport className="site-notifications" />
      </Toast.Provider>
    </Notifications.Provider>
  )
}
