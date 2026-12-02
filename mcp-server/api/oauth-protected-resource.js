export default function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    return res.status(204).end();
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD, OPTIONS");
    return res.status(405).end();
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  if (!supabaseUrl) return res.status(500).json({ error: "MCP OAuth configuration is incomplete." });

  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const origin = process.env.MCP_PUBLIC_ORIGIN || "https://" + host;
  const resource = process.env.MCP_RESOURCE_URL || origin + "/api/mcp";
  const authorizationServer = supabaseUrl.replace(/\\/$/, "") + "/auth/v1";

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=300");
  return res.status(200).json({
    resource,
    authorization_servers: [authorizationServer],
    scopes_supported: ["openid", "email", "profile"],
    bearer_methods_supported: ["header"]
  });
}
