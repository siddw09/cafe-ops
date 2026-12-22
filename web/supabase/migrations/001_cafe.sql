create schema if not exists cafe;
revoke all on schema cafe from public;
create table if not exists cafe.settings (id int primary key check(id=1), data jsonb not null);
create table if not exists cafe.staff (
 id uuid primary key default gen_random_uuid(), email text unique not null, name text not null,
 role text not null check (role in ('owner','waiter','cook')), active boolean not null default true
);
create table if not exists cafe.sessions (
 digest text primary key, staff uuid references cafe.staff, expires timestamptz not null,
 table_id uuid, seating int
);
create index if not exists session_expiry on cafe.sessions(expires);
create table if not exists cafe.tables (
 id uuid primary key default gen_random_uuid(), label text unique not null, enabled boolean not null default true,
 code text unique not null default gen_random_uuid()::text, seating int not null default 1
);
create table if not exists cafe.categories (name text primary key, position int not null);
create table if not exists cafe.items (
 id uuid primary key default gen_random_uuid(), category text not null references cafe.categories(name),
 details jsonb not null, revision int not null default 1, created timestamptz not null default now()
);
create table if not exists cafe.orders (
 id uuid primary key default gen_random_uuid(), number int generated always as identity unique,
 actor text not null, request_key uuid not null, fingerprint text not null,
 source text not null check(source in ('qr','staff')), table_id uuid references cafe.tables,
 label text, seating int, parent uuid references cafe.orders, lines jsonb not null, total int not null check(total>=0),
 status text not null check(status in ('PENDING','QUEUED','PREPARING','READY','FULFILLED','DECLINED','CANCELLED')),
 version int not null default 1, cook uuid references cafe.staff, claimant uuid references cafe.staff,
 created timestamptz not null default now(), updated timestamptz not null default now(), queued timestamptz, started timestamptz, ready timestamptz,
 unique(actor,request_key), check ((table_id is null)=(label is null)),check (source='staff' or table_id is not null)
);
create index if not exists order_status_time on cafe.orders(status,created);
create index if not exists order_table on cafe.orders(table_id,seating);
create table if not exists cafe.events (
 id bigint generated always as identity primary key, ticket uuid references cafe.orders, actor text not null,
 action text not null, before text, after text not null, reason text, created timestamptz not null default now()
);
create index if not exists event_history on cafe.events(ticket,created);
create table if not exists cafe.limits (key text primary key, attempts int not null, expires timestamptz not null);
