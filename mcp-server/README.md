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

Claude connects through Supabase OAuth 2.1 using the MCP protected-resource metadata at `/.well-known/oauth-protected-resource`. The MCP endpoint returns a standards-based `WWW-Authenticate` challenge when no valid bearer token is supplied. The endpoint validates the Supabase-issued access token and requires `profiles.role = admin` before exposing or executing tools.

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

Production MCP endpoint: `https://sunora-channel-partner-mcp-server.vercel.app/api/mcp`

A successful deployment alone is not sufficient; test MCP initialization, tool discovery, admin authorization, and each read/write operation before using it in production.


## Mandatory approval for every write

Every write operation must display the exact target and proposed before/after values and request a server-initiated MCP elicitation confirmation from the connected user. The server executes the mutation only when the client returns `action: accept` and the required `confirm` field is exactly `true`.

- A natural-language command is not approval.
- Connecting Claude or granting MCP access is not blanket approval for future changes.
- Decline, cancel, timeout, missing elicitation capability, or an unchecked confirmation means no database write.
- Approval applies only to the exact operation and payload shown in that confirmation.
- The server must never fall back to executing a write when the client does not support elicitation.
- Existing Supabase authentication, admin role check, and RLS remain mandatory.

Current write tools covered by the server-side approval gate: `partner_create`, `partner_update`, `partner_delete`, `invoice_create`, `invoice_update`, and `invoice_delete`.

## Authentication and client compatibility

This implementation currently uses a **Supabase user access token supplied as an HTTP Bearer header**. It does not implement an OAuth 2.1 authorization-code flow, dynamic client registration, refresh-token handling, or MCP authorization metadata discovery. Therefore, do not treat it as a standard OAuth-based Claude remote MCP integration until those capabilities are implemented and tested.

Never place an administrator access token in source control, a public URL, or a shared screenshot. The server validates the token with Supabase Auth and checks the user's profile role on every request. All database operations use that user's authenticated Supabase session and remain subject to Row Level Security.

The additional business-domain tools in this release remain read-only. Write workflows for referrals, payments, commissions, payouts, project costs, and product prices are not yet implemented; do not claim these are writable until their application-specific business rules and tests are added.


## Claude OAuth setup

The frontend includes an administrator-only consent screen at `/oauth/consent`. Configure the SUNORA Supabase project as follows:

1. In Supabase Dashboard, open **Authentication → OAuth Server** and enable OAuth 2.1.
2. Enable **Dynamic Client Registration** so Claude can register its OAuth client.
3. Set the **Authorization Path** to `/oauth/consent`.
4. In **Authentication → URL Configuration**, set the Site URL to `https://sunora-channel-partner.vercel.app/` (the SUNORA Channel Partner portal frontend).
5. Confirm the project uses asymmetric JWT signing (ES256 or RS256), as recommended for OAuth/MCP integrations.
6. Deploy the frontend and MCP server after the settings are saved.

The MCP resource metadata advertises the Supabase Auth issuer at `https://<project-ref>.supabase.co/auth/v1`. The server validates every user token with Supabase Auth, checks the administrator role on each request, and uses the caller's Supabase session for all database operations so existing RLS policies remain active.

Do not configure Claude with a manually pasted administrator token or a service-role key. In Claude, use the remote MCP URL `https://<mcp-domain>/api/mcp`, choose **Sign in**, and allow Claude to use automatic OAuth client registration when prompted. The administrator must review and approve the SUNORA consent screen.

### Verification

- `GET /.well-known/oauth-protected-resource` returns JSON with the MCP resource and Supabase authorization server.
- An unauthenticated `POST /api/mcp` returns HTTP 401 with a `WWW-Authenticate` resource metadata challenge.
- After OAuth, only a valid SUNORA admin session can discover tools.
- Each write operation still requires its separate explicit MCP elicitation approval; OAuth consent does not approve database writes.
