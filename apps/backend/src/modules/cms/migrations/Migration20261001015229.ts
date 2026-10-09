import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261001015229 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "theme_setting" ("id" text not null, "palette" text not null default 'actual', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "theme_setting_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_theme_setting_deleted_at" ON "theme_setting" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "theme_setting" cascade;`);
  }

}
