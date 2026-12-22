import { z } from "zod";
const title = z.string().trim().min(1).max(70);
const money = z.number().int().min(0).max(500000);
const image = z
  .string()
  .regex(/^\/images\/[\w-]+\.webp$|^\/api\/photos\/[\w-]+$|^$/);
const group = z.object({
  name: title,
  required: z.boolean(),
  choices: z
    .array(z.object({ name: title, price: money }))
    .min(1)
    .max(16),
});
export const product = z.object({
  name: title,
  description: z.string().max(300),
  photo: image,
  price: money,
  tags: z.array(title).max(10),
  allergens: z.string().max(180),
  groups: z.array(group).max(6),
  featured: z.boolean(),
  sold: z.boolean(),
  state: z.enum(["draft", "published", "archived"]),
});
export type Product = z.infer<typeof product>;
export type Item = Product & { id: string; revision: number; category: string };
const hours = z
  .string()
  .regex(/^((?:[01]\d|2[0-3]):[0-5]\d-(?:[01]\d|2[0-3]):[0-5]\d|Closed)$/);
export const setting = z.object({
  name: title,
  address: title,
  location: title,
  tagline: title,
  headline: title,
  description: z.string().max(180),
  story: z.string().max(900),
  phone: z.string().regex(/^[+\d ()-]{0,24}$/),
  instagram: z.string().regex(/^[\w.]{0,30}$/),
  hours: z.array(hours).length(7),
  exceptions: z.record(z.iso.date(), hours),
  ordering: z.boolean(),
  hero: image,
  interior: image,
});
export type Site = z.infer<typeof setting>;
export type Staff = {
  id: string;
  name: string;
  role: "owner" | "waiter" | "cook";
};
export type Table = {
  id: string;
  label: string;
  enabled: boolean;
  seating: number;
};
export type Context = { staff: Staff | null; table: Table | null };
export const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const rupees = (p: number) =>
  "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function today(site: Pick<Site,"hours"|"exceptions">, now = new Date()) {
  const date = new Date(now.getTime() + 330 * 60000);
  const iso = date.toISOString(),
    key = iso.slice(0, 10),
    time = iso.slice(11, 16);
  const hours = site.exceptions[key] ?? site.hours[date.getUTCDay()];
  const [a, b] = hours.split("-");
  return { hours, open: hours !== "Closed" && a <= time && time < b, key };
}
export function clock(s: string) {
  const h = Number(s.slice(0, 2));
  return (
    (h % 12 || 12) +
    (s.slice(3) === "00" ? "" : s.slice(2)) +
    (h < 12 ? " AM" : " PM")
  );
}
export const schedule = (s: string) =>
  s === "Closed" ? s : s.split("-").map(clock).join(" – ");
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function check(
  condition: unknown,
  message: string,
  status = 400,
): asserts condition {
  if (!condition) throw new Problem(message, status);
}

export const maps = (site: { address: string }) =>
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent(site.address);
