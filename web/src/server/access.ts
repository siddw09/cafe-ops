import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { ZodError } from "zod";
import { db, digest, type Client } from "./db";
import { check, Problem, type Staff, type Table } from "../lib/model";
type Role = Staff["role"];
export const local =
  process.env.NODE_ENV === "development" && process.env.CAFE_LOCAL === "1";
export function supabase(admin = false) {
  return createClient(
    process.env.SUPABASE_URL!,
    admin
      ? process.env.SUPABASE_SECRET_KEY!
      : process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function cookieKey(key = "session") {
  return digest((await cookies()).get(key)?.value ?? "");
}
export async function session(staff: string | null) {
  await db().query("delete from cafe.sessions where expires<now()");
  await db().query("delete from cafe.limits where expires<now()");
  const token = randomBytes(32).toString("hex"),
    maxAge = staff ? 43200 : 86400;
  await db().query(
    "insert into cafe.sessions(digest, staff,expires) values($1,$2,now()+ $3*interval '1 second')",
    [digest(token), staff, maxAge],
  );
  (await cookies()).set(staff ? "session" : "guest", token, {
    maxAge,
    httpOnly: true,
    secure: !local,
    sameSite: "lax",
    path: "/",
  });
  return digest(token);
}
export async function employee(
  c: Client | ReturnType<typeof db> = db(),
): Promise<Staff | null> {
  return (
    (
      await c.query(
        "select id,name,role from cafe.staff join cafe.sessions on staff=id where digest=$1 and active and expires>now()",
        [await cookieKey()],
      )
    ).rows[0] ?? null
  );
}
export async function permit(roles: Role[], c?: Client) {
  const actor = await employee(c);
  check(actor, "Sign in to continue.", 401);
  check(
    actor.role === "owner" || roles.includes(actor.role),
    "Access denied.",
    403,
  );
  return actor;
}
export async function protect(...roles: Role[]) {
  const staff = await employee();
  if (!staff) redirect("/login");
  if (staff.role !== "owner" && !roles.includes(staff.role))
    redirect(staff.role === "cook" ? "/kitchen" : "/service");
  return staff;
}
export async function getTable(): Promise<Table | null> {
  return (
    (
      await db().query(
        "select t.id,label,t.seating,enabled from cafe.tables t join cafe.sessions s on t.id=s.table_id and s.seating=t.seating where s.digest=$1 and s.expires>now() and s.table_expires>now() and enabled",
        [await cookieKey("guest")],
      )
    ).rows[0] ?? null
  );
}
export async function throttle(
  key: string,
  limit: number,
  c: Client | ReturnType<typeof db> = db(),
) {
  const r = await c.query(
    `insert into cafe.limits values($1,1,now()+interval '1 minute')
 on conflict(key) do update set attempts=case when cafe.limits.expires<now() then 1 else cafe.limits.attempts+1 end,
 expires=case when cafe.limits.expires<now() then excluded.expires else cafe.limits.expires end returning attempts`,
    [key],
  );
  check(
    r.rows[0].attempts <= limit,
    "Too many requests. Please try again in a minute.",
    429,
  );
}
export async function api(req: Request, work: () => Promise<unknown>) {
  try {
    if (req.method !== "GET") {
      const origin = req.headers.get("origin");
      check(
        origin &&
          (process.env.APP_ORIGIN
            ? origin === process.env.APP_ORIGIN
            : new URL(origin).host === req.headers.get("host")),
        "Invalid request origin.",
        403,
      );
    }
    return Response.json(await work(), {
      headers: { "Cache-Control": "private,no-store" },
    });
  } catch (e) {
    if (e instanceof Problem)
      return Response.json({ error: e.message }, { status: e.status });
    if (e instanceof ZodError || e instanceof SyntaxError)
      return Response.json(
        {
          error:
            e instanceof ZodError
              ? "Check " + (e.issues[0].path.join(".") || "your input") + "."
              : "Invalid input.",
        },
        { status: 400 },
      );
    if ((e as { code?: string }).code === "23505")
      return Response.json(
        { error: "This entry already exists." },
        { status: 409 },
      );
    console.error(
      "Request failed",
      (e as { code?: string }).code ?? "unexpected error",
    );
    return Response.json(
      { error: "Could not complete this request. Please retry." },
      { status: 500 },
    );
  }
}
