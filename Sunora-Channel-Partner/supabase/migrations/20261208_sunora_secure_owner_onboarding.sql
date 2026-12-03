-- SUNORA Owners secure invitation acceptance and minimum-purchase activation gate.
create table if not exists public.sunora_owner_invitation_tokens (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.sunora_owners(id) on delete cascade,
 token_hash text not null unique,
 expires_at timestamptz not null,
 used_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists sunora_owner_invitation_tokens_owner_idx on public.sunora_owner_invitation_tokens(owner_id,expires_at desc);
alter table public.sunora_owner_invitation_tokens enable row level security;
revoke all on public.sunora_owner_invitation_tokens from anon,authenticated;

alter table public.sunora_owners
 add column if not exists purchase_confirmed_at timestamptz,
 add column if not exists purchase_invoice_number text,
 add column if not exists introduced_by_owner_id uuid references public.sunora_owners(id) on delete set null;

create or replace function public.sunora_validate_owner_activation()
returns trigger language plpgsql set search_path=public as $$
begin
 if new.status='active' and (new.agreement_signed_at is null or new.purchase_confirmed_at is null or new.panel_count<4) then
  raise exception 'Owner activation requires an accepted written agreement and a confirmed purchase of at least four panels.';
 end if;
 return new;
end; $$;
drop trigger if exists sunora_owner_activation_gate on public.sunora_owners;
create trigger sunora_owner_activation_gate before insert or update of status,agreement_signed_at,purchase_confirmed_at,panel_count on public.sunora_owners for each row execute function public.sunora_validate_owner_activation();
revoke all on function public.sunora_validate_owner_activation() from public,anon,authenticated;
grant execute on function public.sunora_validate_owner_activation() to service_role;

create or replace function public.sunora_accept_owner_invitation(p_token_hash text,p_signer_name text,p_signature_text text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_owner_id uuid; v_owner public.sunora_owners%rowtype;
v_agreement text := 'SUNORA Owners Programme Agreement v1.0. The Owner receives 15% cashback on every direct client they personally introduce for life, calculated on SUNORA panel value before VAT and paid by bank transfer after the client invoice is paid in full. Only direct referrals count; no downline cashback is payable. The Owner agrees to share SUNORA privately and honestly as a wellness product. The Friend receives 5% cashback on their first eligible SUNORA invoice after site completion, plus a complimentary SUNORA light-plan session. Cashback cannot be combined with another discount or offer. SUNORA handles quotations, payment, supply, installation and warranty; the Owner does not sell or collect money.';
begin
 if nullif(btrim(p_signer_name),'') is null or nullif(btrim(p_signature_text),'') is null then raise exception 'Signer name and electronic signature are required.'; end if;
 update public.sunora_owner_invitation_tokens set used_at=now() where token_hash=p_token_hash and used_at is null and expires_at>now() returning owner_id into v_owner_id;
 if v_owner_id is null then raise exception 'This invitation link is invalid, expired or already used.'; end if;
 select * into v_owner from public.sunora_owners where id=v_owner_id for update;
 if lower(btrim(v_owner.full_name))<>lower(btrim(p_signer_name)) then raise exception 'The signer name must match the invited Owner name. Contact SUNORA if a correction is needed.'; end if;
 insert into public.sunora_owner_agreements(owner_id,agreement_version,agreement_text,signer_name,signature_text) values(v_owner_id,'1.0',v_agreement,btrim(p_signer_name),btrim(p_signature_text));
 update public.sunora_owners set agreement_version='1.0',agreement_signer_name=btrim(p_signer_name),agreement_signature_data=btrim(p_signature_text),agreement_signed_at=now() where id=v_owner_id;
 return jsonb_build_object('success',true,'owner_id',v_owner.owner_id,'message','Agreement acceptance recorded. SUNORA will confirm purchase eligibility before activating your Owner status.');
end; $$;
revoke all on function public.sunora_accept_owner_invitation(text,text,text) from public,anon,authenticated;
grant execute on function public.sunora_accept_owner_invitation(text,text,text) to service_role;

-- Safe public recognition endpoint. Only published, active Owners are exposed.
create or replace view public.sunora_public_owners as
select o.owner_id,
       coalesce(nullif(btrim(o.business_name),''),o.full_name) as display_name,
       o.business_category,
       o.programme_year
from public.sunora_owners o
join public.sunora_owner_benefits b on b.owner_id=o.id
where o.status='active' and b.website_listing_status='published';
grant select on public.sunora_public_owners to anon,authenticated;
