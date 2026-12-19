import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { observeMotion } from './viewport-motion'
import { Link } from '@tanstack/react-router'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import design from '../assets/services/design.jpg'
import production from '../assets/services/production.jpg'
import campaign from '../assets/services/campaign.jpg'
import technology from '../assets/services/technology.jpg'

const images = [design, production, campaign, technology]

function ServicePreview({
  name,
  description,
  image,
}: {
  name: string
  description: string
  image: string
}) {
  const media = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    const preferences = gsap.matchMedia()
    preferences.add('(prefers-reduced-motion: no-preference)', () => {
      const frame = media.current!
      const text = copy.current!
      const reveal = gsap
        .timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
        .fromTo(
          frame.querySelector('img'),
          { scale: 1.12 },
          { scale: 1, duration: 1.8 },
          0,
        )
        .fromTo(
          frame.querySelectorAll('.service-curtain i'),
          { scaleY: 1 },
          { scaleY: 0, duration: 1.1, stagger: 0.09 },
          0,
        )
      const lines = gsap.from(text.children, {
        paused: true,
        y: 18,
        opacity: 0.25,
        duration: 1.1,
        stagger: 0.15,
        ease: 'power2.out',
      })
      const stopImage = observeMotion(frame, (playing) =>
        reveal.paused(!playing),
      )
      const stopText = observeMotion(text, (playing) => lines.paused(!playing))
      return () => {
        stopImage()
        stopText()
      }
    })
    return () => preferences.revert()
  }, [])
  return (
    <>
      <div className="service-image" ref={media}>
        <img alt="" loading="lazy" src={image} width={920} height={640} />
        <div className="service-curtain" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="service-description" ref={copy}>
        <h3>{name}</h3>
        <p>{description}</p>
        <Link to="/contact">Discuss your project ↗</Link>
      </div>
    </>
  )
}

export function ServiceTabs({ services }: { services: string[][] }) {
  return (
    <Tabs defaultValue={services[0][0]}>
      <TabsList className="service-tabs" aria-label="Agency services">
        {services.map(([name]) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      {services.map(([name, description], index) => (
        <TabsContent key={name} value={name} className="service-panel">
          <ServicePreview
            name={name}
            description={description}
            image={images[index]}
          />
        </TabsContent>
      ))}
    </Tabs>
  )
}
