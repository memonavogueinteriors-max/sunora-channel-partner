-- Owner referrals are linked to real SUNORA sales by invoice number.
alter table public.sunora_owner_referrals
 add column if not exists sale_id uuid references public.sales(id) on delete set null,
 add column if not exists friend_cashback_eligible boolean not null default true,
 add column if not exists referral_source text not null default 'owner_direct',
 add column if not exists agreement_note text;
drop index if exists public.sunora_owner_referrals_friend_email_once;
drop index if exists public.sunora_owner_referrals_friend_phone_once;
create index if not exists sunora_owner_referrals_sale_id_idx on public.sunora_owner_referrals(sale_id);
create index if not exists sunora_owner_referrals_friend_email_idx on public.sunora_owner_referrals(lower(friend_email)) where friend_email is not null and btrim(friend_email)<>'';
create index if not exists sunora_owner_referrals_friend_phone_idx on public.sunora_owner_referrals(regexp_replace(friend_phone,'[^0-9]','','g')) where friend_phone is not null and regexp_replace(friend_phone,'[^0-9]','','g')<>'';
create or replace function public.sunora_set_owner_friend_first_invoice()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_contact text; v_existing boolean;
begin
 if nullif(btrim(new.friend_email),'') is not null then v_contact:='email:'||lower(btrim(new.friend_email));
 elsif nullif(regexp_replace(coalesce(new.friend_phone,''),'[^0-9]','','g'),'') is not null then v_contact:='phone:'||regexp_replace(new.friend_phone,'[^0-9]','','g');
 else raise exception 'Friend email or phone is required.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_contact,0));
 select exists(select 1 from public.sunora_owner_referrals r where r.id<>new.id and
 ((v_contact like 'email:%' and lower(btrim(coalesce(r.friend_email,'')))=substr(v_contact,7)) or
 (v_contact like 'phone:%' and regexp_replace(coalesce(r.friend_phone,''),'[^0-9]','','g')=substr(v_contact,7)))) into v_existing;
 new.friend_cashback_eligible:=not v_existing;
 if not new.friend_cashback_eligible then new.friend_cashback_status:='not_eligible'; new.friend_cashback_paid_at:=null; end if;
 return new;
end; $$;
drop trigger if exists sunora_owner_friend_first_invoice on public.sunora_owner_referrals;
create trigger sunora_owner_friend_first_invoice before insert on public.sunora_owner_referrals for each row execute function public.sunora_set_owner_friend_first_invoice();
create or replace function public.sunora_sync_owner_cashback_status()
returns trigger language plpgsql set search_path=public as $$
begin
 if (tg_op='INSERT' or new.owner_id is distinct from old.owner_id) and not exists(select 1 from public.sunora_owners where id=new.owner_id and status='active') then
  raise exception 'A referral can only be assigned to an active SUNORA Owner.';
 end if;
 if tg_op='UPDATE' and old.owner_cashback_status='paid' and not new.invoice_paid_in_full then raise exception 'Paid Owner cashback cannot be reversed; use an audited adjustment.'; end if;
 if tg_op='UPDATE' and old.friend_cashback_status='paid' and not new.site_completed then raise exception 'Paid Friend cashback cannot be reversed; use an audited adjustment.'; end if;
 if new.owner_cashback_status='paid' and not new.invoice_paid_in_full then raise exception 'Owner cashback requires full invoice payment.'; end if;
 if new.friend_cashback_status='paid' and (not new.site_completed or not new.friend_cashback_eligible) then raise exception 'Friend cashback requires site completion on the first invoice.'; end if;
 if new.owner_cashback_status<>'paid' then new.owner_cashback_status:=case when new.invoice_paid_in_full then 'earned' else 'not_eligible' end; end if;
 if new.friend_cashback_status<>'paid' then new.friend_cashback_status:=case when new.site_completed and new.friend_cashback_eligible then 'earned' else 'not_eligible' end; end if;
 new.updated_at:=now(); return new;
