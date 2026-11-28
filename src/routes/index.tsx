import { createFileRoute, Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { observeMotion } from '../components/viewport-motion'
import { KineticSculpture } from '../components/kinetic-sculpture'

export const Route = createFileRoute('/')({ component: Home })
const services = [
  [
    'Branding & Design',
    'Give people something they can recognise across a shopfront, a screen or a printed label. We design logos, colour palettes, typography and campaign artwork your team can put to use.',
    'Brand identity',
    'A bakery’s everyday signature',
  ],
  [
    'Photography & Videography',
    'Show customers the details they would look for in person. We plan and shoot product photographs, short films and event coverage around where the images will appear.',
    'Image & motion',
    'Clay, glaze and afternoon light',
  ],
  [
    'Marketing & Social Media',
    'Give each post a job. We plan content, create campaign assets and manage social channels around what you want people to do next, from finding a product to signing up for an event.',
    'Campaigns',
    'An invitation to listening night',
  ],
  [
    'Technology',
    'Make the next step easy on a phone or a laptop. We build websites and digital experiences around the journey from a first visit to a booking, an enquiry or a closer look at a product.',
    'Digital',
    'From wood sample to enquiry',
  ],
]
const briefs = [
  'A neighbourhood bakery needs a mark that reads on a paper bag, a shop window and a thumb-sized social avatar. Picture a single-colour stamp for the bags and the same lettering painted at window scale. The everyday test is whether a customer can spot the bakery from across the street.',
  'A ceramicist is launching a new collection. The brief pairs close-up glaze photography with a short film of the throwing process. Side lighting picks out the ridges left by the maker’s hands. A wider shot shows the size of each piece beside a place setting.',
  'An independent record shop is planning a listening night. Posters, artist introductions and a release-day countdown carry the campaign. Each piece answers a different question: who’s playing, what the evening will sound like and how to reserve a place.',
  'A furniture maker needs a mobile catalogue where customers can compare finishes and enquire about a made-to-order piece. The proposed product page puts dimensions beside the photographs and carries the selected finish into the enquiry, so the maker knows exactly which piece caught someone’s eye.',
]
const profiles = [
  [
    'Brand designer',
    'Starts with the sketchbook, then tests the identity on the smallest label and the largest sign.',
  ],
  [
    'Visual producer',
    'Builds the shot list, directs the shoot and finds the frames that tell the story.',
  ],
  [
    'Campaign strategist',
    'Turns the launch brief into a publishing calendar with a clear purpose for each post.',
  ],
  [
    'Developer',
    'Translates the design into a fast, accessible experience and tests it on real screens.',
  ],
]
function Home() {
  const root = useRef<HTMLElement>(null)
  const [category, setCategory] = useState(0)
  useGSAP(
    () => {
      const media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const cleanups: Array<() => void> = []
        const scope = root.current!
        const title = scope.querySelector('h1')!
        const headline = gsap.from(
          title.querySelectorAll('.headline-line > span'),
          {
            paused: true,
            yPercent: 110,
            rotation: 4,
            transformOrigin: 'left bottom',
            duration: 1.7,
            stagger: 0.22,
            ease: 'power3.out',
          },
        )
        cleanups.push(
          observeMotion(title, (playing) => headline.paused(!playing)),
        )
        scope
          .querySelectorAll(
            '.hero-copy > p, .hero-copy .actions, section > h2, .profiles article, .quote',
          )
          .forEach((element) => {
            const reveal = gsap.from(element, {
              paused: true,
              y: 16,
              duration: 1.4,
              ease: 'power2.out',
            })
            cleanups.push(
              observeMotion(element, (playing) => reveal.paused(!playing)),
            )
          })
        return () => cleanups.forEach((cleanup) => cleanup())
      })
      return () => media.revert()
    },
    { scope: root },
  )
  useGSAP(
    () => {
      const cleanups = Array.from(
        root.current!.querySelectorAll('.study-copy, .study-art'),
      ).map((element) => {
        element.classList.add('motion-ready')
        const stop = observeMotion(element, (playing) =>
          element.classList.toggle('in-view', playing),
        )
        return () => {
          stop()
          element.classList.remove('motion-ready', 'in-view')
        }
      })
      return () => cleanups.forEach((cleanup) => cleanup())
    },
    { scope: root, dependencies: [category], revertOnUpdate: true },
  )
  return (
    <main ref={root}>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Creative-tech ecosystem</p>
          <h1 aria-label="Where creativity meets technology.">
            <span className="headline-line">
              <span>Where creativity</span>
            </span>
            <span className="headline-line">
              <span>
                meets <em>technology.</em>
              </span>
            </span>
          </h1>
          <p>
            We help brands shape how they look, tell their story and reach the
            people who matter. Come to us for a visual identity, a product shoot
            or a website. If you’re launching from scratch, we can bring all
            three together.
          </p>
          <div className="actions">
            <Link className="pill" to="/contact">
              Book consultation ↗
            </Link>
            <a href="#work">Explore our work ↓</a>
          </div>
        </div>
        <KineticSculpture />
      </section>
      <section id="services">
        <p className="eyebrow">Our services</p>
        <h2>Creativity without limits.</h2>
        <div className="services">
          {services.map(([name, desc], i) => (
            <article className="service" key={name}>
              <small>0{i + 1}</small>
              <h3>{name}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="work">
        <p className="eyebrow">Portfolio previews</p>
        <h2>Built in the sphere.</h2>
        <p className="intro">
          Explore four imagined commissions. Each starts with a brief you might
          bring to the studio and shows how a creative decision could play out
          in practice.
        </p>
        <div className="filters">
          {services.map((s, i) => (
            <button
              key={s[2]}
              aria-pressed={category === i}
              onClick={() => setCategory(i)}
            >
              {s[2]}
            </button>
          ))}
        </div>
        <article className={'study study-' + category} aria-live="polite">
          <div className="study-copy" key={category}>
            <span>Concept preview</span>
            <h3>{services[category][3]}</h3>
            <p>{briefs[category]}</p>
          </div>
          <div key={'art-' + category} className="study-art" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={{ '--i': i } as React.CSSProperties} />
            ))}
          </div>
        </article>
      </section>
      <section id="about">
        <p className="eyebrow">About us</p>
        <h2>More than a creative agency.</h2>
        <p className="intro">
          Imagine a clothing label preparing its first collection. The designer
          needs to know how the tags will print. The photographer needs to know
          which details matter. The website needs both before a customer can
          decide what to buy.
        </p>
        <p className="intro">
          That’s what we mean by a creative-tech ecosystem. We bring those
          decisions into the same conversation. If you already have an identity
          or an in-house team, the brief can start with the piece you’re
          missing.
        </p>
      </section>
      <section id="team">
        <p className="eyebrow">Our team</p>
        <h2>One studio, four disciplines.</h2>
        <p className="intro">
          On a product launch, the campaign strategist might ask for a vertical
          clip while the developer needs a wide image for the homepage. Planning
          both before the shoot gives the producer a clear shot list. Here’s how
          each discipline contributes.
        </p>
        <h3 className="profile-label">Sample team profiles</h3>
        <div className="profiles">
          {profiles.map(([role, description]) => (
            <article key={role}>
              <h3>{role}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="testimonials">
        <h2>Testimonials</h2>
        <figure className="quote">
          <figcaption>Sample testimonial · Brand launch</figcaption>
          <blockquote>
            “The first time we saw the packaging beside the website, it felt
            like the same brand. Even the little thank-you card sounded like
            us.”
          </blockquote>
        </figure>
      </section>
      <section className="closing">
        <h2>What are you working on?</h2>
        <p className="intro">
          Tell us who you’re trying to reach and what you want them to see, feel
          or do. A rough idea is enough to start the conversation.
        </p>
        <Link className="pill" to="/contact">
          Book consultation ↗
        </Link>
      </section>
    </main>
  )
}
