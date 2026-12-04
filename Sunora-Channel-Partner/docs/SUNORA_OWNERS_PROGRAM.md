# SUNORA Owners programme implementation

## PDF rules represented
- Invitation-only; maximum 25 Owners per programme year and one Owner per business category per year.
- Minimum purchase: four panels.
- Owner's own qualifying panel purchase: 15% off panel value. Shipping is included; frames, ceiling work, mouldings and installation are separate.
- Every direct introduction made by an Owner earns that Owner 15% of the introduced customer's SUNORA panel value before VAT, after full invoice payment. No multi-level/downline commission.
- Friend receives 5% of panel value before VAT on their first SUNORA invoice only, after site completion, plus a complimentary SUNORA light-plan session.
- Friend can become an Owner and earn 15% on their own direct introductions.
- Cashback excludes VAT, frames, ceiling work, mouldings and installation; cannot be combined with another discount or offer.
- SUNORA handles quotations, collection, supply, installation and warranty. Owners do not sell or collect money.
- Owner recognition: permanent website and Experience Centre display, priority event invitations, early product access, SUNORA team support and Pink Diamond status.
- Written agreement records 15% terms, payment timing and private/honest sharing expectations.
- Owner purchase discount and referral cashback are separate benefits.

## Automated database behaviour
- Owner IDs are generated as SO + year + sequence.
- Database enforces annual 25-Owner cap, one category per year, minimum four panels, and agreement before activation.
- Owner referral invoices link to actual SUNORA sales by invoice number; panel value and currency sync from the sale.
- Owner 15% cashback becomes eligible from final client payment and remains applicable to every direct referral invoice.
- Friend 5% is limited to the first recorded invoice for that friend's email or phone and becomes eligible only after full project completion checks and admin approval.
- Cashback payment execution remains a bank-transfer step; an admin records payment only after it actually occurs.

## Remaining real-world fulfilment
- Invitation email is automated through the authenticated `sunora-owner-invite` Edge Function. Agreement acceptance is recorded through a single-use email token and typed electronic acknowledgement; this is not third-party identity-verified e-signature.
- SUNORA must schedule the complimentary light-plan session.
- Permanent public website listing and Experience Centre wall display require website/CMS and physical display work; not completed by this portal feature.
- A per-Owner fulfilment record is now created automatically and tracks light-plan session scheduling/completion, public website listing URL/status, Experience Centre wall status, Pink Diamond status, event invitation status and early-product-access flag. These are operational tracking controls; they do not publish the website content, install the physical display, send event invitations or schedule the session automatically.
- Admin confirms the bank transfer before marking cashback paid.

## Validation / release
- Sales/cashback automation and Owner-benefit fulfilment migrations are applied to the configured SUNORA Supabase project and included in this feature branch.
- The Owners admin UI includes controls for the fulfilment tracker.
- Application changes remain in PR #31, not merged to production.
- Preview admin workflow and end-to-end sales milestone testing remain required before release.
- Do not create fictitious production Owners, referrals, invoices, payments or signed agreements as test data.


### Owner invitation email
- Added a separate `sunora-owner-invite` Supabase Edge Function. It requires an authenticated admin, validates the Owner record, sends a branded invitation through the existing Resend server secret, and records sent/failed status.
- Owner registration now attempts to send the invitation automatically when an email address is provided; the register also has a resend control.
- The invitation email explains the programme terms and clarifies that benefits remain subject to the signed agreement and purchase requirements.
- Delivery has not yet been tested with a real recipient. It depends on the existing `RESEND_API_KEY` and verified `info@sunora.ae` sender configuration.


