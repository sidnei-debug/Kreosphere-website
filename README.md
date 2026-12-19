# Kreosphere

Kreosphere is a creative agency working across branding and design, photography and video, marketing and social media, and web technology. Its public website introduces the studio, showcases concept work, and lets prospective clients send a project brief.

## Run locally

Use Node.js 22.12 or newer and Bun. From the repository root, install the locked dependencies and start the TanStack Start development server.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost:3000](http://localhost:3000). To test the production build locally, run the following commands and open the preview URL printed by Vite.

```sh
bun run build
bun run preview
```

## Public routes

| Route      | Purpose                                                          | Legacy URL      |
| ---------- | ---------------------------------------------------------------- | --------------- |
| `/`        | Studio homepage, service tabs, portfolio, team, and testimonials | `/index.html`   |
| `/contact` | Consultation and project enquiry form                            | `/contact.html` |
| `/success` | Confirmation after a successful enquiry                          | `/success.html` |

The legacy public URLs redirect to their corresponding routes. Make public-site changes in `src/`. The original HTML files remain at the repository root, and the admin dashboard and login are still part of the vanilla implementation.

## Project enquiries

The contact form posts to Fastify at `/api/v1/inquiries`. PostgreSQL stores the submission and its pending email notification together. Run the inquiry worker to deliver the notification. Use a test database for local submission checks.

Each submission records the selected service and contact details with status `New`. The project name and brief share the `message` field. Budget ranges are in Nigerian naira. A successful insert opens the confirmation page. If the request fails, the form keeps the visitor's answers for a retry.

## Where to make changes

| Area                                                           | Source                                                                                                                                               |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Homepage copy, services, portfolio concepts and team profiles  | [Homepage route](src/routes/index.tsx)                                                                                                               |
| Service tabs and placeholder photography                       | [Service tabs](src/components/service-tabs.tsx) and [service images](src/assets/services/)                                                           |
| Shared navigation, footer, social destinations and fonts       | [Root layout](src/routes/__root.tsx)                                                                                                                 |
| Brand palette, typography and responsive layouts               | [Site stylesheet](src/styles.css)                                                                                                                    |
| Form choices for service, budget, timeline and referral source | [Enquiry options](src/components/enquiry-options.ts)                                                                                                 |
| Shared shadcn/ui controls                                      | [UI components](src/components/ui/)                                                                                                                  |
| First-visit intro, GSAP sculpture and viewport-aware playback  | [Intro](src/components/studio-intro.tsx), [sculpture](src/components/kinetic-sculpture.tsx) and [motion observer](src/components/viewport-motion.ts) |

The site uses Bricolage Grotesque for headlines and DM Sans for body text. The first-visit intro plays once per browser tab, and motion respects the visitor's reduced-motion preference. Portfolio concepts, sample profiles, the sample testimonial, and service photos are placeholders pending approved studio material.

## Development checks

| Command             | Purpose                                                         |
| ------------------- | --------------------------------------------------------------- |
| `bunx tsc --noEmit` | Check TypeScript types                                          |
| `bun run lint`      | Run ESLint                                                      |
| `bun run check`     | Check formatting with Prettier                                  |
| `bun run format`    | Write formatting changes and apply ESLint fixes                 |
| `bun run build`     | Generate the route tree and build the client and server bundles |

### Staff workspace

Run Fastify in `backend/` with `bun run dev`, then start the frontend from the repository root with `npm run dev`. Open `/admin/login` on the frontend and sign in with a provisioned account. Vite forwards `/api` to Fastify on port 5050. Set `FASTIFY_ORIGIN` to override that development target. In production, route `/api/*` on the frontend origin to Fastify and configure `DASHBOARD_URL` and `BETTER_AUTH_URL` for the public origin. Password recovery uses the backend's Resend sender.
