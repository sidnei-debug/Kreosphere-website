# Fastify backend implementation checklist

Use the [system design](system-design.md) for the schema, permissions, and publishing rules. The contracts below are proposed v1 wire formats. Check off a route when its handler, validation, and contract tests pass.

## Routes still to mount

All paths in this checklist start with `/api/v1`. Staff includes editors and admins. The request and response tables below give the full payloads. Check off these entries when Fastify registers them. The later checkboxes track contract verification separately.

### 1. Finish testimonial management

- [x] **Admin** · `DELETE /staff/testimonials/:id/publication` removes the public testimonial and keeps its editable draft. Return 204.
- [x] **Admin** · `PUT /staff/testimonials/order` accepts every published testimonial ID in the desired order and applies the change atomically. Return 204.

### 2. Mount media routes for project images

- [x] **Staff** · `POST /staff/media` accepts one multipart image, validates it, and returns its ID, MIME type, and byte size with 201.
- [x] **Staff** · `GET /staff/media/:id` streams an image for dashboard preview with private, no-store caching.
- [x] **Public** · `GET /media/:id` streams an image referenced by published content. Return 404 for missing or draft-only assets.

### 3. Mount project draft and publishing routes

- [x] **Staff** · `POST /staff/projects` creates a project with its stable slug and first draft. Return the ID and revision with 201.
- [x] **Staff** · `GET /staff/projects` lists one draft summary per project, including unpublished projects.
- [x] **Staff** · `GET /staff/projects/:id/draft` opens the latest editable revision with its slug and full draft.
- [x] **Staff** · `PUT /staff/projects/:id/draft` replaces the draft at the expected revision. Return the new revision or 409 on conflict.
- [x] **Admin** · `POST /staff/projects/:id/publish` publishes the previewed revision. Return the published revision, 409 for a stale preview, or 422 for incomplete content.
- [x] **Admin** · `DELETE /staff/projects/:id/publication` removes the live project while retaining its draft. Return 204.
- [x] **Admin** · `PUT /staff/projects/order` sets the display order of all published projects in one transaction. Return 204.

### 4. Mount public portfolio routes

- [x] **Public** · `GET /projects` returns published project cards in display order, including whether each has a case study.
- [x] **Public** · `GET /projects/:slug` returns the published case study and ordered screenshots. Return 404 when no published case study exists for the slug.

### Already mounted

Fastify registers public inquiry submission, all five admin inquiry routes, public testimonial list + staff testimonial CRUD/publish/unpublish/order (including `DELETE /staff/testimonials/:id/publication`, `PUT /staff/testimonials/order`), project routes under `/api/v1` (public + staff/admin draft/publish/unpublish/order + media), and Better Auth under `/api/auth/*`. Route registration is recorded here independently of the acceptance checks below.

## Implementation order

- [x] Configure Fastify, PostgreSQL migrations, Better Auth, and the first admin account. Disable public sign-up and enforce admin/editor permissions in the API.
- [x] Implement inquiry submission and the notification worker. Commit the inquiry and its pending notification together. Verify an email outage leaves the submission successful.
- [x] Implement the admin inquiry list, counts, details, status changes, and notes.
- [x] Connect private image storage. Validate the file type, size, and contents at upload. Stream private objects through the appropriate media route.
- [x] Implement editable drafts, publication snapshots, ordering, and public reads. Verify draft changes cannot alter the published snapshot.
- [x] Define Fastify request and response schemas for each application route (see `backend/routes/*` and `backend/routes/content-schemas.ts`). Contract coverage lives in `backend/tests/content.contract.test.ts` (run with `TEST_DATABASE_URL`).

## Contract conventions

Application paths use `/api/v1`. Bodies and responses are JSON unless specified. A dash means no body. All GET inputs are path or query parameters. Application IDs are UUID strings, timestamps are ISO 8601 strings, and auth user IDs are opaque strings. A staff session means either role. Admin operations require the admin role.

Application errors return `{error:{code:string,message:string,fields?:Record<string,string>}}`. Use 400 for malformed requests, 401 for a missing or expired session on a protected route, 403 for insufficient permissions, 404 for a missing resource, 409 for conflicting state, and 422 for a structurally valid draft that fails publication checks. A 204 response has an empty body. Better Auth owns its native response and error formats.

