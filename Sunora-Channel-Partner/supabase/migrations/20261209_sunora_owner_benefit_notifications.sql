-- Audit trail for real Owner benefit emails (events, early product access, light-plan).
create table if not exists public.sunora_owner_benefit_notifications (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.sunora_owners(id) on delete restrict,
 notification_type text not null check (notification_type in ('priority_event','early_product_access','light_plan')),
 subject text not null,
 message text not null,
 sent_to text not null,
 provider_message_id text,
 sent_at timestamptz not null default now(),
 sent_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create index if not exists sunora_owner_benefit_notifications_owner_idx on public.sunora_owner_benefit_notifications(owner_id,sent_at desc);
alter table public.sunora_owner_benefit_notifications enable row level security;
drop policy if exists "sunora owner benefit notifications staff read" on public.sunora_owner_benefit_notifications;
create policy "sunora owner benefit notifications staff read" on public.sunora_owner_benefit_notifications for select to authenticated using (public.is_staff_or_admin());
grant select on public.sunora_owner_benefit_notifications to authenticated;
revoke all on public.sunora_owner_benefit_notifications from anon;
