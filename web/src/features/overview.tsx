"use client";
import Link from "next/link";
import { useFeed } from "./use-feed";
import { useSave } from "./owner";
import { type Ticket, labels, destination, finished } from "@/lib/orders";
import { type Item, type Site, today, schedule } from "@/lib/model";
export function Overview({ site, items }: { site: Site; items: Item[] }) {
  const { save, busy, message } = useSave("settings");
  const { data, error } = useFeed<{ tickets: Ticket[] }>(
    "/api/staff/orders",
    4000,
  );
  const tickets = data?.tickets.filter((t) => !finished(t.status)) ?? [];
  const sold = items.filter((i) => i.sold);
  return (
    <div className="stack">
      <div className="row">
        <h1>Overview</h1>
        <Link className="chip" href="/">
          View café ↗
        </Link>
      </div>
      <section className="panel row">
        <div>
          <p className="eyebrow mb-2">Today · {schedule(today(site).hours)}</p>
          <h2>
            {!site.ordering
              ? "Ordering paused"
              : today(site).open
                ? "Accepting orders"
                : "Outside opening hours"}
          </h2>
        </div>
        <button
          className="pill"
          disabled={busy}
          onClick={() => save({ ordering: !site.ordering })}
        >
          {site.ordering ? "Pause orders" : "Resume orders"}
        </button>
      </section>
      {message}
      {error && <p className="warn">{error}</p>}
      <div className="deck">
        {(
          [
            ["Open orders", tickets.length, "/admin/orders"],
            [
              "Waiting for confirmation",
              tickets.filter((t) => t.status === "PENDING").length,
              "/service",
            ],
            [
              "Ready for handoff",
              tickets.filter((t) => t.status === "READY").length,
              "/service",
            ],
            ["Sold out", sold.length, "/admin/menu"],
          ] as const
        ).map(([name, n, path]) => (
          <Link href={path} key={name} className="panel stack">
            <span>{name} ↗</span>
            <h2>{data ? n : "…"}</h2>
          </Link>
        ))}
      </div>
      <div className="duo">
        <section className="panel stack">
          <h2>On the floor</h2>
          {!tickets.length && <small>No active tickets</small>}
          {tickets.map((t) => (
            <div className="row line" key={t.id}>
              <b>
                #{t.number} · {destination(t)}
              </b>
              {labels[t.status]}
            </div>
          ))}
        </section>
        <section className="panel stack">
          <h2>Menu availability</h2>
          <p>
            {items.length - sold.length} of {items.length} published dishes
            available.
          </p>
          {sold.map((i) => (
            <p key={i.id}>{i.name} · Sold out</p>
          ))}
          <Link href="/admin/menu" className="pill">
            Manage menu
          </Link>
        </section>
      </div>
    </div>
  );
}
