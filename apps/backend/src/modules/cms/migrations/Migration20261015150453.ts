import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261015150453 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "brand_setting" add column if not exists "logo_size" text not null default 'medium';`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "brand_setting" drop column if exists "logo_size";`);
  }

}
