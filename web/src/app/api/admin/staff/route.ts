import { z } from "zod";
import { api, permit, local, supabase } from "@/server/access";
import { transaction } from "@/server/db";
import { check } from "@/lib/model";
const role = z.enum(["cook", "waiter"]);
export function POST(req: Request) {
  return api(req, async () => {
    await permit([]);
    const body = z
      .union([
        z.object({ id: z.uuid(), active: z.boolean(), role }),
        z.object({
          email: z.email().toLowerCase(),
          role,
          name: z.string().trim().min(1).max(60),
        }),
      ])
      .parse(await req.json());
    await transaction(async (c) => {
      if ("id" in body) {
        const result = await c.query(
          "update cafe.staff set active=$1,role=$2 where id=$3 and role!='owner'",
          [body.active, body.role, body.id],
        );
        check(result.rowCount, "Owner accounts cannot be modified here.", 403);
        await c.query("delete from cafe.sessions where staff=$1", [body.id]);
      } else {
        await c.query(
          "insert into cafe.staff(email,name,role) values($1,$2,$3)",
          [body.email, body.name, body.role],
        );
        if (!local) {
          const { error } = await supabase(true).auth.admin.inviteUserByEmail(
            body.email,
          );
          check(
            !error,
            "Could not send the invitation. Check your Supabase email settings and address.",
            409,
          );
        }
      }
    });
    return { ok: true };
  });
}
