# Kreosphere backend system design

## Architecture

TanStack Start serves the public site and staff dashboard from the repository root. A separately deployable Fastify API in `backend/` owns authentication, permissions, inquiries, content publishing, and media access. PostgreSQL stores application records and Better Auth data. Object storage holds project images. An email service delivers inquiry notifications and password reset links. Hosting, storage, and email providers are open implementation choices.

## Staff access

Better Auth handles email and password sign-in, sessions, sign-out, and email-based password resets. Public registration is disabled. Provision one admin for launch. The admin can create an individual editor account when a colleague joins. Both roles use the same dashboard login. Fastify checks the session and required permission on every protected action.

| Capability | Editor | Admin |
| --- | --- | --- |
| Create, edit, and preview project and testimonial drafts | Yes | Yes |
| Upload and preview draft project images | Yes | Yes |
| Publish, unpublish, and reorder public content | No | Yes |
| Read inquiries, change status, and add internal notes | No | Yes |
| Create staff accounts and manage roles | No | Yes |

Password reset requests should give the same public response for any email address. Send an expiring, single-use reset link to the registered staff address.

## Inquiries

The public contact form submits name, company, email, phone, service, budget, timeline, message, and source. The API validates the submission and assigns the initial status of **New**. Opening an inquiry leaves its status unchanged. An admin can move it to **In progress** or **Closed** and reopen it later.

Save the inquiry before sending a short notification to the admin. The email links to the protected dashboard entry and omits the client's message. A delivery failure leaves the submission successful. A proposed implementation is to record a pending notification in the same transaction as the inquiry and retry delivery independently.

The dashboard shows recent inquiries and counts by status across all inquiries. From the detail view, the admin can open their email app to reply and add dated internal notes. Each note references its inquiry and its author's Better Auth user ID.

## Projects and testimonials

Each project has a stable ID and slug. Its card contains a title, cover image, summary, and optional live URL. An optional case study adds the challenge, solution, outcome, and ordered supporting images. When a case study is published, the card links to it and the case study can link to the live project. A card without a case study can link directly to the live URL.

Each testimonial stands alone and contains a quote, attribution, and optional role or company. The admin confirms approval for the wording and attribution before publication.

Each content item has an editable draft and, after publication, a published copy. Editors and admins can preview the draft. The admin can open and publish it directly, with no review queue. Publishing copies the selected draft content and media references to the published version in one transaction. Later edits affect the draft only. Unpublishing removes the item from public queries and preserves its editable content. The admin controls the display order of each collection.

## Project media

Editors and admins upload covers and screenshots through the dashboard, set alt text, and arrange screenshots. Store file identifiers and metadata in PostgreSQL and keep the underlying objects private. Authorize staff previews against a valid session. Public media requests must resolve to an image used by published content before the API serves it or grants temporary read access. Replacing a cover in a draft preserves the live cover until the admin publishes.

## API boundaries

- Public routes accept inquiries and serve published project cards, case studies, testimonials, and their images.
- Better Auth routes handle staff sign-in, session access, sign-out, and password resets.
- Staff content routes handle drafts, previews, and uploads. Admin-only actions handle publication, public ordering, inquiry management, and staff accounts.
- Public visitors receive the same published content while editors work. Public inquiry submission never grants access to inquiry records.

## PostgreSQL schema

