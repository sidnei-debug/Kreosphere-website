import { createFileRoute, Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import mark from '../../Logomark.png'

export const Route = createFileRoute('/')({ component: Home })
const services = [
  [
    'Branding & Design',
    'Identity systems, graphic design and campaign visuals.',
    'Brand identity',
    'Identity studies',
  ],
  [
    'Photography & Videography',
    'Commercial photography, film production and event coverage.',
    'Image & motion',
    'Frame studies',
  ],
  [
    'Marketing & Social Media',
    'Content creation, channel management and digital campaigns.',
    'Campaigns',
    'Campaign studies',
  ],
  [
    'Technology',
    'Websites, digital solutions and creative technology experiences.',
    'Digital',
    'Interface studies',
  ],
]
const briefs = [
  'A neighbourhood bakery needs a mark that reads on a paper bag, a shop window and a thumb-sized social avatar.',
  'A ceramicist is launching a new collection. The brief pairs close-up glaze photography with a short film of the throwing process.',
  'An independent record shop is planning a listening night. Posters, artist introductions and a release-day countdown carry the campaign.',
  'A furniture maker needs a mobile catalogue where customers can compare finishes and enquire about a made-to-order piece.',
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
        gsap.from('.hero-copy > *', {
          y: 24,
          opacity: 0,
          stagger: 0.09,
          duration: 0.75,
          ease: 'power3.out',
        })
        gsap.from('.orb', {
          rotation: -18,
          scale: 0.86,
          duration: 1.3,
          ease: 'power3.out',
        })
        const observer = new IntersectionObserver((entries) =>
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              gsap.fromTo(entry.target, { y: 18 }, { y: 0, duration: 0.65 })
              observer.unobserve(entry.target)
            }
          }),
        )
        root.current
          ?.querySelectorAll(
            'section > h2, .service, .profiles article, .quote',
          )
          .forEach((el) => observer.observe(el))
        return () => observer.disconnect()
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
          <h1>
            Where creativity
            <br />
            meets <em>technology.</em>
          </h1>
          <p>
            We help brands shape how they look, tell their story and reach the
            people who matter.
          </p>
          <div className="actions">
            <Link className="pill" to="/contact">
              Book consultation ↗
            </Link>
            <a href="#work">Explore our work ↓</a>
          </div>
        </div>
        <div className="orb" aria-hidden="true">
          <div />
          <img src={mark} alt="" />
        </div>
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
          <img src={mark} alt="" />
        </article>
      </section>
      <section id="about">
        <p className="eyebrow">About us</p>
        <h2>More than a creative agency.</h2>
        <p className="intro">
          Kreosphere brings media, technology and creativity into one sphere to
          help brands build, communicate and grow.
        </p>
      </section>
      <section id="team">
        <p className="eyebrow">Our team</p>
        <h2>One studio, four disciplines.</h2>
        <p className="intro">
          Design, production, marketing and development work together on a brand
          launch. You can also work with us on an individual service.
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
        <h2>Let’s build something great.</h2>
        <Link className="pill" to="/contact">
          Book consultation ↗
        </Link>
      </section>
    </main>
  )
}
