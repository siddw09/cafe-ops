import Link from "next/link";
import { protect } from "@/server/access";
import { queue } from "@/server/queue";
import { catalogue, settings } from "@/server/catalogue";
import { today, type Table } from "@/lib/model";
import { Menu } from "@/features/menu";
export default async function NewOrder({
  searchParams,
}: {
  searchParams: Promise<{ table?: string; parent?: string }>;
}) {
  const user = await protect("waiter"),
    q = await searchParams;
  const { tickets, tables } = await queue();
  const all: Table[] = tables.filter((t) => t.enabled);
  const selected = all.find((t) => t.id === q.table) ?? null;
  const counter = q.table === "counter";
  const current = tickets.filter(
    (t) => (t.table_id ?? "counter") === q.table && t.status !== "CANCELLED",
  );
  const site = await settings();
  return (
    <>
      <div className="stack">
        <h2>Choose a destination</h2>
        <div className="tools">
          {[...all, { id: "counter", label: "Counter pickup" }].map((t) => (
            <Link
              key={t.id}
              href={"/service/new?table=" + t.id}
              className={"chip " + (t.id === q.table ? "active" : "")}
            >
              {t.label}
            </Link>
          ))}
        </div>
        {current.length > 0 && (
          <div className="hint">
            Already active ·{" "}
            {current
              .map((t) => "#" + t.number + " " + t.status.toLowerCase())
              .join(", ")}
          </div>
        )}
      </div>
      {(selected || counter) && (
        <Menu
          key={q.table}
          {...await catalogue()}
          accepting={site.ordering && today(site).open}
          table={selected}
          staff={user.id}
          parent={q.parent}
        />
      )}
    </>
  );
}
