import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import type { PublicCaseStudy } from '../../backend/dto/content-responses'

const readCaseStudy = createServerFn({ method: 'GET' })
  .validator((slug: string) => slug)
  .handler(async ({ data }) => {
    const url = new URL(
      '/api/v1/projects/' + encodeURIComponent(data),
      process.env.FASTIFY_ORIGIN || 'http://localhost:5050',
    )
    const response = await fetch(url)
    if (response.status === 404) return null
    if (!response.ok) throw new Error('Case study could not load')
    return (await response.json()) as PublicCaseStudy
  })
export const Route = createFileRoute('/projects/$slug')({
  loader: async ({ params }) => {
    const result = await readCaseStudy({ data: params.slug })
    if (!result) throw notFound()
    return result
  },
  notFoundComponent: () => (
    <main>
      <h1>Case study unavailable</h1>
      <Link to="/">Back to the studio</Link>
    </main>
  ),
  component: CaseStudy,
})
function CaseStudy() {
  const study = Route.useLoaderData()
  return (
    <main className="public-study">
      <Link to="/" hash="work">
        Back to projects
      </Link>
      <h1>{study.title}</h1>
      <p>{study.summary}</p>
      <img src={study.cover.url} alt={study.cover.altText} />
      <h2>Challenge</h2>
      <p>{study.challenge}</p>
      <h2>Solution</h2>
      <p>{study.solution}</p>
      <h2>Outcome</h2>
      <p>{study.outcome}</p>
      {study.screenshots.map((image, i) => (
        <img key={i} loading="lazy" src={image.url} alt={image.altText} />
      ))}
      {study.liveUrl && <a href={study.liveUrl}>Visit live project</a>}
    </main>
  )
}
