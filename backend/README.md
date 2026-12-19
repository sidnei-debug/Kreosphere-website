# backend

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

To type check:

```bash
bun run typecheck
```

Run `bun fmt` to format the code.

This project was created using `bun init` in bun v1.4.5. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

## API documentation

Start the backend with `bun run index.ts` and open [Swagger UI](http://localhost:5050/docs/) to explore the health and inquiry endpoints. The [OpenAPI JSON](http://localhost:5050/docs/json) is generated from their Fastify schemas. Sign in with an admin account on the same origin before trying protected operations. Submitting a request from Swagger UI calls the running API and can change its data.

## Run the site and worker

Run the API and `bun run worker:inquiries` as separate processes from the backend directory. Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (the browser-facing origin for auth), `DASHBOARD_URL`, `INQUIRY_NOTIFICATION_EMAIL`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL`. Apply the checked-in migrations with `bunx drizzle-kit migrate`. On a new deployment, set ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME and run `bun run admin.ts` once to provision the launch account.

The API defaults to 127.0.0.1:5050. Configure HOST and PORT for the deployment. Route the site's /api/* traffic to Fastify on the same public origin, including cookies and all Set-Cookie headers. Set FASTIFY_ORIGIN in the TanStack server environment for case-study rendering and in Vite for local development.

Set S3_BUCKET and the Bun S3 environment settings for a private bucket (S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_REGION and optionally S3_ENDPOINT). Without a bucket, uploads use MEDIA_DIR or a private .private-media directory relative to the API process. Use shared persistent storage when running multiple instances. Uploads support single JPEG, PNG and WebP images up to 8 MiB and 24 megapixels.

## Contract tests

Set TEST_DATABASE_URL to a disposable PostgreSQL database whose user can create schemas, then run `bun run test:contracts`. The suite migrates an isolated schema and exercises Fastify with real sessions, temporary image files, and in-process email capture.
