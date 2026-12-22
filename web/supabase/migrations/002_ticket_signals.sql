-- Only a wake-up signal crosses the channel. Ticket data stays behind the API.
create or replace function cafe.signal_ticket() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_notify('cafe_ticket_changed','');
  return null;
end;
$$;
create or replace trigger cafe_ticket_change after insert or update on cafe.orders
for each row execute function cafe.signal_ticket();
