import { db, type Client } from "./db";
import type { Item, Site } from "../lib/model";
export async function settings(
  c: Client | ReturnType<typeof db> = db(),
): Promise<Site> {
  return (await c.query("select data from cafe.settings where id=1")).rows[0]
    .data;
}
export async function catalogue(all = false) {
  const categories = (
    await db().query("select name from cafe.categories order by position,name")
  ).rows.map((r) => String(r.name));
  const items: Item[] = (
    await db().query(
      "select * from cafe.items where ($1 or details->>'state'='published') order by created,id",
      [all],
    )
  ).rows.map(({ id, category, details, revision }) => ({
    ...details,
    id,
    category,
    revision,
  }));
  return { items, categories };
}
