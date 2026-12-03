-- Operational fulfilment tracker for the non-cash benefits promised to each SUNORA Owner.
create table if not exists public.sunora_owner_benefits (
  owner_id uuid primary key references public.sunora_owners(id) on delete cascade,
  light_plan_status text not null default 'pending' check (light_plan_status in ('pending','scheduled','completed')),
  light_plan_scheduled_at timestamptz,
  website_listing_status text not null default 'pending' check (website_listing_status in ('pending','published')),
  website_listing_url text,
  experience_wall_status text not null default 'pending' check (experience_wall_status in ('pending','installed')),
  pink_diamond_status text not null default 'active' check (pink_diamond_status in ('active','suspended')),
  priority_events_status text not null default 'pending' check (priority_events_status in ('pending','invited')),
  priority_events_last_invited_at timestamptz,
  early_product_access_enabled boolean not null default true,
  support_notes text,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sunora_owner_benefits_website_idx on public.sunora_owner_benefits(website_listing_status);
create index if not exists sunora_owner_benefits_light_plan_idx on public.sunora_owner_benefits(light_plan_status);
create or replace function public.sunora_create_owner_benefit_record()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.sunora_owner_benefits(owner_id) values(new.id) on conflict(owner_id) do nothing;
  return new;
end; $$;
drop trigger if exists sunora_owner_benefits_create on public.sunora_owners;
create trigger sunora_owner_benefits_create after insert on public.sunora_owners
for each row execute function public.sunora_create_owner_benefit_record();
insert into public.sunora_owner_benefits(owner_id)
select id from public.sunora_owners on conflict(owner_id) do nothing;
create or replace function public.sunora_touch_owner_benefits()
returns trigger language plpgsql set search_path=public as $$
begin new.updated_at:=now(); return new; end; $$;
drop trigger if exists sunora_owner_benefits_touch on public.sunora_owner_benefits;
create trigger sunora_owner_benefits_touch before update on public.sunora_owner_benefits
for each row execute function public.sunora_touch_owner_benefits();
alter table public.sunora_owner_benefits enable row level security;
drop policy if exists "sunora owner benefits staff read" on public.sunora_owner_benefits;
create policy "sunora owner benefits staff read" on public.sunora_owner_benefits for select to authenticated
using (public.is_staff_or_admin());
drop policy if exists "sunora owner benefits admin insert" on public.sunora_owner_benefits;
create policy "sunora owner benefits admin insert" on public.sunora_owner_benefits for insert to authenticated
with check (public.current_user_role()='admin');
drop policy if exists "sunora owner benefits admin update" on public.sunora_owner_benefits;
create policy "sunora owner benefits admin update" on public.sunora_owner_benefits for update to authenticated
using (public.current_user_role()='admin') with check (public.current_user_role()='admin');
grant select, insert, update on public.sunora_owner_benefits to authenticated;
revoke all on function public.sunora_create_owner_benefit_record() from public, anon, authenticated;
grant execute on function public.sunora_create_owner_benefit_record() to service_role;
