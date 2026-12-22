"use client";
import { use } from "react";
import Link from "next/link";
import { Clock, CheckCircle } from "lucide-react";
import { useFeed } from "@/features/use-feed";
import { Lines } from "@/features/shared";
import { type Ticket, finished, labels } from "@/lib/orders";
import { rupees } from "@/lib/model";
export default function Receipt({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: o, error, synced } = useFeed<Ticket>("/api/orders/" + id, 5000);
  return (
    <main className="narrow frame stack">
      <Link href="/menu" className="subtle">
        Back to menu
      </Link>
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
      {!o && !error && <p>Loading receipt…</p>}
      {o && (
        <>
          <p className="eyebrow">
            {o.label} · Order #{o.number}
          </p>
          <h1 aria-live="polite">
            {o.status === "FULFILLED" ? "Served" : labels[o.status]}
          </h1>
          <div className="panel stack">
            {["DECLINED", "CANCELLED"].includes(o.status) ? (
              <p className="warn">
                This order is closed. Please ask your waiter for help or order
                again.
              </p>
            ) : (
              <>
                {["PENDING", "QUEUED", "PREPARING", "READY", "FULFILLED"].map(
                  (state, i) => {
                    const reached =
                      i <=
                      [
                        "PENDING",
                        "QUEUED",
                        "PREPARING",
                        "READY",
                        "FULFILLED",
                      ].indexOf(o.status);
                    return (
                      <div
                        key={state}
                        className={
                          "tools " + (reached ? "font-semibold" : "muted")
                        }
                      >
                        {reached ? (
                          <CheckCircle size={20} color="#47704a" />
                        ) : (
                          <Clock size={18} />
                        )}
                        {
                          [
                            "Sent to your waiter",
                            "Confirmed by staff",
                            "In the kitchen",
                            "Ready to serve",
                            "Served",
                          ][i]
                        }
                      </div>
                    );
                  },
                )}
                {o.status === "PENDING" && (
                  <p className="hint">
                    {synced - new Date(o.created).getTime() > 120000
                      ? "Please ask your waiter to confirm your order."
                      : "A waiter will confirm your order at the table."}
                  </p>
                )}
              </>
            )}
            <div>{<Lines lines={o.lines} prices />}</div>
            <div className="row">
              <b>Order total</b>
              <b>{rupees(o.total)}</b>
            </div>
            {!finished(o.status) && (
              <small>Pay at the counter when you’re ready.</small>
            )}
          </div>
          <Link className="pill" href="/menu">
            Order another round
          </Link>
        </>
      )}
    </main>
  );
}
