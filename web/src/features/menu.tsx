"use client";
import { useState, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, ShoppingBag, Trash2 } from "lucide-react";
import { type Item, type Table, rupees } from "@/lib/model";
import { type Snapshot, inputLine } from "@/lib/orders";
import { call } from "@/lib/http";
import { Card } from "./storefront";
import { Picker } from "./picker";
import { Quantity } from "./shared";
type Cart = { lines: Snapshot[]; key: string; dest: string; label: string };
function subscribe(cb: () => void) {
  window.addEventListener("cart", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("cart", cb);
    window.removeEventListener("storage", cb);
  };
}
export type MenuData = {
  categories: string[];
  items: Item[];
  table: Table | null;
  accepting: boolean;
  staff?: string;
  parent?: string;
  detail?: string;
  cartPage?: boolean;
};
export function Menu({
  categories,
  items,
  table,
  accepting,
  staff,
  parent,
  detail,
  cartPage,
}: MenuData) {
  const router = useRouter();
  const dest = table ? table.id + ":" + table.seating : staff ? "counter" : "";
  const label = table?.label || (staff ? "Counter pickup" : "");
  const storage = staff ? "shift-" + staff + dest : "daybreak-cart";
  const stored = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(storage),
    () => null,
  );
  const cart = useMemo<Cart | null>(
    () => (stored ? JSON.parse(stored) : null),
    [stored],
  );
  const lines = cart?.lines ?? [];
  const total = lines.reduce((a, l) => a + l.unit * l.qty, 0),
    count = lines.reduce((a, l) => a + l.qty, 0);
  const [search, setSearch] = useState(""),
    [cat, choose] = useState(""),
    [tag, filter] = useState("");
  const [show, setShow] = useState(cartPage),
    [editing, setEdit] = useState<{ item: Item; i?: number } | undefined>(
      () => {
        const item = items.find((i) => i.id === detail);
        return item ? { item } : undefined;
      },
    );
  const [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const conflict = !!(cart?.dest && cart.dest !== dest);
  const outOfDate = lines.some(
    (l) =>
      !items.some((i) => i.id === l.id && i.revision === l.revision && !i.sold),
  );
  function update(next: Snapshot[]) {
    if (next.length)
      localStorage.setItem(
        storage,
        JSON.stringify({ lines: next, key: crypto.randomUUID(), label, dest }),
      );
    else localStorage.removeItem(storage);
    if (!staff)
      localStorage.setItem(
        "daybreak-count",
        String(next.reduce((sum, l) => sum + l.qty, 0)),
      );
    window.dispatchEvent(new Event("cart"));
    fail("");
  }
  async function submit() {
    if (busy || !cart) return;
    setBusy(true);
    try {
      const result = await call<{ id: string; number: number }>("/api/orders", {
        mode: staff ? "staff" : "qr",
        table: table?.id ?? null,
        seating: table?.seating ?? null,
        key: cart.key,
        lines: lines.map((l) => inputLine.parse(l)),
        parent,
      });
      update([]);
      router.push(
        staff ? "/service?sent=" + result.number : "/orders/" + result.id,
      );
    } catch (e) {
      fail((e as Error).message);
      router.refresh();
      setBusy(false);
    }
  }
  const visible = items.filter(
    (i) =>
      (!cat || cat === i.category) &&
      (!tag || i.tags.includes(tag)) &&
      (i.name + " " + i.description)
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const notice = !accepting
    ? "Ordering is paused. You can still browse the menu."
    : !dest
      ? "Scan the QR code at your table to place an order. You can build your cart here."
      : "";
  const picker = editing && (
    <Picker
      item={editing.item}
      edit={editing.i == null ? undefined : lines[editing.i]}
      close={() => setEdit(undefined)}
      save={(line) => {
        const next = lines.slice();
        next[editing.i ?? lines.length] = line;
        update(next);
        setEdit(undefined);
      }}
    />
  );
  if (conflict)
    return (
      <div className="narrow frame stack">
        <h2>Cart from {cart?.label}</h2>
        <p>
          This cart belongs to a different seating. Clear it to continue here.
        </p>
        <button className="pill" onClick={() => update([])}>
          Clear previous cart
        </button>
      </div>
    );
  if (show)
    return (
      <div className="frame narrow stack">
        <p className="eyebrow">{label || "Daybreak"}</p>
        <h1>Your cart</h1>
        {lines.length === 0 ? (
          <p>{busy ? "Order sent." : "Your cart is empty."}</p>
        ) : (
          <>
            {notice && <p className="hint">{notice}</p>}
            <div className="panel stack">
              {lines.map((l, index) => {
                const item = items.find((i) => i.id === l.id);
                return (
                  <div className="line stack" key={index}>
                    <div className="row">
                      <b>{l.name}</b>
                      <span>{rupees(l.unit * l.qty)}</span>
                    </div>
                    <small>
                      {[...l.options, l.note].filter(Boolean).join(" · ")}
                    </small>
                    {(!item || item.sold || item.revision !== l.revision) && (
                      <span className="warn">
                        {!item || item.sold
                          ? "Unavailable. Please remove."
                          : "Menu updated. Edit to review the new price and options."}
                      </span>
                    )}
                    <div className="row">
                      <Quantity
                        value={l.qty}
                        set={(qty) =>
                          update(
                            lines.map((s, i) =>
                              i === index ? { ...s, qty } : s,
                            ),
                          )
                        }
                      />
                      <div className="tools">
                        {item && !item.sold && (
                          <button
                            className="subtle"
                            onClick={() => setEdit({ item, i: index })}
                          >
                            Edit
                          </button>
                        )}
                        <button
                          className="circle"
                          aria-label={"Remove " + l.name}
                          onClick={() =>
                            update(lines.filter((_, i) => i !== index))
                          }
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="row text-xl">
                <b>Total</b>
                <b>{rupees(total)}</b>
              </div>
            </div>
            {error && (
              <p role="alert" className="warn">
                {error}
              </p>
            )}
            <button
              className="pill"
              onClick={submit}
              disabled={busy || !dest || !accepting || outOfDate}
            >
              {busy ? "Sending…" : staff ? "Send to kitchen" : "Request order"}{" "}
              <ArrowRight size={16} />
            </button>
            {dest && !staff && (
              <p className="muted">
                Your waiter will confirm at the table. Pay at the counter.
              </p>
            )}
          </>
        )}
        <button
          className="chip"
          onClick={() => (staff ? setShow(false) : router.push("/menu"))}
        >
          Back to menu
        </button>
        {picker}
      </div>
    );
  return (
    <div className="frame wrap stack">
      <div className="menu-heading">
        <div>
          {label && <p className="eyebrow mb-2">{label}</p>}
          <h1>{staff ? "New order" : "Our menu"}</h1>
        </div>
        <div className="search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search the menu"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      {notice && <p className="hint">{notice}</p>}
      <div className="tools mb-4">
        {[
          "",
          ...categories.filter((c) => items.some((i) => i.category === c)),
        ].map((c) => (
          <button
            className="chip"
            key={c}
            aria-pressed={cat === c}
            onClick={() => choose(c)}
          >
            {c || "All items"}
          </button>
        ))}
        <select
          aria-label="Dietary filter"
          value={tag}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All diets</option>
          {Array.from(new Set(items.flatMap((i) => i.tags))).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="food-grid">
        {visible.map((item) => (
          <Card item={item} key={item.id} onClick={() => setEdit({ item })} />
        ))}
      </div>
      {!visible.length && <p>No matching items.</p>}
      {count > 0 && (
        <div className="bar">
          <button
            className="pill"
            onClick={() => (staff ? setShow(true) : router.push("/cart"))}
          >
            <ShoppingBag size={18} /> View cart ({count}) · {rupees(total)}{" "}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
      {picker}
    </div>
  );
}
