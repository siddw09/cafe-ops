"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  type Ticket,
  type Command,
  labels,
  finished,
  destination,
} from "@/lib/orders";
import { rupees } from "@/lib/model";
import { Lines } from "./shared";
import { call } from "@/lib/http";
type Event = {
  ticket: string;
  actor: string;
  created: string;
  action: string;
  reason: string;
};
function time(date: string) {
  return new Date(date).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function History({
  date,
  orders,
  cooks,
  events,
}: {
  date: string;
  orders: Ticket[];
  cooks: { id: string; name: string }[];
  events: Event[];
}) {
  const router = useRouter();
  const [q, set] = useState(""),
    [source, select] = useState(""),
    [state, choose] = useState(""),
    [error, fail] = useState("");
  const fulfilled = orders.filter((t) => t.status === "FULFILLED");
  const counts = new Map<string, number>();
  for (const order of fulfilled)
    for (const line of order.lines)
      counts.set(line.name, (counts.get(line.name) || 0) + line.qty);
  const popular = Array.from(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const filtered = orders.filter(
    (t) =>
      (!source || t.source === source) &&
      (!state || t.status === state) &&
      ("#" + t.number + " " + destination(t))
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  async function change(
    t: Ticket,
    action: Command["action"],
    assignee?: string,
  ) {
    const reason = prompt("Reason for " + action);
    if (!reason) return;
    try {
      fail("");
      await call("/api/staff/orders/" + t.id + "/actions", {
        version: t.version,
        action,
        assignee,
        reason,
      });
    } catch (e) {
      fail((e as Error).message);
    }
    router.refresh();
  }
  return (
    <div className="stack">
      <div className="row">
        <h1>Order history</h1>
        <input
          type="date"
          aria-label="Service date"
          value={date}
          onChange={(e) => router.push("/admin/orders?date=" + e.target.value)}
        />
      </div>
      <div className="duo">
        <section className="panel stack">
          <small>
            {fulfilled.length} fulfilled of {orders.length} orders placed
          </small>
          <h2>{rupees(fulfilled.reduce((sum, t) => sum + t.total, 0))}</h2>
          <small>Fulfilled order value · Reconcile payment at the till</small>
        </section>
        <section className="panel stack">
          <h3>Most ordered</h3>
          {popular.length ? (
            popular.map(([n, v]) => (
              <div className="row" key={n}>
                {n}
                <b>{v}</b>
              </div>
            ))
          ) : (
            <small>No fulfilled orders yet.</small>
          )}
        </section>
      </div>
      <div className="tools">
        <input
          type="search"
          placeholder="Ticket or table"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <select
          aria-label="Source"
          value={source}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All sources</option>
          <option value="qr">QR</option>
          <option value="staff">Staff</option>
        </select>
        <select
          aria-label="Status"
          value={state}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All statuses</option>
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="chip" onClick={() => router.refresh()}>
          Refresh
        </button>
      </div>
      {error && <p className="warn">{error}</p>}
      <div className="panel">
        {!filtered.length && <small>No matching orders</small>}
        {filtered.map((t) => (
          <details className="line" key={t.id}>
            <summary>
              <b>
                #{t.number} · {destination(t)}
              </b>{" "}
              · {labels[t.status]} · {rupees(t.total)} ·{" "}
              {t.source.toUpperCase()} · {time(t.created)}
            </summary>
            <div className="stack mt-4">
              <Lines lines={t.lines} prices />
              {t.parent && (
                <small>
                  Additional round ·{" "}
                  {orders.find((o) => o.id === t.parent)?.number ||
                    "Earlier order"}
                </small>
              )}
              {events
                .filter((e) => e.ticket === t.id)
                .map((e, i) => (
                  <small key={i}>
                    {time(e.created)} · {e.actor} · {e.action}{" "}
                    {e.reason && " · " + e.reason}
                  </small>
                ))}
              <div className="tools">
                {!finished(t.status) && (
                  <button className="chip" onClick={() => change(t, "cancel")}>
                    Cancel ticket
                  </button>
                )}
                {t.status === "READY" && t.claimant && (
                  <button className="chip" onClick={() => change(t, "release")}>
                    Release {t.waiterName}
                  </button>
                )}
                {t.status === "PREPARING" && (
                  <label>
                    Assigned to {t.cookName}
                    <select
                      value=""
                      onChange={(e) => change(t, "reassign", e.target.value)}
                    >
                      <option disabled value="">
                        Reassign cook
                      </option>
                      {cooks
                        .filter((c) => c.id !== t.cook)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
