import { cookies } from "next/headers";
import { z } from "zod";
import {
  api,
  session,
  local,
  supabase,
  throttle,
  cookieKey,
} from "@/server/access";
import { db, digest } from "@/server/db";
import { check } from "@/lib/model";
export async function POST(req: Request) {
  return api(req, async () => {
    const { email, password } = z
      .object({ email: z.email().max(180), password: z.string().max(256) })
      .parse(await req.json());
    const user = email.toLowerCase();
    await throttle("login" + digest(user), 12);
    if (!local) {
      const { data, error } = await supabase().auth.signInWithPassword({
        email: user,
        password,
      });
      check(
        !error && data.user?.email_confirmed_at,
        "Check your email and password.",
        401,
      );
    }
    const staff = (
      await db().query(
        "select id,role from cafe.staff where email=$1 and active",
        [user],
      )
    ).rows[0];
    check(staff, "No active staff account.", 403);
    await session(staff.id);
    return {
      path:
        staff.role === "owner"
          ? "/admin"
          : staff.role === "cook"
            ? "/kitchen"
            : "/service",
    };
  });
}
export async function DELETE(req: Request) {
  return api(req, async () => {
    await db().query("delete from cafe.sessions where digest=$1", [
      await cookieKey(),
    ]);
    (await cookies()).delete("session");
    return { ok: true };
  });
}
