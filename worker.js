/**
 * Cloudflare Worker — Pinterest API CORS proxy
 * ------------------------------------------------
 * The Pinterest API (api.pinterest.com/v5) does NOT send CORS headers, so a
 * browser cannot call it directly — requests get blocked. This tiny Worker sits
 * in between: the browser calls the Worker, the Worker forwards the request to
 * Pinterest (with your Authorization header) and returns the response with the
 * CORS headers a browser needs.
 *
 * Deploy (free):
 *   1. Create a Cloudflare account → Workers & Pages → Create Worker.
 *   2. Paste this file's contents, deploy. You'll get a URL like
 *      https://your-worker.your-name.workers.dev
 *   3. (Recommended) Set an ALLOWED_ORIGIN variable to the page that hosts
 *      builder.html so the proxy only answers your own site. Leave unset to
 *      allow any origin (fine for quick personal testing).
 *   4. Paste the Worker URL into the "API proxy URL" field in builder.html.
 *
 * The Worker only forwards to api.pinterest.com — it will not proxy anywhere
 * else. Your access token is passed straight through and never stored here.
 */

const PINTEREST_HOST = "https://api.pinterest.com";

export default {
  async fetch(request, env) {
    const allowOrigin = pickAllowedOrigin(request, env);

    // Preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(allowOrigin) });
    }

    const url = new URL(request.url);

    // Only forward Pinterest v5 paths (e.g. /v5/boards, /v5/pins).
    if (!url.pathname.startsWith("/v5/")) {
      return json({ message: "Proxy ready. Call /v5/... paths (e.g. /v5/boards)." }, 400, allowOrigin);
    }

    const target = PINTEREST_HOST + url.pathname + url.search;

    // Rebuild headers, keeping only what Pinterest needs.
    const fwdHeaders = new Headers();
    const auth = request.headers.get("Authorization");
    if (auth) fwdHeaders.set("Authorization", auth);
    const ct = request.headers.get("Content-Type");
    if (ct) fwdHeaders.set("Content-Type", ct);
    fwdHeaders.set("Accept", "application/json");

    let body = undefined;
    if (request.method !== "GET" && request.method !== "HEAD") {
      body = await request.text();
    }

    let upstream;
    try {
      upstream = await fetch(target, { method: request.method, headers: fwdHeaders, body });
    } catch (e) {
      return json({ message: "Upstream request to Pinterest failed: " + (e && e.message) }, 502, allowOrigin);
    }

    // Mirror the response back to the browser with CORS headers.
    const respHeaders = corsHeaders(allowOrigin);
    respHeaders.set("Content-Type", upstream.headers.get("Content-Type") || "application/json");
    const text = await upstream.text();
    return new Response(text, { status: upstream.status, headers: respHeaders });
  },
};

function pickAllowedOrigin(request, env) {
  const configured = (env && env.ALLOWED_ORIGIN) || "";
  if (!configured) return "*";
  const origin = request.headers.get("Origin") || "";
  const list = configured.split(",").map(function (s) { return s.trim(); });
  return list.indexOf(origin) !== -1 ? origin : list[0];
}

function corsHeaders(origin) {
  const h = new Headers();
  h.set("Access-Control-Allow-Origin", origin);
  h.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  h.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  h.set("Access-Control-Max-Age", "86400");
  h.set("Vary", "Origin");
  return h;
}

function json(obj, status, origin) {
  const h = corsHeaders(origin);
  h.set("Content-Type", "application/json");
  return new Response(JSON.stringify(obj), { status: status, headers: h });
}
