import { permit, api } from "@/server/access";
import { setting, check } from "@/lib/model";
import { z } from "zod";
import { db } from "@/server/db";
export function POST(req: Request) {
  return api(req, async () => {
    await permit([]);
    const input = z
      .union([
        z.object({ ordering: z.boolean() }).strict(),
        setting.omit({ ordering: true }).strict(),
      ])
      .parse(await req.json());
    if ("hours" in input)
      for (const h of [...input.hours, ...Object.values(input.exceptions)])
        check(
          h === "Closed" || h.slice(0, 5) < h.slice(6),
          "Choose a closing time after opening.",
        );
    await db().query(
      "update cafe.settings set data=data||$1::jsonb where id=1",
      [input],
    );
    return { ok: true };
  });
}
