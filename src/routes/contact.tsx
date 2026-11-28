import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { options } from '../components/enquiry-options'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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
    for (const key of ['budget', 'timeline', 'source']) {
      if (inquiry[key] === 'unspecified' || !inquiry[key]) inquiry[key] = ''
    }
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
        <Label>
          Your name *<Input name="name" autoComplete="name" required />
        </Label>
        <Label>
          Agency or company
          <Input name="company" autoComplete="organization" />
        </Label>
        <Label>
          Email *
          <Input name="email" type="email" autoComplete="email" required />
        </Label>
        <Label>
          Phone number *
          <Input name="phone" type="tel" autoComplete="tel" required />
        </Label>
        <Label className="wide">
          Project name *<Input name="project" required />
        </Label>
        {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => (
          <div className="select-field" key={key}>
            <Label htmlFor={'enquiry-' + key}>
              {labels[key]}
              {key === 'service' ? ' *' : ''}
            </Label>
            <Select name={key} required={key === 'service'}>
              <SelectTrigger id={'enquiry-' + key}>
                <SelectValue placeholder="Select an option" />
              </SelectTrigger>
              <SelectContent position="popper">
                {key !== 'service' && (
                  <SelectItem value="unspecified">Leave unspecified</SelectItem>
                )}
                {options[key].map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
        <Label className="wide">
          Project details *
          <Textarea
            name="message"
            rows={5}
            required
            aria-describedby="brief-help"
          />
        </Label>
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
        <Button className="pill" disabled={busy}>
          {busy ? 'Sending…' : 'Send project enquiry ↗'}
        </Button>
      </form>
    </main>
  )
}
