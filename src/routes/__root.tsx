import {
  HeadContent,
  Scripts,
  Link,
  createRootRoute,
} from '@tanstack/react-router'
import { Menu } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { Button } from '../components/ui/button'
import { introBootstrap, StudioIntro } from '../components/studio-intro'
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
const sections = [
  ['Portfolio', '/#work'],
  ['About us', '/#about'],
  ['Team', '/#team'],
  ['Testimonials', '/#testimonials'],
]

function Document({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introBootstrap }} />
        <HeadContent />
      </head>
      <body>
        <StudioIntro />
        <header className="studio-nav">
          <Link to="/" aria-label="Kreosphere home">
            <img src={logo} alt="Kreosphere" />
          </Link>
          <nav aria-label="Main navigation" className="studio-links">
            {sections.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <Button asChild className="pill nav-consult">
            <Link to="/contact">Book consultation ↗</Link>
          </Button>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button
                className="nav-toggle"
                size="icon"
                variant="ghost"
                aria-label="Main menu"
              >
                <Menu aria-hidden="true" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                className="nav-menu"
                align="end"
                sideOffset={14}
                collisionPadding={12}
                aria-label="Main navigation"
              >
                {sections.map(([label, href]) => (
                  <DropdownMenu.Item asChild key={href}>
                    <a href={href}>{label}</a>
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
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
