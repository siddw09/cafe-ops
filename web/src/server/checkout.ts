import { checkout, price, type Line } from "@/lib/orders";
import { today, check, type Item } from "@/lib/model";
import { db, transaction, digest, type Client } from "./db";
import { settings } from "./catalogue";
import { cookieKey, permit, throttle } from "./access";

export async function loadItems(c: Client, lines: Line[]) {
  const result = await c.query(
    "select * from cafe.items where id=any($1::uuid[]) order by id for share",
    [lines.map((l) => l.id)],
  );
  return new Map<string, Item>(
    result.rows.map((r) => [
      r.id,
      { ...r.details, id: r.id, revision: r.revision, category: r.category },
    ]),
  );
}
export async function submit(input: unknown) {
  const body = checkout.parse(input),
    qr = body.mode === "qr";
  return transaction(async (c) => {
    const staff = qr ? null : await permit(["waiter"], c);
    const actor = staff?.id ?? (await cookieKey("guest"));
    const fingerprint = digest(JSON.stringify(body));
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [
      actor + body.key,
    ]);
    const old = (
      await c.query(
        "select id,number,fingerprint from cafe.orders where actor=$1 and request_key=$2",
        [actor, body.key],
      )
    ).rows[0];
    if (old) {
      check(old.fingerprint === fingerprint, "Order key already used.", 409);
      return { id: old.id, number: old.number };
    }
    const site = await settings(c);
    check(
      site.ordering && today(site).open,
      "Ordering is closed right now.",
      409,
    );
    if (qr) {
      const sess = (
        await c.query(
          "select table_id,seating from cafe.sessions where digest=$1 and staff is null and expires>now() and table_expires>now()",
          [actor],
        )
      ).rows[0];
      check(
        sess &&
          body.table &&
          sess.table_id === body.table &&
          sess.seating === body.seating,
        "Please scan the QR code at your table again.",
        403,
      );
      await throttle("guest:" + actor, 5, c);
      await throttle("table:" + body.table, 18, c);
    }
    let label = null;
    if (body.table) {
      const table = (
        await c.query(
          "select * from cafe.tables where id=$1 and enabled and seating=$2 for update",
          [body.table, body.seating],
        )
      ).rows[0];
      check(table, "This table changed. Check your destination.", 409);
      label = table.label;
    }
    if (body.parent) {
      check(!qr && body.table, "Only staff can link rounds at a table.");
      check(
        (
          await c.query(
            "select 1 from cafe.orders where id=$1 and table_id=$2 and seating=$3",
            [body.parent, body.table, body.seating],
          )
        ).rowCount,
        "Invalid previous round.",
      );
    }
    const catalog = await loadItems(c, body.lines);
    const lines = body.lines.map((l) => price(catalog.get(l.id)!, l));
    const total = lines.reduce((v, l) => v + l.unit * l.qty, 0);
    check(
      Number.isSafeInteger(total) && total <= 2147483647,
      "Please split this order into smaller tickets.",
    );
    const status = qr ? "PENDING" : "QUEUED";
    const order = (
      await c.query(
        `insert into cafe.orders(actor,request_key,fingerprint,source,table_id,label,seating,parent,lines,total,status,queued)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,case when $4='staff' then now() end) returning id,number`,
        [
          actor,
          body.key,
          fingerprint,
          body.mode,
          body.table,
          label,
          body.table ? body.seating : null,
          body.parent,
          JSON.stringify(lines),
          total,
          status,
        ],
      )
    ).rows[0];
    await c.query(
      "insert into cafe.events(ticket,actor,action,after) values($1,$2,'submit',$3)",
      [order.id, staff?.name ?? "Customer", status],
    );
    return order;
  });
}
export async function expire() {
  await db()
    .query(`with expired as (update cafe.orders set status='DECLINED',version=version+1,updated=now()
 where status='PENDING' and created<=now()-interval '10 minutes' returning id)
 insert into cafe.events(ticket,actor,action,before,after,reason) select id,'System','expire','PENDING','DECLINED','Confirmation timed out' from expired`);
}
