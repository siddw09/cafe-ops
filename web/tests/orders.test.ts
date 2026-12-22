import { test } from "node:test";
import assert from "node:assert/strict";
import { price, transition, type Ticket } from "../src/lib/orders";
import { today, type Item, type Staff } from "../src/lib/model";
const item = {
  name: "Latte",
  id: "a",
  revision: 1,
  price: 20000,
  state: "published",
  groups: [
    { name: "Milk", required: true, choices: [{ name: "Oat", price: 5000 }] },
  ],
} as Item;
const line = { id: "a", revision: 1, qty: 2, note: "", choices: [0] };
test("checks published prices and all modifiers", () => {
  const result = price(item, line);
  assert.equal(result.unit * result.qty, 50000);
  assert.throws(() => price(item, { ...line, choices: [-1] }));
  assert.throws(() => price({ ...item, sold: true }, line));
  assert.throws(() => price({ ...item, revision: 2 }, line));
});
const waiter: Staff = { role: "waiter", id: "w", name: "A" };
const cook: Staff = { role: "cook", id: "c", name: "B" };
const t = { status: "PENDING", version: 1 } as Ticket;
test("a QR order must wait for staff before preparation", () => {
  assert.throws(() => transition(t, cook, { action: "start", version: 1 }));
  assert.equal(
    transition(t, waiter, { action: "confirm", version: 1 }).status,
    "QUEUED",
  );
  assert.throws(() => transition(t, waiter, { action: "decline", version: 1 }));
});
test("protects assignment and version", () => {
  const ready = { ...t, status: "READY" as const, claimant: "w" };
  assert.throws(() =>
    transition(ready, { ...waiter, id: "b" }, { action: "serve", version: 1 }),
  );
  assert.throws(() =>
    transition(ready, waiter, { action: "release", version: 0 }),
  );
  assert.throws(() =>
    transition(ready, waiter, { action: "claim", version: 1 }),
  );
  assert.equal(
    transition(ready, waiter, { action: "serve", version: 1 }).status,
    "FULFILLED",
  );
});
test("local opening times and exceptions", () => {
  const site = {
    hours: Array(7).fill("07:00-22:00"),
    exceptions: { "2026-12-25": "Closed" },
  };
  assert.equal(today(site, new Date("2026-12-24T01:30Z")).open, true);
  assert.equal(today(site, new Date("2026-12-24T16:30Z")).open, false);
  assert.equal(today(site, new Date("2026-12-25T10:30Z")).open, false);
});
