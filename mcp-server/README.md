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

All operations run with the caller's authenticated Supabase session and existing RLS policies. Database constraints remain in force.

## Endpoint

After deployment: `https://<your-vercel-domain>/api/mcp`

A successful deployment alone is not sufficient; test MCP initialization, tool discovery, admin authorization, and each read/write operation before using it in production.
