alter table public.sunora_owners
 add column if not exists invitation_email_sent_at timestamptz,
 add column if not exists invitation_email_status text not null default 'not_sent' check (invitation_email_status in ('not_sent','sent','failed')),
 add column if not exists agreement_version text,
 add column if not exists agreement_signer_name text,
 add column if not exists agreement_signature_data text,
 add column if not exists agreement_signed_ip text;
