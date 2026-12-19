import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import type { TestimonialDraft } from '../../backend/dto/content-drafts'

export function TestimonialFields({ draft }: { draft?: TestimonialDraft }) {
  return (
    <>
      <Label>
        Quote
        <Textarea name="quote" rows={5} defaultValue={draft?.quote} />
      </Label>
      <Label>
        Attribution
        <Input name="attribution" defaultValue={draft?.attribution} />
      </Label>
      <Label>
        Client role (optional)
        <Input name="clientRole" defaultValue={draft?.clientRole ?? ''} />
      </Label>
      <Label>
        Company (optional)
        <Input name="company" defaultValue={draft?.company ?? ''} />
      </Label>
    </>
  )
}

export function readTestimonial(form: HTMLFormElement): TestimonialDraft {
  const data = new FormData(form)
  const field = (name: string) => String(data.get(name) ?? '')
  return {
    quote: field('quote'),
    attribution: field('attribution'),
    clientRole: field('clientRole') || null,
    company: field('company') || null,
  }
}
