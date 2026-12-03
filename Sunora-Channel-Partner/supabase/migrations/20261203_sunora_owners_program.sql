-- SUNORA Owners programme: separate from Channel Partner commissions.
-- Apply this migration in Supabase SQL Editor after reviewing it.
create table if not exists public.sunora_owner_year_sequences (
  programme_year integer primary key,
  last_number integer not null default 0 check (last_number >= 0)
);

create table if not exists public.sunora_owners (
  id uuid primary key default gen_random_uuid(),
  owner_id text unique,
  full_name text not null,
  email text,
  phone text,
  business_name text,
  business_category text not null check (btrim(business_category) <> ''),
  programme_year integer not null default extract(year from now())::integer,
  panel_count integer not null check (panel_count >= 4),
  panel_list_value_before_discount numeric(14,2) not null default 0 check (panel_list_value_before_discount >= 0),
  owner_discount_rate numeric(5,2) not null default 15 check (owner_discount_rate = 15),
  owner_discount_amount numeric(14,2) generated always as (round(panel_list_value_before_discount * owner_discount_rate / 100,2)) stored,
  owner_panel_price_after_discount numeric(14,2) generated always as (panel_list_value_before_discount - round(panel_list_value_before_discount * owner_discount_rate / 100,2)) stored,
  status text not null default 'invited' check (status in ('invited','active','suspended','withdrawn')),
  agreement_signed_at timestamptz,
  invited_at timestamptz not null default now(),
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (programme_year, business_category),
  check (status <> 'active' or agreement_signed_at is not null)
);

create or replace function public.sunora_assign_owner_id()
returns trigger language plpgsql set search_path = public as $
declare next_num integer;
begin
  if new.owner_id is null then
    insert into public.sunora_owner_year_sequences(programme_year,last_number)
    values (new.programme_year,1)
    on conflict (programme_year) do update
      set last_number = public.sunora_owner_year_sequences.last_number + 1
    returning last_number into next_num;
    new.owner_id := 'SO' || new.programme_year::text || lpad(next_num::text,3,'0');
  end if;
  return new;
end; $$;

drop trigger if exists sunora_owners_assign_id on public.sunora_owners;
create trigger sunora_owners_assign_id before insert on public.sunora_owners
for each row execute function public.sunora_assign_owner_id();

create or replace function public.sunora_enforce_owner_annual_limit()
returns trigger language plpgsql set search_path = public as $$
declare owner_count integer;
begin
  perform pg_advisory_xact_lock(new.programme_year);
  if tg_op = 'INSERT' then
    select count(*) into owner_count from public.sunora_owners where programme_year = new.programme_year;
  else
    select count(*) into owner_count from public.sunora_owners where programme_year = new.programme_year and id <> new.id;
  end if;
  if owner_count >= 25 then
    raise exception 'SUNORA Owners programme limit reached: maximum 25 owners per year.';
  end if;
  return new;
end; $$;

drop trigger if exists sunora_owners_annual_limit on public.sunora_owners;
create trigger sunora_owners_annual_limit before insert or update of programme_year on public.sunora_owners
for each row execute function public.sunora_enforce_owner_annual_limit();

