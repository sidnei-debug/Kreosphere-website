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
bun check
```

Run `bun fmt` to format the code.

This project was created using `bun init` in bun v1.4.5. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

## API documentation

Start the backend with `bun run index.ts` and open [Swagger UI](http://localhost:8000/docs/) to explore the health and inquiry endpoints. The [OpenAPI JSON](http://localhost:8000/docs/json) is generated from their Fastify schemas. Sign in with an admin account on the same origin before trying protected operations. Submitting a request from Swagger UI calls the running API and can change its data.
