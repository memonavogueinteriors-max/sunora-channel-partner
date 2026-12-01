-- Automatic invoice number generator for staff/admin invoice entry.
-- Generates monotonically increasing SUN-INV-#### identifiers and keeps manual invoice entry out of the UI.
create sequence if not exists public.sunora_invoice_number_seq start with 1001 increment by 1;

create or replace function public.sunora_next_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_staff_or_admin() then
    raise exception 'Only authenticated staff/admin can generate invoice numbers';
  end if;
  return 'SUN-INV-' || nextval('public.sunora_invoice_number_seq')::text;
end;
$$;

revoke all on function public.sunora_next_invoice_number() from public, anon;
grant execute on function public.sunora_next_invoice_number() to authenticated;
