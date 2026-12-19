import { NotificationProvider } from '../components/notifications'
import {
  useRouterState,
  HeadContent,
  Scripts,
  Link,
  createRootRoute,
} from '@tanstack/react-router'
import { ArrowUp, Menu } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { Button } from '../components/ui/button'
import { introBootstrap, StudioIntro } from '../components/studio-intro'
import appCss from '../styles.css?url'
import logo from '../../IT project- Kreosphere build logo white secondary.png'

import instagram from '../assets/social/instagram.svg'
import facebook from '../assets/social/facebook.svg'
import linkedin from '../assets/social/linkedin.svg'

const profiles = [
  {
    name: 'Instagram',
    icon: instagram,
    href: 'https://www.instagram.com/kreospherehq/',
  },
  {
    name: 'Facebook',
    icon: facebook,
    href: 'https://www.facebook.com/share/196QaWcd8y/',
  },
  {
    name: 'LinkedIn',
    icon: linkedin,
    href: 'https://www.linkedin.com/company/kreospherehq/',
  },
]

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Kreosphere — Creative-tech studio' },
    ],
    links: [
      { rel: 'icon', type: 'image/png', href: '/favicon.png' },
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
  const staff = useRouterState({
    select: (state) => state.location.pathname.startsWith('/admin'),
  })
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {!staff && (
          <script dangerouslySetInnerHTML={{ __html: introBootstrap }} />
        )}
        <HeadContent />
      </head>
      <body id="top">
        {!staff && (
          <>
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
          </>
        )}
        <NotificationProvider>{children}</NotificationProvider>
        {!staff && (
          <footer className="studio-footer">
            <div className="footer-main">
              <div className="footer-brand">
                <Link to="/" aria-label="Kreosphere home">
                  <img src={logo} alt="" />
                </Link>
                <p>The Sphere of Creative Innovation.</p>
              </div>
              <nav aria-labelledby="footer-studio" className="footer-links">
                <h2 id="footer-studio">Studio</h2>
                <a href="/#services">Services</a>
                {sections.map(([label, href]) => (
                  <a key={href} href={href}>
                    {label}
                  </a>
                ))}
                <Link to="/contact">Book consultation ↗</Link>
                <Link to="/admin">Staff workspace</Link>
              </nav>
              <div>
                <h2 id="footer-social">Follow the studio</h2>
                <nav aria-labelledby="footer-social" className="footer-social">
                  {profiles.map(({ name, icon, href }) => (
                    <Button
                      asChild
                      key={name}
                      variant="outline"
                      size="icon"
                      className="social-link"
                    >
                      <a
                        href={href}
                        aria-label={'Kreosphere on ' + name}
                        title={name}
                        target="blank"
                      >
                        <img src={icon} alt="" width="23" height="23" />
                      </a>
                    </Button>
                  ))}
                </nav>
              </div>
            </div>
            <div className="footer-base">
              <span>© {new Date().getUTCFullYear()} Kreosphere</span>
              <a href="#top">
                Back to top <ArrowUp aria-hidden="true" size={16} />
              </a>
            </div>
          </footer>
        )}
        <Scripts />
      </body>
    </html>
  )
}
