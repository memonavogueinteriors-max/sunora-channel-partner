-- SUNORA public Owner recognition: minimal projection with invoker-secure view.
-- Keep private Owner and benefit tables inaccessible to anon. The public list
-- contains only the fields intentionally approved for publication.

REVOKE ALL PRIVILEGES ON TABLE
  public.sunora_owners,
  public.sunora_owner_benefits,
  public.sunora_owner_referrals,
  public.sunora_owner_cashback_payouts,
  public.sunora_owner_agreements,
  public.sunora_owner_invitation_tokens,
  public.sunora_owner_benefit_notifications,
  public.sunora_owner_year_sequences
FROM anon;

DROP POLICY IF EXISTS "sunora owners public published listing" ON public.sunora_owners;
DROP POLICY IF EXISTS "sunora owner benefits public published listing" ON public.sunora_owner_benefits;

CREATE TABLE IF NOT EXISTS public.sunora_public_owner_listings (
  owner_record_id uuid PRIMARY KEY,
  owner_id text NOT NULL UNIQUE,
  display_name text NOT NULL,
  business_category text,
  programme_year integer NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sunora_public_owner_listings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "sunora public owner listings readable" ON public.sunora_public_owner_listings;
CREATE POLICY "sunora public owner listings readable"
  ON public.sunora_public_owner_listings FOR SELECT TO anon
  USING (true);
REVOKE ALL ON public.sunora_public_owner_listings FROM anon, authenticated;
GRANT SELECT ON public.sunora_public_owner_listings TO anon;

CREATE SCHEMA IF NOT EXISTS private;
CREATE OR REPLACE FUNCTION private.sync_sunora_public_owner_listing()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_owner_record_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'sunora_owners' THEN
    v_owner_record_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.id ELSE NEW.id END;
  ELSE
    v_owner_record_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.owner_id ELSE NEW.owner_id END;
  END IF;

  INSERT INTO public.sunora_public_owner_listings
    (owner_record_id, owner_id, display_name, business_category, programme_year)
  SELECT o.id, o.owner_id, COALESCE(NULLIF(btrim(o.business_name), ''), o.full_name),
         o.business_category, o.programme_year
  FROM public.sunora_owners o
  JOIN public.sunora_owner_benefits b ON b.owner_id = o.id
  WHERE o.id = v_owner_record_id
    AND o.status = 'active'
    AND b.website_listing_status = 'published'
  ON CONFLICT (owner_record_id) DO UPDATE SET
    owner_id = EXCLUDED.owner_id,
    display_name = EXCLUDED.display_name,
    business_category = EXCLUDED.business_category,
    programme_year = EXCLUDED.programme_year,
    published_at = now();

  IF NOT FOUND THEN
    DELETE FROM public.sunora_public_owner_listings
    WHERE owner_record_id = v_owner_record_id;
  END IF;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
REVOKE ALL ON FUNCTION private.sync_sunora_public_owner_listing() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS sunora_public_listing_owner_sync ON public.sunora_owners;
CREATE TRIGGER sunora_public_listing_owner_sync
AFTER INSERT OR UPDATE OR DELETE ON public.sunora_owners
FOR EACH ROW EXECUTE FUNCTION private.sync_sunora_public_owner_listing();

DROP TRIGGER IF EXISTS sunora_public_listing_benefit_sync ON public.sunora_owner_benefits;
CREATE TRIGGER sunora_public_listing_benefit_sync
AFTER INSERT OR UPDATE OR DELETE ON public.sunora_owner_benefits
FOR EACH ROW EXECUTE FUNCTION private.sync_sunora_public_owner_listing();

INSERT INTO public.sunora_public_owner_listings
  (owner_record_id, owner_id, display_name, business_category, programme_year)
SELECT o.id, o.owner_id, COALESCE(NULLIF(btrim(o.business_name), ''), o.full_name),
       o.business_category, o.programme_year
FROM public.sunora_owners o
JOIN public.sunora_owner_benefits b ON b.owner_id = o.id
WHERE o.status = 'active' AND b.website_listing_status = 'published'
ON CONFLICT (owner_record_id) DO UPDATE SET
  owner_id = EXCLUDED.owner_id,
  display_name = EXCLUDED.display_name,
  business_category = EXCLUDED.business_category,
  programme_year = EXCLUDED.programme_year,
  published_at = now();

CREATE OR REPLACE VIEW public.sunora_public_owners
WITH (security_invoker = true)
AS
SELECT owner_id, display_name, business_category, programme_year
FROM public.sunora_public_owner_listings;

GRANT SELECT ON public.sunora_public_owners TO anon;
