import { createFileRoute, redirect } from '@tanstack/react-router'
export const Route = createFileRoute('/contact.html')({
  beforeLoad: ({ location }) => {
    throw redirect({ to: '/contact', hash: location.hash, replace: true })
  },
})
