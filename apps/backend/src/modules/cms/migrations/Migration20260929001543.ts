import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260929001543 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "email_setting" ("id" text not null, "from_name" text not null default 'Ffranchesca', "from_email" text not null default 'ventas@ffranchesca.com', "reply_to" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "email_setting_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_email_setting_deleted_at" ON "email_setting" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "email_setting" cascade;`);
  }

}
