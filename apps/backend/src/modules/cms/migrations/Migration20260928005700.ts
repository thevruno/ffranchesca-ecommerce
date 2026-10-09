import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260928005700 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "home_section" drop constraint if exists "home_section_handle_unique";`);
    this.addSql(`create table if not exists "home_section" ("id" text not null, "handle" text null, "type" text not null, "title" text null, "subtitle" text null, "image_url" text null, "images" jsonb null, "cta_text" text null, "cta_link" text null, "configuration" jsonb null, "is_active" boolean not null default true, "rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "home_section_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_home_section_handle_unique" ON "home_section" ("handle") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_home_section_deleted_at" ON "home_section" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "home_section" cascade;`);
  }

}
