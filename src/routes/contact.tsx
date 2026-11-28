import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { options } from '../components/enquiry-options'

export const Route = createFileRoute('/contact')({
  head: () => ({ meta: [{ title: 'Book a consultation — Kreosphere' }] }),
  component: Contact,
})
const labels = {
  service: 'Service',
  budget: 'Estimated budget',
  timeline: 'Project timeline',
  source: 'How did you hear about us?',
}
function Contact() {
  const navigate = useNavigate()
  const sending = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current) return
    const data = new FormData(event.currentTarget)
    const inquiry = Object.fromEntries(data)
    inquiry.message =
      String(data.get('project')) + '\n\n' + String(data.get('message'))
    delete inquiry.project
    sending.current = true
    setBusy(true)
    setError('')
    try {
      const response = await fetch(
        'https://zuufktlrgqusaqmqhfzr.supabase.co/rest/v1/inquiries',
        {
          method: 'POST',
          headers: {
            apikey: 'sb_publishable_ubMzulViD-5P8MCUM817IQ_haWeQK8m',
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({ ...inquiry, status: 'New' }),
        },
      )
      if (!response.ok) throw new Error('Submission failed')
    } catch {
      setError(
        'We couldn’t send your enquiry. Your answers are still here. Please try again.',
      )
      sending.current = false
      setBusy(false)
      return
    }
    await navigate({ to: '/success' })
  }
  return (
    <main className="page">
      <p className="eyebrow">Project enquiry</p>
      <h1>Book a consultation.</h1>
      <p>
        What are you planning, and where would you like a hand? Pick the service
        closest to your brief and mention any others in the project details. If
        your budget or timing is still open, you can leave those fields blank.
      </p>
      <form onSubmit={submit}>
        <label>
          Your name *<input name="name" autoComplete="name" required />
        </label>
        <label>
          Agency or company
          <input name="company" autoComplete="organization" />
        </label>
        <label>
          Email *
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Phone number *
          <input name="phone" type="tel" autoComplete="tel" required />
        </label>
        <label className="wide">
          Project name *<input name="project" required />
        </label>
        {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => (
          <label key={key}>
            {labels[key]}
            {key === 'service' ? ' *' : ''}
            <select name={key} defaultValue="" required={key === 'service'}>
              <option value="">Select an option</option>
              {options[key].map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label className="wide">
          Project details *
          <textarea
            name="message"
            rows={5}
            required
            aria-describedby="brief-help"
          />
        </label>
        <p id="brief-help" className="wide">
          Tell us about your audience, what you already have and what you need
          us to make. For example, “We have packaging for our new coffee blend
          and need product photos for our online shop before launch.”
        </p>
        {error && (
          <p className="wide" role="alert">
            {error}
          </p>
        )}
        <button className="pill" disabled={busy}>
          {busy ? 'Sending…' : 'Send project enquiry ↗'}
        </button>
      </form>
    </main>
  )
}
