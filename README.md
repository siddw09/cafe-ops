# Daybreak Café

A single-location café website and order management app built with Next.js App Router, strict TypeScript and PostgreSQL. The same menu serves the public website, table QR codes and waiter entry. Guests pay at the café's existing till.

## Run locally

Use Node 24 LTS and npm under a regular user account.

```sh
cd web
npm ci
npm run dev
```

Open the address Next prints, normally [127.0.0.1:3000](http://127.0.0.1:3000). To choose a port, use `npm run dev -- -p 3100`. The first run starts a loopback-only PostgreSQL instance on port 55441 and seeds the café. It stores data under `web/.local/dev`. Keep this directory private. Stop the server with Ctrl+C.

For demo mode, leave `DATABASE_URL` unset. **Demo accounts have no password.** Keep this app on loopback. Avoid exposing the development server through tunnels or a shared network. The local QR codes work on the local machine. Real table cards require a deployed HTTPS address reachable by customers.

## Try a shift

1. In one browser, open `/login` and choose **Mira · owner**. Open **Menu** to publish an item, or **Tables** to test a QR link. **Website** controls opening hours and the two homepage photographs. The sample café uses Indian rupees and Pune time, 7 AM to 10 PM. Outside those hours, add a special date for today and save it to test orders.
2. Use **Try guest ordering at Table 6** on `/login`, or open **Test Table 6** from the owner panel. Add two oat lattes, review the cart and request the order. Keep the receipt open. A normal visitor can build a cart before scanning.
3. Open `/login` in **separate browser profiles** for Asha (waiter) and Ravi (cook). Tabs in one profile share the same staff session. Alternatively use the owner account to switch between Service and Kitchen.
4. Asha verifies the request at the table and taps **Confirm**. Ravi starts preparation and marks it ready. Asha claims the ticket and marks it served. Watch the guest receipt update.
5. For counter service choose **New order → Counter pickup**. This bypasses confirmation. Give the guest the ticket number and mark it handed over at pickup.

| Path | Purpose |
| --- | --- |
| `/`, `/menu`, `/cart` | Homepage, menu with dietary filters and a persistent cart |
| `/t/[code]`, `/orders/[id]` | Table context and browser-owned receipt |
| `/admin` | Live overview, ordering switch and availability |
| `/admin/menu`, `/admin/site` | Categories, items, option groups, photos, branding and hours |
| `/admin/tables`, `/admin/staff` | Printable cards, QR rotation and team access |
| `/admin/orders` | Daily totals, audit trail, cancellation and reassignment |
| `/kitchen`, `/service`, `/service/new` | Preparation, waiter handoff and direct entry |

## Verification

Run from `web/`.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts a separate local café on port 3110 with PostgreSQL on 55442 and an isolated test data directory. Set `CHROME_PATH` to use an installed Chromium executable. The tests exercise the guest, waiter, kitchen and owner screens, including concurrent claims and duplicate submissions. Run the build without a database. Running the production server requires a configured database and authentication.

## Connect a hosted environment

Use a fresh staging project first. The application uses Supabase Auth and Storage with server-only PostgreSQL queries. It doesn't require a public Data API for the `cafe` schema.

1. Create a Supabase project, a verified owner with email and password, and a private storage bucket named `cafe-photos`. Disable public signup. Set the Auth site URL to the deployed origin. In the invitation email template, set the link to `{{ .SiteURL }}/welcome#token={{ .TokenHash }}`. The invite page verifies the token and asks for a password. See [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates).
2. Copy `web/.env.example` to `web/.env.local`, uncomment the relevant entries and supply values. Keep credentials out of Git. Use a TLS PostgreSQL URL, the verified owner's email, Supabase project URL, publishable key and secret key. Set `APP_ORIGIN` to the canonical HTTPS origin without a trailing slash. Only run migrations with a database role that can create the private schema. Restrict runtime access to the application schema, its tables and sequences.
3. Run `npm run db:setup` in `web` for each environment, including after pulling new migrations. Setup applies the idempotent SQL files and registers the configured owner. Hosted setup starts with ordering paused, sample website text and empty menu and tables. Replace all sample content before service. The owner email should match the original verified account on subsequent runs.
4. Set the hosting root to `web`, configure the runtime environment and deploy the Next.js build. Use `npm start` for a self-hosted production server. Test sign-in, invitations, uploads, receipt isolation, ordering and actual printed cards on staging first.
5. Optionally set `DIRECT_DATABASE_URL` to a **session-capable** PostgreSQL connection with capacity for one listener per open staff board. PostgreSQL notifications contain no order data. Staff browsers receive a server-sent refresh signal and fetch authorised data again. Without a direct connection, boards poll every three seconds. Receipts poll every five seconds. Turn on sound from the board when needed.
6. Verify backups and a restore, error monitoring, connection limits and a paper fallback before a live pilot. Use the [launch checks](PLAN.md#launch-tests) for physical testing.

## Scope

One kitchen prepares whole tickets. Payment capture, tax invoices, delivery dispatch and stock tracking are outside this release. Order value is the total on fulfilled tickets placed on a given local date. Confirm revenue separately at the till. Staff sessions last 12 hours, guest receipt access lasts 24 hours, and a scan enables table ordering for two hours or until the table is cleared. Unconfirmed requests expire after ten minutes, checked when the queue or receipt refreshes and before transitions.

See the [original plan](PLAN.md) and [sample photography prompts](PHOTOGRAPHY.md). The local version uses PostgreSQL notifications and browser event streams in place of the proposed Supabase Broadcast transport. Option groups, ordered item snapshots and scheduling details are stored as validated JSON in PostgreSQL. Ticket history is append-only through the application.
