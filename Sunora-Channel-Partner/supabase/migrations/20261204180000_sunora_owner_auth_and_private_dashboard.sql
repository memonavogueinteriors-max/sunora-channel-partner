-- Link each accepted SUNORA Owner to a dedicated Supabase Auth identity.
alter table public.sunora_owners
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;

create index if not exists sunora_owners_auth_user_id_idx
  on public.sunora_owners(auth_user_id);

-- Owners can read only their own Owner record.
create policy "sunora owners read own record"
  on public.sunora_owners for select to authenticated
  using (auth_user_id = (select auth.uid()));

-- Owners can read only referrals they personally introduced.
create policy "sunora owner referrals read own"
  on public.sunora_owner_referrals for select to authenticated
  using (exists (
    select 1 from public.sunora_owners o
    where o.id = sunora_owner_referrals.owner_id
      and o.auth_user_id = (select auth.uid())
  ));

-- Owners can read only their own programme benefit fulfilment.
create policy "sunora owner benefits read own"
  on public.sunora_owner_benefits for select to authenticated
  using (exists (
    select 1 from public.sunora_owners o
    where o.id = sunora_owner_benefits.owner_id
      and o.auth_user_id = (select auth.uid())
  ));

-- Owners can read only their own Owner cashback transfers, never Friend payouts.
create policy "sunora owner payouts read own"
  on public.sunora_owner_cashback_payouts for select to authenticated
  using (exists (
    select 1
    from public.sunora_owner_referrals r
    join public.sunora_owners o on o.id = r.owner_id
    where r.id = sunora_owner_cashback_payouts.referral_id
      and o.auth_user_id = (select auth.uid())
      and sunora_owner_cashback_payouts.beneficiary_type = 'owner'
  ));
