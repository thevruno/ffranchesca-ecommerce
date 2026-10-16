import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261015134956 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "brand_setting" ("id" text not null, "store_name" text not null default 'FFRANCHESCA', "logo_url" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "brand_setting_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_brand_setting_deleted_at" ON "brand_setting" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "brand_setting" cascade;`);
  }

}
