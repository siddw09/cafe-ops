import { z } from "zod";
import { check, type Staff, type Item } from "./model";
export const inputLine = z.object({
  id: z.uuid(),
  revision: z.int(),
  qty: z.int().min(1).max(20),
  note: z.string().trim().max(160),
  choices: z.array(z.int().min(-1)).max(6),
});
export type Line = z.infer<typeof inputLine>;
export type Snapshot = Line & { name: string; options: string[]; unit: number };
export type Status =
  | "PENDING"
  | "QUEUED"
  | "PREPARING"
  | "READY"
  | "FULFILLED"
  | "DECLINED"
  | "CANCELLED";
export type Ticket = {
  id: string;
  number: number;
  label: string | null;
  source: "qr" | "staff";
  table_id: string | null;
  seating: number | null;
  parent: string | null;
  status: Status;
  lines: Snapshot[];
  total: number;
  version: number;
  created: string;
  queued: string | null;
  started: string | null;
  ready: string | null;
  updated: string;
  claimant: string | null;
  cook: string | null;
  waiterName: string | null;
  cookName: string | null;
};
export const labels: Record<Status, string> = {
  PENDING: "Awaiting confirmation",
  QUEUED: "Queued",
  PREPARING: "Preparing",
  READY: "Ready",
  FULFILLED: "Fulfilled",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
};
export const finished = (s: Status) =>
  ["FULFILLED", "DECLINED", "CANCELLED"].includes(s);
export const destination = (o: Ticket) => o.label || "Counter #" + o.number;
export const checkout = z.object({
  key: z.uuid(),
  lines: z.array(inputLine).min(1).max(30),
  mode: z.enum(["qr", "staff"]),
  table: z.uuid().nullable(),
  seating: z.int().nullable(),
  parent: z.uuid().optional(),
});
export const command = z.object({
  action: z.enum([
    "confirm",
    "decline",
    "start",
    "ready",
    "claim",
    "release",
    "serve",
    "cancel",
    "reassign",
  ]),
  version: z.int(),
  reason: z.string().trim().max(180).optional(),
  assignee: z.uuid().optional(),
});
export type Command = z.infer<typeof command>;
export function price(item: Item, l: Line): Snapshot {
  check(
    item && !item.sold && item.state === "published",
    (item?.name || "An item") +
      " is unavailable. Remove it or ask your waiter.",
    409,
  );
  check(
    item.revision === l.revision && item.id === l.id,
    item.name + " changed. Review it again before ordering.",
    409,
  );
  check(l.choices.length === item.groups.length, "Please review your choices.");
  let unit = item.price;
  const options: string[] = [];
  item.groups.forEach((g, i) => {
    const n = l.choices[i];
    if (n === -1 && !g.required) return;
    check(g.choices[n], "Choose " + g.name + ".");
    unit += g.choices[n].price;
    options.push(g.choices[n].name);
  });
  return { ...l, name: item.name, options, unit };
}
export function transition(t: Ticket, user: Staff, cmd: Command) {
  const { action, version, reason } = cmd;
  check(
    t.version === version && !finished(t.status),
    "This ticket has changed. Refresh and retry.",
    409,
  );
  const owner = user.role === "owner",
    floor = owner || user.role === "waiter",
    cook = owner || user.role === "cook";
  const valid: Record<Command["action"], boolean> = {
    confirm: floor && t.status === "PENDING",
    decline: floor && t.status === "PENDING",
    start: cook && t.status === "QUEUED",
    ready: cook && t.status === "PREPARING" && t.cook === user.id,
    claim: floor && t.status === "READY" && !t.claimant,
    release:
      floor &&
      t.status === "READY" &&
      !!t.claimant &&
      (owner || t.claimant === user.id),
    serve: floor && t.status === "READY" && t.claimant === user.id,
    cancel: owner || (floor && t.status === "QUEUED"),
    reassign: owner && t.status === "PREPARING" && !!cmd.assignee,
  };
  check(valid[action], "This action is not available to you.", 403);
  if (["cancel", "decline", "reassign"].includes(action))
    check(reason, "Please enter a reason.");
  const status: Record<Command["action"], Status> = {
    confirm: "QUEUED",
    decline: "DECLINED",
    start: "PREPARING",
    ready: "READY",
    claim: "READY",
    release: "READY",
    serve: "FULFILLED",
    cancel: "CANCELLED",
    reassign: "PREPARING",
  };
  return {
    status: status[action],
    cook:
      action === "start"
        ? user.id
        : action === "reassign"
          ? cmd.assignee
          : t.cook,
    claimant:
      action === "claim" ? user.id : action === "release" ? null : t.claimant,
  };
}
