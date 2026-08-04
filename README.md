# Daily Picks — Pinterest Pin Builder

A tiny, personal-use web tool to build and publish Pins to **your own**
Pinterest account. It runs entirely as static HTML — no build step, no backend
required for the UI itself.

- `builder.html` — the Pin builder (connect, pick a board, upload/link an image, publish, save drafts).
- `index.html` — the privacy policy.
- `worker.js` — an optional Cloudflare Worker that proxies the Pinterest API so the browser can reach it.

## ⚠️ Important: the CORS proxy

Pinterest's API (`api.pinterest.com/v5`) does **not** send CORS headers, so a
browser is **not allowed** to call it directly. Without a proxy, **"Load boards"
and "Publish Pin" will fail** with a network/CORS error — that's the reason
nothing "comes out."

The fix is a tiny proxy that forwards requests to Pinterest and adds the CORS
headers. `worker.js` is a ready-to-deploy Cloudflare Worker that does exactly
this, for free.

### Deploy the proxy (one-time, ~3 minutes)

1. Sign in at [dash.cloudflare.com](https://dash.cloudflare.com) (free account).
2. Go to **Workers & Pages → Create → Create Worker**. Give it a name and deploy the default.
3. Click **Edit code**, delete the sample, and paste the contents of [`worker.js`](worker.js). Click **Deploy**.
4. Copy the Worker URL — it looks like `https://your-worker.your-name.workers.dev`.
5. *(Recommended)* Under **Settings → Variables**, add a variable
   `ALLOWED_ORIGIN` set to the URL where you host `builder.html`
   (e.g. `https://michaelfba888-hash.github.io`). This stops anyone else from
   using your proxy. Leave it unset for quick testing.

### Point the builder at the proxy

Open `builder.html`, and in **step 1** paste the Worker URL into the
**"API proxy URL"** field, then click **Save**. All API calls now route through
your proxy. The setting is stored in your browser's `localStorage`.

## Get a Pinterest access token

1. Go to the [Pinterest developer console](https://developers.pinterest.com/apps/).
2. Create/select your own app and generate an access token with scopes:
   `boards:read`, `pins:read`, `pins:write`.
3. Paste it into the **access token** field in step 1 and click **Save**.

The token is stored only in your browser and is sent only to Pinterest (via your
proxy). It is never stored on any third-party server.

## Using the builder

1. **Connect** — save your token (and proxy URL).
2. **Choose a board** — click *Load boards*, or type a board ID manually.
3. **Build your Pin** — add an image (direct URL or file upload), optional title,
   description, destination link, and alt text.
4. **Publish Pin**, or **Save draft** to keep it for later.

## Local preview

It's just static files — open `builder.html` directly, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000/builder.html
```

## Privacy

See [`index.html`](index.html). This is a single-user, personal tool: it only
touches the account owner's own Pinterest data and shares nothing with third
parties.
