import { useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApi } from '../lib/api'
import type { TestimonialListResponse } from '../../backend/dto/content-responses'

function TestimonialCarousel({ items }: TestimonialListResponse) {
  const [index, setIndex] = useState(0)
  const figure = useRef<HTMLElement>(null)
  const current = items[index]
  const multiple = items.length > 1

  // Animate the incoming quote only when the visitor allows motion.
  useGSAP(
    () => {
      const media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(figure.current, { y: 8, opacity: 0, duration: 0.25 })
      })
      return () => media.revert()
    },
    { dependencies: [current.id], revertOnUpdate: true },
  )

  return (
    <div>
      {multiple && (
        <div className="testimonial-controls">
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Previous testimonial"
            onClick={() =>
              setIndex((i) => (i + items.length - 1) % items.length)
            }
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <span>
            {index + 1} of {items.length}
          </span>
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Next testimonial"
            onClick={() => setIndex((i) => (i + 1) % items.length)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      )}
      <div aria-live="polite" aria-atomic="true">
        <figure ref={figure} className="quote">
          <blockquote>“{current.quote}”</blockquote>
          <figcaption>
            {[current.attribution, current.clientRole, current.company]
              .filter(Boolean)
              .join(' · ')}
          </figcaption>
        </figure>
      </div>
    </div>
  )
}

export function PublicTestimonials() {
  const { data, error, reload } =
    useApi<TestimonialListResponse>('v1/testimonials')
  return (
    <section id="testimonials">
      <h2>Testimonials</h2>
      {error ? (
        <p>
          Testimonials could not load.{' '}
          <Button onClick={reload}>Try again</Button>
        </p>
      ) : !data ? (
        <p>Loading testimonials…</p>
      ) : data.items.length === 0 ? (
        <p>No testimonials published yet.</p>
      ) : (
        <TestimonialCarousel items={data.items} />
      )}
    </section>
  )
}
