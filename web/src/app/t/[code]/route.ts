import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { session, cookieKey } from "@/server/access";
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const table = (
    await db().query(
      "select id,seating from cafe.tables where code=$1 and enabled",
      [code],
    )
  ).rows[0];
  let key = await cookieKey("guest");
  const existing = await db().query(
    "select 1 from cafe.sessions where digest=$1 and expires>now()",
    [key],
  );
  if (!existing.rowCount && table) key = await session(null);
  await db().query(
    "update cafe.sessions set table_id=$2,seating=$3 where digest=$1",
    [key, table?.id, table?.seating],
  );
  const res = NextResponse.redirect(
    new URL(
      table ? "/menu" : "/menu?invalid=1",
      process.env.APP_ORIGIN || req.url,
    ),
  );
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
