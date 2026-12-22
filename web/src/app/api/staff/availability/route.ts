import { api, permit } from "@/server/access";
import { db } from "@/server/db";
import { z } from "zod";
import { check } from "@/lib/model";
export function POST(req: Request) {
  return api(req, async () => {
    await permit(["cook"]);
    const { sold, id, revision } = z
      .object({ id: z.uuid(), revision: z.int(), sold: z.boolean() })
      .parse(await req.json());
    const result = await db().query(
      "update cafe.items set details=jsonb_set(details,'{sold}',to_jsonb($1::boolean)),revision=revision+1 where id=$2 and revision=$3 and details->>'state'='published'",
      [sold, id, revision],
    );
    check(result.rowCount, "Item changed. Refresh and retry.", 409);
    return { ok: true };
  });
}