Better Auth owns the `user`, `session`, `account`, and `verification` tables. Generate their migrations from the installed Better Auth configuration, including the admin plugin and the `admin` and `editor` roles. Application author references use the same type as `user.id`. [Better Auth database schema](https://better-auth.com/docs/concepts/database)

The following is the proposed application schema. Each standalone table has a UUID primary key named `id`, except where a different key is specified. Times use `timestamptz`. Fields marked with `?` are nullable. A field ending in `_id` references the corresponding primary key.

| Table | Columns and constraints |
| --- | --- |
| `inquiries` | `name, email, phone, service, message` text required. `company?, budget?, timeline?, source?` text. `status` enum defaults to `new` and accepts `new, in_progress, closed`. `created_at, updated_at`. |
| `inquiry_notes` | `inquiry_id`, `author_id` references staff user, nonempty `body` text, `created_at`. |
| `inquiry_notifications` | `inquiry_id` unique, `recipient` text, `attempts` integer default 0, `next_attempt_at`, `sent_at?`. Insert alongside the inquiry and index pending rows by next attempt time. |
| `media_assets` | Unique `object_key` text, `mime_type` text, positive `size_bytes` bigint, `uploaded_by` references staff user, `created_at`. Each replacement upload gets a new key. |
| `projects` | Unique stable `slug` text, `display_order?` integer, `created_at`. |
| `project_versions` | Primary key `(project_id, stage)`. `stage` enum is `draft` or `published`. `revision` integer, `title, summary` text, `live_url?, challenge?, solution?, outcome?` text, `updated_by` references staff user, `updated_at`. |
| `project_images` | Primary key `(project_id, stage, position)`. Composite foreign key `(project_id, stage)` references the owning version with cascading delete. `media_asset_id`, `alt_text` text. Position 0 is the cover. Positive positions order the case study screenshots. |
| `testimonials` | `display_order?` integer, `created_at`. |
| `testimonial_versions` | Primary key `(testimonial_id, stage)`, using the same stage enum. `revision` integer, `quote, attribution` text, `client_role?, company?` text, `updated_by` references staff user, `updated_at`. |

Create the item and its draft together. A published row exists only while the item is public. A draft save increments its revision, including changes to image references. Publish locks the item, verifies the revision the admin previewed, validates required content, and copies that draft and its images to the published stage atomically. A project needs a title, summary, and cover to go live. A case study additionally needs all three narrative fields. A testimonial needs a quote and attribution. First publication appends the item to its collection. Republish preserves its position. Unpublish removes the published version and clears the position in the same transaction. Enforce unique non-null display positions within each collection.

Index inquiries by `(created_at, id)` for recent-first pagination and notes by `(inquiry_id, created_at)`. Index `project_images` by `(media_asset_id, stage)` for public image access checks.

## HTTP routes

Application routes below use the prefix `/api/v1`. Better Auth uses its own `/api/auth` prefix. Staff means a signed-in editor or admin. Require a valid session for every staff or admin route. Return `401` for a missing or expired session and `403` when the user's role lacks permission.

### Public site

| Method | Path | Contract |
| --- | --- | --- |
| POST | `/inquiries` | Accept contact form fields. Return `201` after the inquiry and notification are committed. |
| GET | `/projects` | Published cards in display order, including slug, cover, optional live URL, and whether a case study exists. |
| GET | `/projects/:slug` | Published case study and ordered images. Return `404` for an unknown slug, unpublished project, or card-only project. |
| GET | `/testimonials` | Published testimonials in display order. |
| GET | `/media/:id` | Serve an image referenced by a published version. Return `404` otherwise. |

### Staff content and publishing

In this table, `{collection}` expands to the two literal paths `projects` and `testimonials`. Draft reads supply the dashboard preview. Write requests use the item ID, which stays stable across revisions.

| Method | Path | Access | Contract |
| --- | --- | --- | --- |
| GET | `/staff/{collection}` | Staff | List items with draft and publication state. |
| POST | `/staff/{collection}` | Staff | Create an item with its first draft. Return `201` and the item ID. |
| GET | `/staff/{collection}/:id/draft` | Staff | Return editable content and revision. Project drafts include ordered image references. |
| PUT | `/staff/{collection}/:id/draft` | Staff | Save full draft content with its expected revision. Return the new revision. |
| POST | `/staff/{collection}/:id/publish` | Admin | Publish the specified draft revision. Return `409` on a stale revision, as for draft saves. |
| DELETE | `/staff/{collection}/:id/publication` | Admin | Unpublish while retaining the draft. Return `204`. |
| PUT | `/staff/{collection}/order` | Admin | Accept the complete ordered list of published IDs. Check membership and duplicates and apply the order atomically. |
| POST | `/staff/media` | Staff | Accept a multipart image upload. Return `201` with an asset ID after private storage succeeds. |
| GET | `/staff/media/:id` | Staff | Preview an uploaded asset, including draft-only images. |

### Inquiry management

All routes in this group require the admin role.

| Method | Path | Contract |
| --- | --- | --- |
| GET | `/admin/inquiries` | Recent-first page with optional status filter and cursor. |
| GET | `/admin/inquiries/counts` | Counts for all three statuses across the full collection. |
| GET | `/admin/inquiries/:id` | Contact details, message, current status, and dated notes with authors. |
| PATCH | `/admin/inquiries/:id` | Accept a status change, including reopening a closed inquiry. |
| POST | `/admin/inquiries/:id/notes` | Append a note using the signed-in admin as author. Return `201`. |

The reply button opens an email draft on the admin's device and requires no API route.

### Authentication and account management

Mount Better Auth in Fastify at `/api/auth/*`. The paths below are relative to that mount. Use the library's session cookie and reset flow. Disable public sign-up and limit account administration to the admin role. [Fastify integration](https://better-auth.com/docs/integrations/fastify) · [Email and password](https://better-auth.com/docs/authentication/email-password) · [Admin plugin](https://better-auth.com/docs/plugins/admin)

| Method | Path | Caller and purpose |
| --- | --- | --- |
| POST | `/sign-in/email` | Staff login with email and password. |
| GET | `/get-session` | Dashboard checks the current session and role. |
| POST | `/sign-out` | Signed-in staff ends the session. |
| POST | `/request-password-reset` | Start email reset and return a generic acknowledgement. |
| POST | `/reset-password` | Submit the reset token and new password. |
| GET | `/admin/list-users` | Admin lists staff accounts. |
| POST | `/admin/create-user` | Admin provisions an individual staff account. |
| POST | `/admin/set-role` | Admin assigns an allowed staff role. |
