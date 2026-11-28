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
        Thank you for reaching out to Kreosphere. We’ve received your project
        enquiry and will get back to you soon.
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
