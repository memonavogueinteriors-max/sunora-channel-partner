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
- Staff must issue the invitation and obtain/record the signed written agreement. Automated invitation email and legally binding e-signature are not implemented.
- SUNORA must schedule the complimentary light-plan session.
- Permanent public website listing and Experience Centre wall display require website/CMS and physical display work; not completed by this portal feature.
- Priority event invitations and early product access require operational fulfilment.
- Admin confirms the bank transfer before marking cashback paid.

## Validation / release
- Automation migration is applied to the configured SUNORA Supabase project and included in this feature branch.
- Application changes remain in PR #31, not merged to production.
- Preview admin workflow and end-to-end sales milestone testing remain required before release.
- Do not create fictitious production Owners, referrals, invoices, payments or signed agreements as test data.
