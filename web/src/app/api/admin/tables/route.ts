import { z } from "zod";
import { permit, api } from "@/server/access";
import { transaction } from "@/server/db";
import { check } from "@/lib/model";
export function POST(req: Request) {
  return api(req, async () => {
    await permit([]);
    const label = z.string().trim().min(1).max(40);
    const body = z
      .discriminatedUnion("action", [
        z.object({ action: z.literal("new"), label }),
        z.object({ action: z.literal("rename"), label, id: z.uuid() }),
        z.object({
          action: z.literal("enable"),
          enabled: z.boolean(),
          id: z.uuid(),
        }),
        z.object({ action: z.literal("rotate"), id: z.uuid() }),
      ])
      .parse(await req.json());
    await transaction(async (c) => {
      if (body.action === "new") {
        await c.query("insert into cafe.tables(label) values ($1)", [
          body.label,
        ]);
        return;
      }
      await c.query("select 1 from cafe.tables where id=$1 for update", [
        body.id,
      ]);
      check(
        !(
          await c.query(
            "select 1 from cafe.orders where table_id=$1 and status in ('PENDING','QUEUED','PREPARING','READY')",
            [body.id],
          )
        ).rowCount,
        "Finish the open orders for this table first.",
        409,
      );
      if (body.action === "enable")
        await c.query(
          "update cafe.tables set enabled=$2,seating=seating+1 where id=$1",
          [body.id, body.enabled],
        );
      if (body.action === "rename")
        await c.query(
          "update cafe.tables set label=$2,seating=seating+1 where id=$1",
          [body.id, body.label],
        );
      if (body.action === "rotate")
        await c.query(
          "update cafe.tables set code=gen_random_uuid()::text,seating=seating+1 where id=$1",
          [body.id],
        );
    });
    return { ok: true };
  });
}
