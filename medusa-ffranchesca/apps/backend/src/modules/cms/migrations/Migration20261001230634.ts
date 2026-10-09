import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261001230634 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "site_message" ("id" text not null, "slot" text not null, "title" text not null, "body" text null, "icon" text not null default 'check', "link" text null, "is_active" boolean not null default true, "rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "site_message_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_site_message_deleted_at" ON "site_message" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "site_message" cascade;`);
  }

}
