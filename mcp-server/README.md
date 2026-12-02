# SUNORA Channel Partner MCP

This service exposes an authenticated Model Context Protocol endpoint at `/api/mcp`.

## Vercel project configuration

- Root Directory: `mcp-server`
- Framework Preset: Other
- Install Command: `npm install`
- Build Command: leave blank
- Output Directory: leave blank

## Environment variables

Set these for Production (and Preview if needed):

- `SUPABASE_URL`: the SUNORA Supabase project URL.
- `SUPABASE_ANON_KEY`: the SUNORA Supabase publishable/anon key. Never use a service-role key here.

Every MCP request must include `Authorization: Bearer <Supabase access token>`. The endpoint validates the token with Supabase Auth and requires `profiles.role = admin` before exposing or executing tools.

## Tools

- `partners_list`
- `partner_create`
- `partner_update`
- `partner_delete`
- `invoices_list`
- `invoice_create`
- `invoice_update`
- `invoice_delete`
- `referrals_list` (read-only)
- `payments_list` (read-only)
- `commissions_list` (read-only)
- `commission_payouts_list` (read-only)
- `project_costs_list` (read-only)
- `product_prices_list` (read-only)
- `audit_log_list` (read-only)

All operations run with the caller's authenticated Supabase session and existing RLS policies. Database constraints remain in force.

## Endpoint

After deployment: `https://<your-vercel-domain>/api/mcp`

A successful deployment alone is not sufficient; test MCP initialization, tool discovery, admin authorization, and each read/write operation before using it in production.


## Authentication and client compatibility

This implementation currently uses a **Supabase user access token supplied as an HTTP Bearer header**. It does not implement an OAuth 2.1 authorization-code flow, dynamic client registration, refresh-token handling, or MCP authorization metadata discovery. Therefore, do not treat it as a standard OAuth-based Claude remote MCP integration until those capabilities are implemented and tested.

Never place an administrator access token in source control, a public URL, or a shared screenshot. The server validates the token with Supabase Auth and checks the user's profile role on every request. All database operations use that user's authenticated Supabase session and remain subject to Row Level Security.

The additional business-domain tools in this release are read-only. They do not create, update, approve, pay, or delete referrals, payments, commissions, payouts, project costs, prices, or audit records.
