import { z } from "zod";
import { check } from "@/lib/model";
import { type Ticket, command, transition } from "@/lib/orders";
import { db, transaction } from "./db";
import { permit } from "./access";
import { expire, loadItems } from "./checkout";
export const ticketQuery = `select o.id,number,o.label,source,table_id,seating,parent,status,lines,total,version,created,updated,queued,started,ready,claimant,cook,w.name as "waiterName",k.name as "cookName"
 from cafe.orders o left join cafe.staff w on w.id=o.claimant left join cafe.staff k on k.id=o.cook`;
export async function queue() {
  const staff = await permit(["cook", "waiter"]);
  await expire();
  const tickets = (
    await db().query(
      ticketQuery +
        ` where (status in ('QUEUED','PREPARING','READY') or (status='PENDING' and $1) or (status='CANCELLED' and updated>now()-interval '90 seconds')) order by coalesce(queued,created),number`,
      [staff.role !== "cook"],
    )
  ).rows;
  const tables =
    staff.role === "cook"
      ? []
      : (
          await db().query(
            "select id,label,seating,enabled from cafe.tables order by length(label),label",
          )
        ).rows;
  return { tickets, tables };
}
export async function update(id: string, data: unknown) {
  const action = command.parse(data);
  await expire();
  return transaction(async (c) => {
    const user = await permit(["cook", "waiter"], c);
    const ticket: Ticket = (
      await c.query("select * from cafe.orders where id=$1 for update", [
        z.uuid().parse(id),
      ])
    ).rows[0];
    check(ticket, "Ticket missing.", 404);
    const next = transition(ticket, user, action);
    if (action.action === "confirm") {
      check(
        Date.now() - new Date(ticket.created).getTime() < 600000,
        "Confirmation expired.",
        409,
      );
      const items = await loadItems(c, ticket.lines);
      for (const l of ticket.lines) {
        const product = items.get(l.id);
        check(
          product?.state === "published" && !product.sold,
          l.name + " is unavailable. Please check with the guest.",
          409,
        );
        const options = product.groups
          .map((g, i) => g.choices[l.choices[i]]?.name)
          .filter(Boolean);
        check(
          product.name === l.name &&
            JSON.stringify(options) === JSON.stringify(l.options),
          "Item options changed. Check with the guest before replacing this order.",
          409,
        );
      }
    }
    if (action.action === "reassign")
      check(
        (
          await c.query(
            "select 1 from cafe.staff where id=$1 and active and role in ('cook','owner')",
            [next.cook],
          )
        ).rowCount,
        "Choose an active cook.",
      );
    await c.query(
      `update cafe.orders set status=$2,cook=$3,claimant=$4,updated=now(),version=version+1,
 queued=case when $2='QUEUED' then now() else queued end,
 started=case when $2='PREPARING' then coalesce(started,now()) else started end,
 ready=case when $2='READY' then coalesce(ready,now()) else ready end where id=$1`,
      [id, next.status, next.cook, next.claimant],
    );
    await c.query(
      "insert into cafe.events(ticket,actor,action,before,after,reason) values($1,$2,$3,$4,$5,$6)",
      [id, user.name, action.action, ticket.status, next.status, action.reason],
    );
    return next;
  });
}
export async function clear(id: string, data: unknown) {
  const { seating } = z.object({ seating: z.int() }).parse(data);
  return transaction(async (c) => {
    const actor = await permit(["waiter"], c);
    const result = await c.query(
      "update cafe.tables set seating=seating+1 where id=$1 and seating=$2",
      [z.uuid().parse(id), seating],
    );
    check(result.rowCount, "Seating has changed.", 409);
    await c.query(
      "select 1 from cafe.orders where table_id=$1 and seating=$2 for update",
      [id, seating],
    );
    check(
      !(
        await c.query(
          "select 1 from cafe.orders where table_id=$1 and seating=$2 and status in ('QUEUED','PREPARING','READY')",
          [id, seating],
        )
      ).rowCount,
      "Finish the kitchen tickets first.",
      409,
    );
    await c.query(
      `with closed as (update cafe.orders set status='DECLINED',updated=now(),version=version+1 where table_id=$1 and status='PENDING' and seating=$2 returning id)
 insert into cafe.events(ticket,actor,action,before,after,reason) select id,$3,'clear','PENDING','DECLINED','Table cleared' from closed`,
      [id, seating, actor.name],
    );
    return { ok: true };
  });
}