## Additional PDF requirements implemented (development branch)
- Owner quotation preview now calculates the 15% panel discount, shipping-included panel value, frame/installation charges (AED 2,000 for one frame; AED 1,500 per frame for multiple frames; AED 2,000 per frame when ceiling height exceeds 3m), 5% VAT and total. Final quotation remains subject to site measurement and SUNORA confirmation.
- Added a versioned written Owner agreement acceptance record with agreement text, typed signer name, typed signature, timestamp and admin user. The admin UI records acceptance before allowing the existing activation gate. This is a typed acknowledgement, not a third-party identity-verified e-signature.
- Added friend-to-Owner invitation entry from a direct referral. The new Owner record preserves the referring Owner relationship and uses the same annual cap/category/minimum-panel rules and separate Owner invitation email.
- Added immutable-by-UI payout audit rows for Owner 15% and Friend 5% bank transfers. Database validation checks eligibility, exact calculated amount, currency and duplicate paid status before recording the transfer and marking the corresponding cashback paid.
- Added an admin bank-transfer audit table.
- Supabase migration `sunora_owner_agreements_and_payout_audit` and friend attribution migration are applied. Verification returned both new tables, all required Owner agreement/referrer columns, and the payout trigger. Current production data contains zero Owner, referral or payout records.
- Remaining operational dependencies: actual bank transfers must be made by SUNORA staff and then recorded; the website Owners list must be published in the sunora.ae CMS; the physical Experience Centre wall must be installed; light-plan sessions and event invitations must be delivered by the SUNORA team. A third-party e-sign provider and Owner self-service authenticated portal have not been connected.
- Build/browser verification remains blocked until Vercel access exposes the correct project; no production deployment has been made.


## Secure onboarding and public recognition endpoint
- Owner invitation emails now contain a random 256-bit, single-use token. Only its SHA-256 hash is stored in `sunora_owner_invitation_tokens`; the token expires after seven days.
- `sunora-owner-accept` validates the token and records agreement acceptance through a transactional database RPC. The signer name must match the invited Owner record. This is an email-link-based typed electronic acknowledgement, not a third-party identity-verified signature.
- Owner activation is now database-gated on agreement acceptance, confirmed purchase invoice and at least four panels.
- Friend-to-Owner invitation is enabled only after their first eligible referral reaches site-completed / friend-cashback-earned status.
- `sunora_public_owners` exposes only Owner ID, display name, business category and programme year for active Owners whose website listing is marked published. It contains no email, phone, or financial information. The SUNORA website still needs to consume this view and publish the page.
- Supabase Edge Functions deployed: `sunora-owner-invite` v3 and `sunora-owner-accept` v1.
- Build validation workflow added at `.github/workflows/owners-program-validation.yml`. Commit `bc94f0f01b77a25ba229c10c711c05693acbf696` passed `npm install` and `npm run build`; subsequent UI changes require a fresh run.

- Added live Resend email delivery for priority event invitations, early product announcements and light-plan details, restricted to active Owners and audited in `sunora_owner_benefit_notifications`. Staff must supply the real event/product/session details before sending; the system does not invent them.


## Latest security hardening and verification (3 December 2026)
- Replaced the original public recognition view's SECURITY DEFINER access with a SECURITY INVOKER view backed by a minimal public projection table. The projection contains only Owner ID, display name, business category and programme year.
- Anonymous access to private Owner, referral, cashback, payout, agreement, invitation-token and fulfilment tables is revoked. Only the public projection is readable anonymously.
- Database triggers keep the public projection synchronized when an Owner becomes active/inactive or a listing is published/unpublished.
- Added indexes for six uncovered Owner-programme foreign keys.
- Live database verification passed: anonymous role can query the public view; anonymous role cannot read Owner base records, referrals or insert payouts; the view is marked `security_invoker=true`.
- Transactional regression test passed: an eligible Owner appears only when active and published; the listing disappears when unpublished or inactive. Test Owner rows were rolled back; no production test records were retained.
- Supabase security linter no longer reports the critical SECURITY DEFINER public view finding.
- Remaining project-wide Supabase findings include leaked-password protection disabled and SECURITY DEFINER functions used by the separate Channel Partner application. The invitation-token table has RLS enabled with no client policies by design; access is restricted to trusted server roles.
