import { z } from "zod";
import { api, permit } from "@/server/access";
import { db, transaction } from "@/server/db";
import { product, check } from "@/lib/model";
const category = z.string().trim().min(1).max(40);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("category"), name: category }),
  z.object({ action: z.literal("sort"), names: z.array(category).min(1) }),
  z.object({
    action: z.literal("save"),
    details: product,
    category,
    id: z.uuid().optional(),
    revision: z.int(),
  }),
]);
export function POST(req: Request) {
  return api(req, async () => {
    await permit([]);
    const body = schema.parse(await req.json());
    if (body.action === "category")
      await db().query(
        "insert into cafe.categories values($1,(select count(*) from cafe.categories))",
        [body.name],
      );
    if (body.action === "sort")
      await transaction(async (c) => {
        const names = (
          await c.query(
            "select name from cafe.categories order by name for update",
          )
        ).rows.map((r) => r.name);
        check(
          JSON.stringify(names.sort()) ===
            JSON.stringify([...body.names].sort()),
          "Please refresh categories.",
          409,
        );
        for (const [i, name] of body.names.entries())
          await c.query(
            "update cafe.categories set position=$1 where name=$2",
            [i, name],
          );
      });
    if (body.action === "save") {
      const args = [body.category, body.details];
      if (body.id) {
        const updated = await db().query(
          "update cafe.items set category=$1,details=$2,revision=revision+1 where id=$3 and revision=$4",
          [...args, body.id, body.revision],
        );
        check(
          updated.rowCount,
          "Another person edited this dish. Refresh before saving.",
          409,
        );
      } else
        await db().query(
          "insert into cafe.items(category,details) values($1,$2)",
          args,
        );
    }
    return { ok: true };
  });
}
