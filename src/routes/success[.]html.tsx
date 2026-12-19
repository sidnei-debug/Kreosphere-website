import { createFileRoute, redirect } from '@tanstack/react-router'
export const Route = createFileRoute('/success.html')({
  beforeLoad: ({ location }) => {
    throw redirect({ to: '/success', hash: location.hash, replace: true })
  },
})
