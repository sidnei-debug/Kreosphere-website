import { Link } from '@tanstack/react-router'
import type { ProjectListResponse } from '../../backend/dto/content-responses'
import { useApi } from '../lib/api'
import { Button } from './ui/button'

export function PublicProjects() {
  const { data, error, reload } = useApi<ProjectListResponse>('v1/projects')
  return (
    <section id="work">
      <h2>Selected projects</h2>
      {error ? (
        <p role="alert">
          {error} <Button onClick={reload}>Retry</Button>
        </p>
      ) : !data ? (
        <p>Loading projects…</p>
      ) : !data.items.length ? (
        <p>No projects published yet.</p>
      ) : (
        <div className="portfolio-grid">
          {data.items.map((project) => (
            <article key={project.id}>
              <img
                loading="lazy"
                src={project.cover.url}
                alt={project.cover.altText}
              />
              <h3>{project.title}</h3>
              <p>{project.summary}</p>
              {project.hasCaseStudy ? (
                <Link to="/projects/$slug" params={{ slug: project.slug }}>
                  Read case study
                </Link>
              ) : (
                project.liveUrl && <a href={project.liveUrl}>Visit project</a>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
