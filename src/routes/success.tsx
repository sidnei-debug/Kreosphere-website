import { createFileRoute, Link } from '@tanstack/react-router'
export const Route = createFileRoute('/success')({
  head: () => ({ meta: [{ title: 'Enquiry received — Kreosphere' }] }),
  component: Success,
})
function Success() {
  return (
    <main className="page">
      <p className="eyebrow">Project enquiry</p>
      <h1>Enquiry received.</h1>
      <p>
        Thank you for sharing your brief. Our team will review it and use the
        contact details you provided to discuss the project. If you have
        reference images, an existing website or a launch date in mind, keep
        them handy for that conversation.
      </p>
      <div className="actions">
        <Link className="pill" to="/">
          Back to home
        </Link>
        <Link to="/contact">Submit another enquiry ↗</Link>
      </div>
    </main>
  )
}
