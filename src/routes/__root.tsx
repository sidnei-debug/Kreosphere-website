import {
  HeadContent,
  Scripts,
  Link,
  createRootRoute,
} from '@tanstack/react-router'
import appCss from '../styles.css?url'
import logo from '../../IT project- Kreosphere build logo white secondary.png'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Kreosphere — Creative-tech studio' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap',
      },
    ],
  }),
  shellComponent: Document,
})
function Document({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <header>
          <Link to="/" aria-label="Kreosphere home">
            <img src={logo} alt="Kreosphere" />
          </Link>
          <nav aria-label="Main navigation">
            <a href="/#work">Portfolio</a>
            <a href="/#about">About us</a>
            <a href="/#team">Team</a>
            <a href="/#testimonials">Testimonials</a>
          </nav>
          <Link className="pill" to="/contact">
            Book consultation ↗
          </Link>
        </header>
        {children}
        <footer>
          <strong>Kreosphere</strong>
          <span>The Sphere of Creative Innovation.</span>
          <a href="https://www.instagram.com/kreospherehq/">Instagram</a>
          <a href="https://www.facebook.com/share/196QaWcd8y/">Facebook</a>
          <a href="https://www.linkedin.com/company/kreospherehq/">LinkedIn</a>
        </footer>
        <Scripts />
      </body>
    </html>
  )
}
