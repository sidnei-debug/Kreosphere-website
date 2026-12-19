CREATE TYPE "status" AS ENUM('new', 'in_progress', 'closed');--> statement-breakpoint
CREATE TYPE "project_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL UNIQUE,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"service" text NOT NULL,
	"message" text NOT NULL,
	"company" text,
	"budget" text,
	"timeline" text,
	"source" text,
	"status" "status" DEFAULT 'new'::"status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inquiry_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"inquiry_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inquiry_note_nonblank" CHECK ("body" ~ '[^[:space:]]')
);
--> statement-breakpoint
CREATE TABLE "inquiry_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"inquiry_id" uuid NOT NULL UNIQUE,
	"recipient" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"object_key" text NOT NULL UNIQUE,
	"mime_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"uploaded_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "size_bytes_positive" CHECK ("size_bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "project_images" (
	"project_id" uuid,
	"stage" "project_status",
	"position" integer,
	"media_asset_id" uuid NOT NULL,
	"alt_text" text NOT NULL,
	CONSTRAINT "project_images_pkey" PRIMARY KEY("project_id","stage","position"),
	CONSTRAINT "project_images_position_check" CHECK ("position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "project_versions" (
	"project_id" uuid,
	"stage" "project_status" DEFAULT 'draft'::"project_status",
	"revision" integer NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"live_url" text,
	"challenge" text,
	"solution" text,
	"outcome" text,
	"updated_by" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_versions_pkey" PRIMARY KEY("project_id","stage")
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"slug" text NOT NULL UNIQUE,
	"display_order" integer UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "display_order_positive" CHECK ("display_order" > 0)
);
--> statement-breakpoint
CREATE TABLE "testimonials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"display_order" integer UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "testimonial_display_order_positive" CHECK ("display_order" > 0)
);
--> statement-breakpoint
CREATE TABLE "testimonial_versions" (
	"testimonial_id" uuid,
	"stage" "project_status" DEFAULT 'draft'::"project_status",
	"revision" integer NOT NULL,
	"quote" text NOT NULL,
	"attribution" text NOT NULL,
	"client_role" text,
	"company" text,
	"updated_by" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "testimonial_versions_pkey" PRIMARY KEY("testimonial_id","stage")
);
--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" ("identifier");--> statement-breakpoint
CREATE INDEX "inquiries_recent_idx" ON "inquiries" ("created_at","id");--> statement-breakpoint
CREATE INDEX "inquiry_notes_timeline_idx" ON "inquiry_notes" ("inquiry_id","created_at");--> statement-breakpoint
CREATE INDEX "inquiry_notifications_pending_idx" ON "inquiry_notifications" ("next_attempt_at") WHERE "sent_at" is null;--> statement-breakpoint
CREATE INDEX "project_images_asset_stage_idx" ON "project_images" ("media_asset_id","stage");--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "inquiry_notes" ADD CONSTRAINT "inquiry_notes_inquiry_id_inquiries_id_fkey" FOREIGN KEY ("inquiry_id") REFERENCES "inquiries"("id");--> statement-breakpoint
ALTER TABLE "inquiry_notes" ADD CONSTRAINT "inquiry_notes_author_id_user_id_fkey" FOREIGN KEY ("author_id") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "inquiry_notifications" ADD CONSTRAINT "inquiry_notifications_inquiry_id_inquiries_id_fkey" FOREIGN KEY ("inquiry_id") REFERENCES "inquiries"("id");--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "project_images" ADD CONSTRAINT "project_images_media_asset_id_media_assets_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "project_images" ADD CONSTRAINT "project_images_version_fk" FOREIGN KEY ("project_id","stage") REFERENCES "project_versions"("project_id","stage") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "project_versions" ADD CONSTRAINT "project_versions_project_id_projects_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "project_versions" ADD CONSTRAINT "project_versions_updated_by_user_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "testimonial_versions" ADD CONSTRAINT "testimonial_versions_testimonial_id_testimonials_id_fkey" FOREIGN KEY ("testimonial_id") REFERENCES "testimonials"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "testimonial_versions" ADD CONSTRAINT "testimonial_versions_updated_by_user_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "user"("id");