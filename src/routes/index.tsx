import { PublicTestimonials } from '../components/public-testimonials'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { observeMotion } from '../components/viewport-motion'
import { PublicProjects } from '../components/public-projects'
import { ServiceTabs } from '../components/service-tabs'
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
        <ServiceTabs services={services} />
      </section>
      <PublicProjects />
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
      <PublicTestimonials />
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