end; $$;
create or replace function public.sunora_sync_owner_referral_from_sale()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_completed boolean;
begin
 v_completed:=coalesce(new.final_client_payment_received,false) and coalesce(new.final_deliverables_submitted,false) and coalesce(new.qc_passed,false) and coalesce(new.client_accepted,false) and new.completion_approved_at is not null;
 update public.sunora_owner_referrals r set sale_id=new.id,
 panel_value_before_vat=coalesce(new.panel_subtotal,r.panel_value_before_vat), currency=coalesce(new.invoice_currency,r.currency),
 invoice_number=new.invoice_number, invoice_date=new.invoice_date,
 invoice_paid_in_full=coalesce(new.final_client_payment_received,false), site_completed=v_completed,
 friend_cashback_status=case when r.friend_cashback_eligible and v_completed then 'earned' when r.friend_cashback_status='paid' then 'paid' else 'not_eligible' end,
 updated_at=now()
 where lower(trim(r.invoice_number))=lower(trim(new.invoice_number)) or r.sale_id=new.id;
 return new;
end; $$;
drop trigger if exists sunora_sales_sync_owner_referral on public.sales;
create trigger sunora_sales_sync_owner_referral after insert or update of invoice_number,invoice_date,invoice_currency,panel_subtotal,final_client_payment_received,final_deliverables_submitted,qc_passed,client_accepted,completion_approved_at on public.sales for each row execute function public.sunora_sync_owner_referral_from_sale();
update public.sunora_owner_referrals r set sale_id=s.id,panel_value_before_vat=coalesce(s.panel_subtotal,r.panel_value_before_vat),currency=coalesce(s.invoice_currency,r.currency),invoice_date=s.invoice_date,
 invoice_paid_in_full=coalesce(s.final_client_payment_received,false),
 site_completed=coalesce(s.final_client_payment_received,false) and coalesce(s.final_deliverables_submitted,false) and coalesce(s.qc_passed,false) and coalesce(s.client_accepted,false) and s.completion_approved_at is not null,updated_at=now()
from public.sales s where lower(trim(r.invoice_number))=lower(trim(s.invoice_number));
update public.sunora_owner_referrals set owner_cashback_status=case when invoice_paid_in_full then 'earned' else 'not_eligible' end where owner_cashback_status<>'paid';
update public.sunora_owner_referrals set friend_cashback_status=case when friend_cashback_eligible and site_completed then 'earned' else 'not_eligible' end where friend_cashback_status<>'paid';
-- Harden identity matching across either email OR phone, and never downgrade a paid cashback.
create or replace function public.sunora_set_owner_friend_first_invoice()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_email text; v_phone text; v_existing boolean;
begin
 v_email:=lower(nullif(btrim(new.friend_email),''));
 v_phone:=nullif(regexp_replace(coalesce(new.friend_phone,''),'[^0-9]','','g'),'');
 if v_email is null and v_phone is null then raise exception 'Friend email or phone is required.'; end if;
 if v_email is not null then perform pg_advisory_xact_lock(hashtextextended('email:'||v_email,0)); end if;
 if v_phone is not null then perform pg_advisory_xact_lock(hashtextextended('phone:'||v_phone,0)); end if;
 select exists(select 1 from public.sunora_owner_referrals r where r.id<>new.id and
 ((v_email is not null and lower(btrim(coalesce(r.friend_email,'')))=v_email)
 or (v_phone is not null and regexp_replace(coalesce(r.friend_phone,''),'[^0-9]','','g')=v_phone))) into v_existing;
 new.friend_cashback_eligible:=not v_existing;
 if not new.friend_cashback_eligible then new.friend_cashback_status:='not_eligible'; new.friend_cashback_paid_at:=null; end if;
 return new;
end; $$;

create or replace function public.sunora_sync_owner_referral_from_sale()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_completed boolean;
begin
 v_completed:=coalesce(new.final_client_payment_received,false) and coalesce(new.final_deliverables_submitted,false) and coalesce(new.qc_passed,false) and coalesce(new.client_accepted,false) and new.completion_approved_at is not null;
 update public.sunora_owner_referrals r set sale_id=new.id,
 panel_value_before_vat=coalesce(new.panel_subtotal,r.panel_value_before_vat), currency=coalesce(new.invoice_currency,r.currency),
 invoice_number=new.invoice_number, invoice_date=new.invoice_date,
 invoice_paid_in_full=coalesce(new.final_client_payment_received,false), site_completed=v_completed,
 friend_cashback_status=case when r.friend_cashback_status='paid' then 'paid' when r.friend_cashback_eligible and v_completed then 'earned' else 'not_eligible' end,
 updated_at=now()
 where lower(trim(r.invoice_number))=lower(trim(new.invoice_number)) or r.sale_id=new.id;
 return new;
end; $$;