## Shared application payloads

The types describe JSON fields. A question mark means the caller may omit the field. Nullable fields in a full draft save must be sent as null to clear them.

```ts
type Status = 'new' | 'in_progress' | 'closed'
type InquiryInput = {
  name: string; email: string; phone: string; service: string; message: string
  company?: string; budget?: string; timeline?: string; source?: string
}
type InquirySummary = {
  id: string; name: string; company: string | null; email: string
  service: string; status: Status; createdAt: string
}
type Note = { id: string; body: string; author: { id: string; name: string }; createdAt: string }
type InquiryDetail = InquirySummary & {
  phone: string; message: string; budget: string | null; timeline: string | null
  source: string | null; updatedAt: string; notes: Note[]
}
type ImageRef = { assetId: string; altText: string }
type PublicImage = { url: string; altText: string }
type ProjectDraft = {
  title: string; summary: string; liveUrl: string | null; cover: ImageRef | null
  caseStudy: {
    challenge: string; solution: string; outcome: string; screenshots: ImageRef[]
  } | null
}
type TestimonialDraft = {
  quote: string; attribution: string; clientRole: string | null; company: string | null
}
type ProjectCard = {
  id: string; slug: string; title: string; summary: string; liveUrl: string | null
  cover: PublicImage; hasCaseStudy: boolean
}
type PublicCaseStudy = ProjectCard & {
  challenge: string; solution: string; outcome: string; screenshots: PublicImage[]
}
type DraftSummary = {
  id: string; label: string; draftRevision: number; publishedRevision: number | null
  displayOrder: number | null; updatedAt: string
}
```

## Public routes

| Done | Method and path | Request | Success |
| --- | --- | --- | --- |
| [x] | POST /inquiries | InquiryInput. Require nonblank required fields and valid email. Accept the contact form's option values. The server assigns status. | 201 `{"received":true}` after commit. |
| [x] | GET /projects | — | 200 `{items: ProjectCard[]}` in display order. |
| [x] | GET /projects/:slug | Published project slug. | 200 PublicCaseStudy. Return 404 for a card without a published case study. |
| [x] | GET /testimonials | — | 200 `{items: (TestimonialDraft & {id:string})[]}` in display order. |
| [x] | GET /media/:id | Asset ID. | 200 image bytes with the stored image MIME type. Return 404 unless referenced by a published version. |

## Staff content routes

Expand `{collection}` to both `projects` and `testimonials`. In the table, D means ProjectDraft or TestimonialDraft according to the collection. A partial draft may contain empty text. A published project requires a title, summary, and cover, plus all three narrative fields if it has a case study. A published testimonial requires quote and attribution. Preserve screenshot order from the request array.

| Done | Access | Method and path | Request | Success |
| --- | --- | --- | --- | --- |
| [x] | Staff | GET /staff/{collection} | — | 200 `{items: DraftSummary[]}`. Label is project title or testimonial attribution. |
| [x] | Staff | POST /staff/{collection} | Projects accept `{slug:string,draft:ProjectDraft}`. Testimonials accept `{draft:TestimonialDraft}`. | 201 `{id:string,revision:1}`. Duplicate slug returns 409. |
| [x] | Staff | GET /staff/{collection}/:id/draft | Item ID. | 200 `{id:string,revision:number,draft:D}`. Projects also return the stable slug. |
| [x] | Staff | PUT /staff/{collection}/:id/draft | `{expectedRevision:number,draft:D}`. Replace the full draft, including image references. | 200 `{id:string,revision:number}` with incremented revision. Stale revision returns 409. |
| [x] | Admin | POST /staff/{collection}/:id/publish | `{expectedRevision:number}` from the preview. | 200 `{id:string,publishedRevision:number}`. Return 409 if edited since preview and 422 for incomplete content. |
| [x] | Admin | DELETE /staff/{collection}/:id/publication | Item ID, no body. | 204. Keep the draft. |
| [x] | Admin | PUT /staff/{collection}/order | `{ids:string[]}` containing every published ID once in desired order. | 204 after atomic reorder. Return 400 for duplicates, 409 if membership differs from the current collection. |
| [x] | Staff | POST /staff/media | multipart/form-data with one binary field named `file`. | 201 `{id:string,mimeType:string,sizeBytes:number}`. Return 413 for oversize files and 415 for unsupported formats. |
| [x] | Staff | GET /staff/media/:id | Asset ID. | 200 image bytes with the stored image MIME type and private, no-store caching. |

