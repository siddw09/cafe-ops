# Café website and order management

Build one Next.js application in TypeScript with a public storefront and three staff views. The owner publishes a menu once. Customers and waiters order from that menu. The kitchen and floor team work from the same order, so a cook marking it ready tells a waiter exactly where to take it.

**First milestone** — Publish one oat latte, order two for table 6, prepare them on a kitchen tablet and have one waiter serve them. Repeat with a counter pickup. Get this working across real devices before adding reports or polishing the full catalogue.

[Screens](#screens) · [Order flow](#order-flow) · [Architecture](#architecture) · [Database](#database) · [Build checklist](#build-checklist) · [Launch tests](#launch-tests)

## Scope

| Decision | First release |
| --- | --- |
| Customer ordering | Browse from any device. Scan a table QR code to order without an account. |
| QR confirmation | A waiter checks the order at the table and confirms it in one tap. Until then the kitchen cannot start it. |
| Waiter ordering | Enter an order for a table or create a numbered counter pickup. |
| Fulfilment | Serve the table or hand the order over at the counter. No delivery dispatch. |
| Operating assumptions | One café, one local time zone and currency, final prices displayed on the menu, one kitchen queue. A ticket leaves the kitchen together. |
| Payment assumption | The café uses its existing till. Staff can see the order total and number for reconciliation. Serving a ticket says nothing about whether it was paid. |

If coffee and food must routinely go out at different times, decide this before building the kitchen board. Give each line a station and readiness state, then allow a waiter to collect ready lines independently. Otherwise use the simpler whole-ticket workflow below.

## Screens

### Customer website

| Route | What the customer sees and can do |
| --- | --- |
| `/` | Café name, real hero photo, short description, today's hours, **View menu** and **Get directions**. Follow with featured items, a short story, a small gallery, address, weekly hours, call link and social links. |
| `/menu` | Browse by category, search by name and filter by dietary tags. Show photo, description, price, options, ingredient or allergen information supplied by the owner and a clear sold-out state. Explain how to order at the café. |
| `/t/[code]` | Validate the printed code, establish the table context and open the same menu with a persistent **Table 6** label. Customers can choose sizes, add extras, adjust quantity and add short preparation notes. |
| `/cart` | Review the destination, line prices, options, quantities and total. Edit items, remove them or submit once. Preserve the cart if the network drops. |
| `/orders/[id]` | Show a private receipt with the ticket number, destination, items, total and live progress. Tell the guest what to do if staff decline or cancel the order. |

**Design direction** — Use warm neutral backgrounds, a dark coffee tone, one accent colour and a distinctive heading font on the homepage. Prioritise food photography and readable prices. On mobile keep category navigation and the cart total in reach. Opening a QR link skips the marketing page. A missing photo should never hide a menu item.

**Content to collect** — Logo, café name, hero and item photos with usage rights, story, address and map link, phone, holiday hours, actual menu with prices and add-ons, dietary information and a numbered table list. Use sample content only in development.

### Owner panel

Use a separate navigation layout under `/admin`. The owner can also open the kitchen and service views to cover a shift.

| Route | Owner tasks |
| --- | --- |
| `/admin` | See open orders, ready orders waiting for pickup, sold-out items and a link to pause new orders. |
| `/admin/menu` | Create and reorder categories. Create, preview, publish, edit and archive dishes. Set photos, descriptions, final prices, tags, required choices, optional extras, featured status and availability. |
| `/admin/site` | Edit homepage content, gallery, location, contact information, opening hours and date exceptions. Keep opening hours and the ordering switch separate. |
| `/admin/tables` | Name tables, generate printable QR cards with visible table labels, test links and disable or rotate a lost code. |
| `/admin/staff` | Invite staff, assign cook or waiter access, disable accounts and review who changed an order. |
| `/admin/orders` | Search by date, number, table, source and status. Inspect the history, cancel with a reason or release a stuck assignment. Show counts, most ordered items and fulfilled order value for the café's local day. |

**Publishing rule** — New items start as drafts. Preview the customer card before publishing. Saving edits to a published item updates the live menu after confirmation. The homepage reads featured items from that same catalogue. Sold-out items remain visible but unorderable. Archived items disappear from new orders and remain on historical receipts.

### Kitchen and waiter panels

| View | Layout and actions |
| --- | --- |
| `/kitchen` | Tablet layout with **Queued**, **Preparing** and **Ready** columns. Oldest first in each column. Each ticket shows its number, destination, elapsed time, assigned cook, quantities, modifiers and prominent notes. Use large **Start preparing** and **Mark ready** buttons. A cook can mark an item sold out without changing its price. |
| `/service` | Phone layout with **Needs confirmation**, **Ready to serve**, **Mine** and all active tickets. Group or filter by destination. Let one waiter claim a ticket, then show **Served at table 6** or **Handed over at counter**. Show who claimed it to everyone else. |
| `/service/new` | Pick a table or counter first. Show that destination's active orders before opening the shared menu and cart. Use the ticket number as the pickup number for counter orders. A waiter can add another round as a separate linked ticket. |

Include **Clear table** on the waiter's table view when guests leave. List any unconfirmed requests this will close. Block clearing while there are unfinished kitchen tickets.

Use words and icons alongside colour. Keep tickets legible at a distance. Show a visible connection indicator, a last-sync time and optional sound alerts with a mute control. Staff should never have to open the admin panel to complete normal service.

## Order flow

**Example** — A guest scans the code at table 6 and requests two oat lattes. The guest sees “Waiting for a waiter to confirm”. A waiter checks the request with the guest and taps **Confirm**. Ticket #42 appears once in the kitchen. The cook starts it and marks it ready. A waiter claims #42, takes both drinks to table 6 and records service. A staff-entered counter order starts directly in **Queued** and ends with counter handover.

| Current state | Who acts | Action and next state |
| --- | --- | --- |
| New QR submission | Guest | Submit → `PENDING`. Show in the waiter inbox, the owner's order list and the guest receipt. Keep it off the kitchen board. |
| `PENDING` | Waiter at the table | One tap to confirm → `QUEUED`. Decline with a reason → `DECLINED`. Flag ageing requests. Never auto-confirm. |
| New waiter entry | Waiter | Send to kitchen → `QUEUED`. Skip the confirmation inbox. |
| `QUEUED` | Cook | Start preparing → `PREPARING`. Assign the cook and start the preparation timer. |
| `PREPARING` | Assigned cook | Mark the whole ticket ready → `READY`. Alert the waiter team. |
| `READY` | Waiter | Claim → stay `READY` with the waiter's name. Release → return to the unclaimed list. |
| Claimed `READY` | Claiming waiter | Mark served or handed over → `FULFILLED`. Remove from active boards and keep the receipt. |
| Active order | Waiter while queued, owner at any active stage | Cancel with a reason → `CANCELLED`. Notify affected screens immediately, especially a cook already working. |

**Unanswered requests.** As a starting rule, highlight a request after two minutes and tell the guest they can ask a waiter for help. Expire unconfirmed requests after ten minutes or when staff clear the table, whichever comes first. Record `DECLINED` with the expiry reason, show the guest how to reorder and block late confirmations. Check the deadline on the server even if the scheduled cleanup is delayed. Adjust the times after the pilot.

**Corrections and shift changes.** The owner can cover any role or reassign a preparing ticket to another cook without resetting its timer. Log each change. Fulfilled, declined and cancelled orders are final. Correct an active order by cancelling it and linking a replacement. For an extra round, keep the original order and create another ticket. Show a guest-safe explanation separately from internal notes.

### Order API and failure handling

| Endpoint | Contract |
| --- | --- |
| `POST /api/orders` | Accept item IDs, quantities, option IDs, notes, displayed menu revisions and a retry key. Staff also supply a destination. Derive QR table, source and actor on the server. Return ticket number, receipt ID, total and status. |
| `GET /api/orders/[id]` | Return a guest-safe receipt to its originating browser or the permitted details to authenticated staff. |
| `GET /api/staff/orders` | Return just the active rows and fields allowed for the current role. Include the version used for staff actions. |
| `POST /api/staff/orders/[id]/actions` | Accept a named action, expected version and reason where needed. Derive the next state from the table above. Reject arbitrary status writes. |
| `POST /api/staff/tables/[id]/clear` | Waiter or owner closes the current seating. Check the expected seating version and unfinished tickets, decline pending requests and increment the version in one transaction. |

1. **Checkout.** Look up a previous successful submission for the same key and payload first. For a new request, check opening hours, ordering switch, valid table, published items, availability, options and quantities. Calculate prices on the server. If terms changed, return the differences for review, keep the cart and ask the customer to resubmit.
2. **Create once.** Commit the submission key, order, price snapshots, lines and first event in one transaction. A timeout retries the same key. Concurrent matching requests must return one order. Reject a reused key with different contents. Two independent diners at one table may legitimately order the same thing.
3. **Confirm safely.** Check availability again at waiter confirmation. Honour the submitted price. If an item sold out, block confirmation, explain it at the table and decline or replace with consent. Pausing intake stops new submissions while existing orders can finish.
4. **Handle competing taps.** Check role, version, current state and assignment in the database update. Increment the version and append an event in the same transaction. A losing request gets a conflict response and refreshes the ticket. See [PostgreSQL concurrent updates](https://www.postgresql.org/docs/current/transaction-iso.html).
5. **Recover from outages.** Show a stale or offline banner, keep unsent carts, disable staff changes while disconnected and refresh before enabling controls. If service moves to paper, reconcile outstanding numbers before re-entering any orders.

## Architecture

**Recommended stack** — Next.js App Router with strict TypeScript, Tailwind CSS, Zod for request validation and Supabase for hosted PostgreSQL, staff Auth, photo Storage and Realtime. Deploy one Next.js project to Vercel. Keep separate development, staging and production data. Pin compatible stable versions and commit the lockfile when starting the build.

| Layer | Responsibility |
| --- | --- |
| Next.js Server Components | Render the landing page and published menu with metadata, responsive images and local business details. Refresh both pages when featured content, prices or availability change. |
| Client Components | Handle the cart, option selectors, kitchen board, waiter controls and live status. Share the same item picker and cart maths between customer and staff. |
| Route Handlers | Expose named order commands and scoped reads. Use Server Actions for the owner's forms. Both call the same server-only business logic. |
| PostgreSQL | Keep orders, prices and roles authoritative. Use a pooled, least-privilege database connection from the server for transactions. Keep internal tables in a private schema. |
| Live updates | Send a small change signal on a private staff channel after a successful transaction. Each device reloads its authorised view. Guest receipts fetch only their own status every five seconds while active. |

Start with polling for the first end-to-end test. When adding [Supabase Realtime Broadcast](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes), restrict subscriptions to active staff and keep polling as a fallback. Refetch on reconnect, tab focus and periodic reconciliation. Never rely on receiving every event. Avoid shared caching of orders, staff pages and receipts.

### Access and privacy

- Give each employee an individual login at `/login`. Verify identity on the server, load the current active role and check the requested operation on every protected read and write. Enforce this even for direct requests. See [Next.js authentication and authorization](https://nextjs.org/docs/app/guides/authentication) and [Supabase server-side authentication](https://supabase.com/docs/guides/auth/server-side/nextjs).
- Keep database credentials on the server. For anything exposed through Supabase APIs, limit grants and apply [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security). Allow only the owner to upload menu photos. Validate type and size.
- A QR code identifies a table. It grants no access to its order history. Use an opaque, revocable code and a short-lived table context. Clear this context for all devices when the waiter clears the table. Use a separate random browser session in a secure HTTP-only cookie for receipt ownership. It can own multiple rounds. Verify ownership on every receipt read. A ticket number alone cannot unlock a receipt.
- Rate-limit guest submissions per table and session, cap quantities and note length, check request origin on browser writes and exclude session secrets, QR tokens and free-text notes from logs. Disable staff access promptly when a role is revoked.

### Suggested project layout

Keep this document in `cafe-ops/`. When starting development, scaffold the application under `cafe-ops/web/`.

```text
web/
  src/app/
    (public)/      Home, menu, table links, cart and private receipts
    (staff)/       Login, admin, kitchen and service layouts
    api/           Order submission, scoped reads and staff actions
  src/features/
    menu/          Item editor, menu cards and modifier chooser
    orders/        Cart, status labels, ticket components and validation
  src/server/      Identity, role checks, pricing, order transitions and queries
  supabase/        SQL migrations, access policies and sample data
  tests/           Unit, database integration and Playwright scenarios
```

## Database

| Records | Important fields and rules |
| --- | --- |
| `cafe_settings`, `opening_hours` | Branding, gallery, contact details, local time zone, currency, hours, exceptions and ordering switch. |
| `staff_profiles` | Auth user ID, display name, role and active flag. Prevent disabling the last owner. |
| `cafe_tables` | Unique label, revocable QR token digest, enabled flag and seating version. Increment the version when clearing the table to invalidate older contexts. Rotate the token to invalidate the printed link itself. |
| `categories`, `menu_items` | Category, name, description, photo path, tags, allergen text, base price, sort order, published state, featured flag, sold-out flag and revision. |
| `option_groups`, `options` | Parent item, selection limits, option name, price adjustment and availability. Example groups include size and milk choice. |
| `guest_sessions` | Session token digest and expiry. A session can own several receipts. Changing tables must never silently move a cart to another table. |
| `orders` | ID, unique display number, source, destination, table ID with label and seating version or counter number, guest session or waiter ID, status, confirmation deadline, cook, claiming waiter, total, currency, version, timestamps and optional parent order. |
| `order_items` | Order ID, menu item ID, quantity, notes and frozen copies of the item name, chosen options, unit price and line total. |
| `order_events` | Append-only order ID, action, old and new status, actor, timestamp and cancellation or override reason. Include claims and releases. |
| `submission_keys` | Unique pair of submitter and request key, payload fingerprint and resulting order ID. Retrying a checkout returns its first result. |

Store money as integers in the currency's smallest unit. Require exactly one destination per order. Index active orders by status and queue time, receipts by guest session, and events by order and time. Store timestamps in UTC and calculate the reporting day in the café's time zone.

## Build checklist

Work in order. Finish each stage with the demonstration in the right column. Stages 1–4 deliver the first working service trial.

| Stage | Tasks | Demonstration |
| --- | --- | --- |
| 1 · Foundation | Scaffold Next.js with TypeScript, App Router, Tailwind and ESLint. Set up migrations, test users, a sample café, table 6, one latte and oat milk. Add staff login and role checks. | Owner, cook and waiter reach their own screens. A guest cannot read the staff queue. |
| 2 · Publish one item | Build a basic owner editor, homepage, featured item, menu and availability switch. | Publishing the latte updates both public pages. A draft stays private. |
| 3 · Take an order | Add one printable QR, table validation, cart, transaction, receipt and waiter inbox. Reuse checkout for staff entry. | The QR request waits for a tap. A waiter can also send a counter ticket directly. |
| 4 · Complete service | Add the kitchen columns, waiter claim and handoff, polling, cancellations and audit trail. | Run both paths on a phone and a kitchen tablet. Refresh midway without losing either order. |
| 5 · Complete the website and admin | Finish menu options, search, filters, photos, gallery, hours, table management, staff invites and order reporting. Add mobile, keyboard and screen reader checks. | The owner can run a full menu change and invite a new waiter without a developer. |
| 6 · Prepare for a shift | Add live staff alerts, fallback sync, offline warnings, error monitoring and automated tests. Set up staging, backups and a tested restore process. | A simulated rush passes the launch tests. Staff can recover after a network outage. |

### First development session

- [ ] Confirm the café's currency, time zone, prices, payment routine and whether drinks leave separately.
- [ ] Create the `web/` project, enable strict TypeScript, document environment variables without secrets and add lint, type-check, test and build checks.
- [ ] Write the first migration and repeatable seed. Include an owner, a cook, two waiters and table 6 to test simultaneous actions.
- [ ] Write tests for permitted order transitions and price calculation before building the boards.
- [ ] Build the smallest menu editor and render its published latte on both `/` and `/menu`.

## Launch tests

Use unit tests for totals, hours and transitions, database integration tests for permissions and concurrent writes, and Playwright with separate browser sessions for the full journeys.

- [ ] **QR order.** Two oat lattes at table 6 appear in the waiter inbox. Before confirmation the kitchen has zero tickets. Two waiters confirming simultaneously produce exactly one queued order. A declined request never reaches the cook.
- [ ] **Staff order.** A waiter enters one table order and one counter order. Both skip confirmation. Only the counter ticket shows a pickup number and the counter handover action.
- [ ] **Handoff.** Two cooks try to start a ticket and two waiters try to claim it. One of each succeeds. A different waiter cannot complete it until released or reassigned.
- [ ] **Shift change.** Reassign a preparing ticket. The timer continues and the original cook can no longer complete it. Clear a table with an unanswered request and verify that a stale confirmation fails.
- [ ] **Menu changes.** Sell out an item with an open cart, then with a pending request. Neither reaches preparation unchecked. Change a price after acceptance and verify the historical total stays the same.
- [ ] **Privacy.** Order another round from the same phone and reopen both receipts. Scan the same code on another phone. The second guest cannot retrieve either receipt. A rotated code, disabled employee or direct unauthorised action fails.
- [ ] **Recovery.** Disconnect after submitting and retry with the same key. Reconnect the kitchen after missing an update. Verify one ticket, correct status and no duplicate service.
- [ ] **Shift close.** Pause intake, finish existing work, cancel an in-progress ticket with a reason and verify the kitchen warning. Compare fulfilled totals with the till separately.
- [ ] **On site.** Test actual printed codes at every table, legibility under kitchen lighting, sound muted, slow Wi-Fi, contrast, touch targets and keyboard navigation. Pilot a few tables before opening the rest.

## After the pilot

Review how long guests wait for confirmation, how long preparation takes and how long ready tickets wait for collection. Use those results to decide whether to prioritise waiter alerts, separate barista and food queues, or a better pickup display. Consider till integration, online payment, inventory, loyalty and multiple locations only as later projects. Keep delivery outside this release.
