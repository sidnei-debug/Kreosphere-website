import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import mark from '../../Logomark.png'

// A twisted ribbon built from thin metallic hoops. Each slice occupies
// a different plane, so pointer movement changes the visible silhouette.
const hoops = Array.from({ length: 42 }, (_, index) => {
  const t = index / 41
  return {
    transform: `rotateZ(${t * 158 - 79}deg) rotateY(${t * 112 - 56}deg) translateX(${Math.sin(t * Math.PI * 2) * 9}%)`,
    borderRadius: `${44 + t * 6}% ${54 - t * 4}% 47% 53%`,
  }
})

export function KineticSculpture() {
  const stage = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const element = stage.current!
      const media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.sculpture-slice', {
          rotationZ: '-=75',
          scale: 0.46,
          stagger: 0.012,
          duration: 1.45,
          ease: 'power3.out',
        })
        gsap.from('.sculpture-seal', {
          scale: 0.65,
          rotation: -28,
          duration: 1.25,
          ease: 'back.out(1.2)',
        })
      })
      media.add(
        '(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)',
        () => {
          const object = element.querySelector('.sculpture-object')!
          const rotateX = gsap.quickTo(object, 'rotationX', {
            duration: 0.7,
            ease: 'power3.out',
          })
          const rotateY = gsap.quickTo(object, 'rotationY', {
            duration: 0.7,
            ease: 'power3.out',
          })
          function move(event: PointerEvent) {
            const bounds = element.getBoundingClientRect()
            rotateY(((event.clientX - bounds.left) / bounds.width - 0.5) * 52)
            rotateX((0.5 - (event.clientY - bounds.top) / bounds.height) * 38)
          }
          function rest() {
            rotateX(0)
            rotateY(0)
          }
          element.addEventListener('pointermove', move)
          element.addEventListener('pointerleave', rest)
          return () => {
            element.removeEventListener('pointermove', move)
            element.removeEventListener('pointerleave', rest)
          }
        },
      )
      return () => media.revert()
    },
    { scope: stage },
  )
  return (
    <div ref={stage} className="sculpture" aria-hidden="true">
      <div className="sculpture-object">
        {hoops.map((style, i) => (
          <i className="sculpture-slice" key={i} style={style} />
        ))}
      </div>
      <div className="sculpture-seal">
        <img src={mark} alt="" />
      </div>
    </div>
  )
}