## Admin inquiry routes

| Done | Method and path | Request | Success |
| --- | --- | --- | --- |
| [x] | GET /admin/inquiries | Optional query `status`, opaque `cursor`, and integer `limit` (default 25, range 1–100). | 200 `{items:InquirySummary[],nextCursor:string or null}`. Sort by creation time then ID, descending. |
| [x] | GET /admin/inquiries/counts | — | 200 `{new:number,in_progress:number,closed:number}` including zeroes, independently of filters or pagination. |
| [x] | GET /admin/inquiries/:id | Inquiry ID. | 200 InquiryDetail with oldest notes first. Reading preserves status. |
| [x] | PATCH /admin/inquiries/:id | `{status:Status}`. | 200 `{id:string,status:Status,updatedAt:string}`. |
| [x] | POST /admin/inquiries/:id/notes | `{body:string}` with nonblank text. Derive the author from the session. | 201 Note. |

## Better Auth routes

Paths below use `/api/auth`. Use Better Auth's client and session cookie. The table lists the fields the dashboard consumes from native success payloads. Verify the installed version's generated types and plugin role fields before wiring the UI. [Email and password](https://better-auth.com/docs/authentication/email-password) · [Sessions](https://better-auth.com/docs/concepts/session-management) · [Admin plugin](https://better-auth.com/docs/plugins/admin)

| Done | Method and path | Request | Success |
| --- | --- | --- | --- |
| [x] | POST /sign-in/email | `{email:string,password:string,rememberMe?:boolean}`. | 200 signed-in user and session cookie. Dashboard reads user ID, name, email, and role. |
| [x] | GET /get-session | No body. Browser supplies session cookie. | 200 `{user,session}` or null when signed out. Read the user's role and session expiry. |
| [x] | POST /sign-out | Session cookie, no body. | 200 `{success:true}` and cleared session cookie. |
| [x] | POST /request-password-reset | `{email:string,redirectTo:string}` with the dashboard reset page as the trusted redirect. | 200 generic acknowledgement with status and message for both known and unknown accounts. |
| [x] | POST /reset-password | `{token:string,newPassword:string}` using the token from the reset flow. | 200 `{status:true}`. Expired or reused tokens fail. |
| [x] | GET /admin/list-users | Admin cookie. Optional query `limit` and `offset`. | 200 `{users,total,...}`. Dashboard reads each user's ID, email, name, and role. |
| [x] | POST /admin/create-user | Admin cookie and `{email:string,name:string,password:string,role:"editor" or "admin"}`. | 200 `{user}` for the created staff member. |
| [x] | POST /admin/set-role | Admin cookie and `{userId:string,role:"editor" or "admin"}`. | 200 `{user}` with the assigned role. |

## Acceptance checks

- [x] Check success bodies, validation errors, missing records, and permission failures against each route schema. Confirm public sign-up is disabled and an editor cannot read inquiries or publish. (covered by `backend/tests/content.contract.test.ts`)
- [x] Confirm reset links expire and work once. Verify anonymous and expired sessions cannot load dashboard records. (covered by `backend/tests/content.contract.test.ts`)
- [x] Submit the existing contact form and verify one inquiry, one pending notification, accurate counts, and an admin-only note with the correct author. (covered by `backend/tests/content.contract.test.ts`)
- [x] Save an editor revision while an admin has an older preview open. Publishing the older revision must return 409 and preserve the live version. (covered by `backend/tests/content.contract.test.ts`)
- [x] Confirm draft-only image URLs are private, public reads follow display order, and unpublishing removes public access to images with no other published references. (covered by `backend/tests/content.contract.test.ts`)
