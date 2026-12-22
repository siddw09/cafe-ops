import { z } from "zod";
import { protect } from "@/server/access";
import { db } from "@/server/db";
import { expire } from "@/server/checkout";
import { ticketQuery } from "@/server/queue";
import { settings } from "@/server/catalogue";
import { today } from "@/lib/model";
import { History } from "@/features/history";
export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  await protect();
  await expire();
  const date =
    z.iso.date().safeParse((await searchParams).date).data ||
    today(await settings()).key;
  const rows = (
    await db().query(
      ticketQuery +
        ` where created >= $1::date::timestamp at time zone 'Asia/Kolkata' and created < ($1::date+1)::timestamp at time zone 'Asia/Kolkata' order by created desc`,
      [date],
    )
  ).rows;
  const events = (
    await db().query(
      "select ticket,created,actor,action,reason from cafe.events where ticket=any($1::uuid[]) order by id",
      [rows.map((r) => r.id)],
    )
  ).rows;
  const cooks = (
    await db().query(
      "select id,name from cafe.staff where active and role in ('owner','cook') order by name",
    )
  ).rows;
  return <History date={date} orders={rows} cooks={cooks} events={events} />;
}
