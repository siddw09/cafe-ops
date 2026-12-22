"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { Volume2, VolumeX, Plus, RefreshCw } from "lucide-react";
import { type Ticket, type Command, labels, destination } from "@/lib/orders";
import { type Table, type Staff, type Item } from "@/lib/model";
import { call } from "@/lib/http";
import { Dialog, Lines } from "./shared";
import { useFeed } from "./use-feed";
type Queue = { tickets: Ticket[]; tables: Table[] };
export function Board({
  user,
  kitchen,
  items,
  sent,
}: {
  user: Staff;
  kitchen?: boolean;
  items?: Item[];
  sent?: string;
}) {
  const feed = useFeed<Queue>("/api/staff/orders", 3000);
  const [error, fail] = useState(""),
    [busy, lock] = useState(false);
  const router = useRouter();
  const [filter, choose] = useState("All"),
    [location, setLocation] = useState("");
  const [sound, toggle] = useState(false);
  const audio = useRef<AudioContext | null>(null),
    seen = useRef<string[]>([]);
  const tickets = feed.data?.tickets ?? [],
    tables = feed.data?.tables ?? [];
  const selected = tables.find((t) => t.id === location);
  const offline = !feed.synced || !!feed.error;
  const disabled = offline || busy;
  useEffect(() => {
    if (!feed.data) return;
    const ids = feed.data.tickets
      .filter((t) =>
        kitchen
          ? t.status === "QUEUED"
          : ["PENDING", "READY"].includes(t.status),
      )
      .map((t) => t.id + t.status);
    const ctx = audio.current;
    if (sound && ctx && ids.some((id) => !seen.current.includes(id))) {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      tone.frequency.value = 780;
      tone.connect(gain);
      gain.connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.5);
    }
    seen.current = ids;
  }, [feed.data, sound, kitchen]);
  const [inventory, setInventory] = useState(false);
  async function mutate(url: string, data: unknown) {
    lock(true);
    fail("");
    try {
      await call(url, data);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      await feed.refresh();
      lock(false);
    }
  }
  function action(
    t: Ticket,
    a: Command["action"],
    text: string,
    secondary = false,
  ) {
    return (
      <button
        disabled={disabled}
        className={secondary ? "chip" : "pill"}
        onClick={() => {
          const reason = ["cancel", "decline"].includes(a)
            ? prompt("Reason for " + a)
            : undefined;
          if (reason === null) return;
          void mutate("/api/staff/orders/" + t.id + "/actions", {
            action: a,
            version: t.version,
            reason,
          });
        }}
      >
        {text}
      </button>
    );
  }
  function card(t: Ticket) {
    const minutes = Math.max(
      0,
      Math.floor(
        (feed.synced -
          Date.parse(t.ready || t.started || t.queued || t.created)) /
          60000,
      ),
    );
    return (
      <article className="panel stack" key={t.id}>
        <div className="row">
          <h3>{destination(t)}</h3>
          <b>#{t.number}</b>
        </div>
        <div className="row">
          <span className="eyebrow">{labels[t.status]}</span>
          <small>{minutes} min</small>
        </div>
        {t.status === "PENDING" && minutes >= 2 && (
          <p className="warn">Waiting for confirmation</p>
        )}
        <div>
          <Lines lines={t.lines} prices={!kitchen} />
        </div>
        {t.cookName && <small>Cook · {t.cookName}</small>}
        {t.waiterName && <b>Claimed by {t.waiterName}</b>}
        {kitchen ? (
          <>
            {t.status === "QUEUED" && action(t, "start", "Start preparing")}
            {t.status === "PREPARING" &&
              t.cook === user.id &&
              action(t, "ready", "Mark ready")}
          </>
        ) : (
          <div className="tools">
            {t.status === "PENDING" && (
              <>
                {action(t, "confirm", "Confirm")}
                {action(t, "decline", "Decline", true)}
              </>
            )}
            {t.status === "QUEUED" && action(t, "cancel", "Cancel", true)}
            {t.status === "READY" &&
              (!t.claimant
                ? action(t, "claim", "Claim ticket")
                : t.claimant === user.id && (
                    <>
                      {action(
                        t,
                        "serve",
                        t.label
                          ? "Served at " + t.label
                          : "Handed over at counter",
                      )}
                      {action(t, "release", "Release", true)}
                    </>
                  ))}
            {t.table_id && (
              <Link
                className="subtle"
                href={"/service/new?table=" + t.table_id + "&parent=" + t.id}
              >
                Add round
              </Link>
            )}
          </div>
        )}
      </article>
    );
  }
  const views: Record<string, (t: Ticket) => boolean> = {
    "Needs confirmation": (t) => t.status === "PENDING",
    "Ready to serve": (t) => t.status === "READY" && !t.claimant,
    Mine: (t) => t.claimant === user.id,
    All: () => true,
  };
  const visible = tickets.filter(
    (t) =>
      t.status !== "CANCELLED" &&
      (!location || (t.table_id ?? "counter") === location),
  );
  const pending = visible.filter((t) => t.status === "PENDING");
  return (
    <div className="stack">
      <div className="row">
        <h1>{kitchen ? "Kitchen" : "Table service"}</h1>
        <div className="tools">
          <button
            className="chip"
            onClick={() => {
              if (!sound) {
                audio.current ??= new AudioContext();
                void audio.current.resume();
              }
              toggle(!sound);
            }}
          >
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />} Alerts{" "}
            {sound ? "on" : "off"}
          </button>
          {kitchen ? (
            <button className="chip" onClick={() => setInventory(true)}>
              Availability
            </button>
          ) : (
            <Link className="pill" href="/service/new">
              <Plus size={16} />
              New order
            </Link>
          )}
        </div>
      </div>
      <div className="tools">
        <button className="chip" onClick={feed.refresh}>
          <RefreshCw size={15} />
          Refresh
        </button>
        <small aria-live="polite">
          {feed.error
            ? "Updates paused"
            : feed.synced
              ? "Last synced " + new Date(feed.synced).toLocaleTimeString()
              : "Connecting…"}
        </small>
      </div>
      {sent && <p className="hint">#{sent} sent to the kitchen</p>}
      {(feed.error || error) && (
        <p role="alert" className="warn">
          {feed.error || error}
        </p>
      )}
      {tickets
        .filter((t) => t.status === "CANCELLED")
        .map((t) => (
          <p key={t.id} className="warn" role="alert">
            Cancelled · #{t.number} · {destination(t)} · Stop preparation
          </p>
        ))}
      {kitchen ? (
        <div className="lanes">
          {(["QUEUED", "PREPARING", "READY"] as const).map((s) => {
            const group = visible.filter((t) => t.status === s);
            return (
              <section className="lane stack" key={s}>
                <div className="row">
                  <h2>{labels[s]}</h2>
                  <b>{group.length}</b>
                </div>
                {group.length ? group.map(card) : <small>No tickets</small>}
              </section>
            );
          })}
        </div>
      ) : (
        <>
          <div className="tools">
            {Object.keys(views).map((key) => (
              <button
                className="chip"
                key={key}
                aria-pressed={filter === key}
                onClick={() => choose(key)}
              >
                {key} · {visible.filter(views[key]).length}
              </button>
            ))}
            <select
              aria-label="Destination"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="">All destinations</option>
              <option value="counter">Counter</option>
              {tables.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            {selected && (
              <button
                disabled={disabled}
                className="chip"
                onClick={() => {
                  if (
                    confirm(
                      "Clear " +
                        selected.label +
                        "? This will decline pending tickets " +
                        (pending.map((t) => "#" + t.number).join(", ") ||
                          "(none)") +
                        ".",
                    )
                  )
                    void mutate("/api/staff/tables/" + selected.id + "/clear", {
                      seating: selected.seating,
                    });
                }}
              >
                Clear table
              </button>
            )}
          </div>
          <div className="deck">
            {visible
              .filter(views[filter])
              .sort(
                (a, b) =>
                  Number(b.status === "PENDING") -
                  Number(a.status === "PENDING"),
              )
              .map(card)}
          </div>
          {!visible.some(views[filter]) && feed.data && (
            <div className="panel muted">No orders in this view.</div>
          )}
        </>
      )}
      {inventory && (
        <Dialog title="Availability" close={() => setInventory(false)}>
          {items?.map((i) => (
            <div className="row" key={i.id}>
              {i.name}
              <button
                className="chip"
                disabled={disabled}
                onClick={async () => {
                  await mutate("/api/staff/availability", {
                    id: i.id,
                    sold: !i.sold,
                    revision: i.revision,
                  });
                  setInventory(false);
                  router.refresh();
                }}
              >
                {i.sold ? "Restock" : "Mark sold out"}
              </button>
            </div>
          ))}
        </Dialog>
      )}
    </div>
  );
}
