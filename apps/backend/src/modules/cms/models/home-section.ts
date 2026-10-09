import { model } from "@medusajs/framework/utils"

const HomeSection = model.define("home_section", {
  id: model.id().primaryKey(),
  handle: model.text().unique().nullable(),
  type: model.text(), // hero | product_carousel
  title: model.text().nullable(),
  subtitle: model.text().nullable(),
  image_url: model.text().nullable(),
  images: model.json().nullable(), // string[] for hero carousel
  cta_text: model.text().nullable(),
  cta_link: model.text().nullable(),
  configuration: model.json().nullable(), // {source, collection_id, limit}
  is_active: model.boolean().default(true),
  rank: model.number().default(0),
})

export default HomeSection