create table if not exists public.sunora_owner_referrals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.sunora_owners(id) on delete restrict,
  friend_name text not null,
  friend_email text,
  friend_phone text,
  constraint sunora_owner_referral_friend_contact check (nullif(btrim(friend_email),'') is not null or nullif(btrim(friend_phone),'') is not null),
  invoice_number text not null unique,
  invoice_date date,
  panel_description text,
  panel_value_before_vat numeric(14,2) not null check (panel_value_before_vat >= 0),
  currency text not null default 'AED' check (currency in ('AED','USD')),
  invoice_paid_in_full boolean not null default false,
  site_completed boolean not null default false,
  owner_cashback_rate numeric(5,2) not null default 15 check (owner_cashback_rate = 15),
  friend_cashback_rate numeric(5,2) not null default 5 check (friend_cashback_rate = 5),
  owner_cashback_amount numeric(14,2) generated always as (round(panel_value_before_vat * owner_cashback_rate / 100,2)) stored,
  friend_cashback_amount numeric(14,2) generated always as (round(panel_value_before_vat * friend_cashback_rate / 100,2)) stored,
  owner_cashback_status text not null default 'not_eligible' check (owner_cashback_status in ('not_eligible','earned','paid')),
  friend_cashback_status text not null default 'not_eligible' check (friend_cashback_status in ('not_eligible','earned','paid')),
  owner_cashback_paid_at timestamptz,
  friend_cashback_paid_at timestamptz,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.sunora_sync_owner_cashback_status()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.owner_id is distinct from old.owner_id then
    if not exists (select 1 from public.sunora_owners where id = new.owner_id and status = 'active') then
      raise exception 'A referral can only be assigned to an active SUNORA Owner.';
    end if;
  end if;
  if tg_op = 'UPDATE' and old.owner_cashback_status = 'paid' and not new.invoice_paid_in_full then
    raise exception 'A paid Owner cashback cannot be reversed; correct the ledger through an audited adjustment.';
  end if;
  if tg_op = 'UPDATE' and old.friend_cashback_status = 'paid' and not new.site_completed then
    raise exception 'A paid Friend cashback cannot be reversed; correct the ledger through an audited adjustment.';
  end if;
  if new.owner_cashback_status = 'paid' and not new.invoice_paid_in_full then
    raise exception 'Owner cashback cannot be marked paid before the invoice is paid in full.';
  end if;
  if new.friend_cashback_status = 'paid' and not new.site_completed then
    raise exception 'Friend cashback cannot be marked paid before site completion.';
  end if;
  if new.owner_cashback_status <> 'paid' then
    new.owner_cashback_status := case when new.invoice_paid_in_full then 'earned' else 'not_eligible' end;
  end if;
  if new.friend_cashback_status <> 'paid' then
    new.friend_cashback_status := case when new.site_completed then 'earned' else 'not_eligible' end;
  end if;
  new.updated_at := now();
  return new;
end; $$;

drop trigger if exists sunora_owner_referral_status_sync on public.sunora_owner_referrals;
create trigger sunora_owner_referral_status_sync before insert or update on public.sunora_owner_referrals
for each row execute function public.sunora_sync_owner_cashback_status();

create index if not exists sunora_owners_year_idx on public.sunora_owners(programme_year);
create unique index if not exists sunora_owners_year_category_ci on public.sunora_owners(programme_year, lower(btrim(business_category)));
create index if not exists sunora_owner_referrals_owner_idx on public.sunora_owner_referrals(owner_id);
create index if not exists sunora_owner_referrals_invoice_idx on public.sunora_owner_referrals(invoice_date);
-- A friend may receive the 5% welcome cashback on their first SUNORA invoice only.
create unique index if not exists sunora_owner_referrals_friend_email_once on public.sunora_owner_referrals(lower(friend_email)) where friend_email is not null and btrim(friend_email) <> '';
create unique index if not exists sunora_owner_referrals_friend_phone_once on public.sunora_owner_referrals(regexp_replace(friend_phone, '[^0-9]', '', 'g')) where friend_phone is not null and regexp_replace(friend_phone, '[^0-9]', '', 'g') <> '';

alter table public.sunora_owners enable row level security;
alter table public.sunora_owner_referrals enable row level security;
alter table public.sunora_owner_year_sequences enable row level security;
revoke all on public.sunora_owner_year_sequences from anon, authenticated;
grant select, insert, update on public.sunora_owner_year_sequences to authenticated;
drop policy if exists "sunora owner sequence admin only" on public.sunora_owner_year_sequences;
create policy "sunora owner sequence admin only" on public.sunora_owner_year_sequences for all to authenticated
using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

drop policy if exists "sunora owners staff read" on public.sunora_owners;
create policy "sunora owners staff read" on public.sunora_owners for select to authenticated
using (public.is_staff_or_admin());
drop policy if exists "sunora owners admin insert" on public.sunora_owners;
create policy "sunora owners admin insert" on public.sunora_owners for insert to authenticated
with check (public.current_user_role() = 'admin');
drop policy if exists "sunora owners admin update" on public.sunora_owners;
create policy "sunora owners admin update" on public.sunora_owners for update to authenticated
using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

drop policy if exists "sunora owner referrals staff read" on public.sunora_owner_referrals;
create policy "sunora owner referrals staff read" on public.sunora_owner_referrals for select to authenticated
using (public.is_staff_or_admin());
drop policy if exists "sunora owner referrals admin insert" on public.sunora_owner_referrals;
create policy "sunora owner referrals admin insert" on public.sunora_owner_referrals for insert to authenticated
with check (public.current_user_role() = 'admin');
drop policy if exists "sunora owner referrals admin update" on public.sunora_owner_referrals;
create policy "sunora owner referrals admin update" on public.sunora_owner_referrals for update to authenticated
using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

grant select, insert, update on public.sunora_owners, public.sunora_owner_referrals to authenticated;
