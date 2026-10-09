import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260928025823 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "bank_account" ("id" text not null, "alias" text not null, "cbu" text not null, "titular" text not null, "banco" text null, "cuit" text null, "whatsapp" text null, "is_active" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "bank_account_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_bank_account_deleted_at" ON "bank_account" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "bank_account" cascade;`);
  }

}
