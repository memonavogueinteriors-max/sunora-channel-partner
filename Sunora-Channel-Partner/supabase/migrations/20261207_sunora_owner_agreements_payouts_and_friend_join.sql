-- Auditable written agreement acceptance and cashback bank transfer records.
alter table public.sunora_owners
 add column if not exists introduced_by_owner_id uuid references public.sunora_owners(id) on delete set null;
create index if not exists sunora_owners_introduced_by_idx on public.sunora_owners(introduced_by_owner_id);

create table if not exists public.sunora_owner_agreements (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.sunora_owners(id) on delete restrict,
 agreement_version text not null,
 agreement_text text not null,
 signer_name text not null,
 signature_text text not null,
 accepted_at timestamptz not null default now(),
 accepted_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 unique(owner_id,agreement_version)
);
create index if not exists sunora_owner_agreements_owner_idx on public.sunora_owner_agreements(owner_id,accepted_at desc);
alter table public.sunora_owner_agreements enable row level security;
drop policy if exists "sunora owner agreements staff read" on public.sunora_owner_agreements;
create policy "sunora owner agreements staff read" on public.sunora_owner_agreements for select to authenticated using (public.is_staff_or_admin());
drop policy if exists "sunora owner agreements admin insert" on public.sunora_owner_agreements;
create policy "sunora owner agreements admin insert" on public.sunora_owner_agreements for insert to authenticated with check (public.current_user_role()='admin');
grant select,insert on public.sunora_owner_agreements to authenticated;

create table if not exists public.sunora_owner_cashback_payouts (
 id uuid primary key default gen_random_uuid(),
 referral_id uuid not null references public.sunora_owner_referrals(id) on delete restrict,
 beneficiary_type text not null check (beneficiary_type in ('owner','friend')),
 amount numeric(14,2) not null check (amount>0),
 currency text not null check (currency in ('AED','USD')),
 bank_transfer_reference text not null,
 paid_at timestamptz not null,
 recipient_name text,
 notes text,
 recorded_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create index if not exists sunora_owner_payout_referral_idx on public.sunora_owner_cashback_payouts(referral_id,beneficiary_type);
alter table public.sunora_owner_cashback_payouts enable row level security;
drop policy if exists "sunora owner payouts staff read" on public.sunora_owner_cashback_payouts;
create policy "sunora owner payouts staff read" on public.sunora_owner_cashback_payouts for select to authenticated using (public.is_staff_or_admin());
drop policy if exists "sunora owner payouts admin insert" on public.sunora_owner_cashback_payouts;
create policy "sunora owner payouts admin insert" on public.sunora_owner_cashback_payouts for insert to authenticated with check (public.current_user_role()='admin');
grant select,insert on public.sunora_owner_cashback_payouts to authenticated;

create or replace function public.sunora_validate_owner_payout()
returns trigger language plpgsql security definer set search_path=public as $$
declare r public.sunora_owner_referrals%rowtype; expected numeric(14,2);
begin
 select * into r from public.sunora_owner_referrals where id=new.referral_id for update;
 if not found then raise exception 'Referral not found.'; end if;
 if new.currency<>r.currency then raise exception 'Payout currency must match referral currency.'; end if;
 if new.beneficiary_type='owner' then
  if not r.invoice_paid_in_full then raise exception 'Owner cashback requires full invoice payment.'; end if;
  expected:=r.owner_cashback_amount;
 else
  if not r.site_completed or not r.friend_cashback_eligible then raise exception 'Friend cashback requires first eligible invoice and completed site.'; end if;
  expected:=r.friend_cashback_amount;
 end if;
 if new.amount<>expected then raise exception 'Payout amount must equal calculated cashback (%).',expected; end if;
 if new.beneficiary_type='owner' and r.owner_cashback_status='paid' then raise exception 'Owner cashback already paid.'; end if;
 if new.beneficiary_type='friend' and r.friend_cashback_status='paid' then raise exception 'Friend cashback already paid.'; end if;
 update public.sunora_owner_referrals set
  owner_cashback_status=case when new.beneficiary_type='owner' then 'paid' else owner_cashback_status end,
  owner_cashback_paid_at=case when new.beneficiary_type='owner' then new.paid_at else owner_cashback_paid_at end,
  friend_cashback_status=case when new.beneficiary_type='friend' then 'paid' else friend_cashback_status end,
  friend_cashback_paid_at=case when new.beneficiary_type='friend' then new.paid_at else friend_cashback_paid_at end
 where id=new.referral_id;
 return new;
end; $$;
drop trigger if exists sunora_owner_payout_validate on public.sunora_owner_cashback_payouts;
create trigger sunora_owner_payout_validate before insert on public.sunora_owner_cashback_payouts for each row execute function public.sunora_validate_owner_payout();
revoke all on function public.sunora_validate_owner_payout() from public,anon,authenticated;
grant execute on function public.sunora_validate_owner_payout() to service_role;