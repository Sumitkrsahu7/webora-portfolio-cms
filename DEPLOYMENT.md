# Velanture — Static Deployment & Maintenance Guide

This website builds into a self-contained static directory (`portfolio-frontend/dist`) with prerendered HTML for every route, a custom `404.html`, `sitemap.xml`, and `robots.txt`. No backend server, database, or environment secrets are required at runtime.

---

## 1. Deploy to Cloudflare Pages (Recommended)

1. Push the `feature/static-agency-website` branch (or your target deployment branch) to GitHub.
2. Open **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Select the repository and configure the build settings:
   - **Framework preset**: `None` (or `Vite`)
   - **Root directory**: `portfolio-frontend`
   - **Build command**: `npm ci && npm run build`
   - **Build output directory**: `dist`
4. Optional build-time environment variables (in **Settings → Environment variables**):
   - `NODE_VERSION`: `22`
   - `VITE_SITE_URL`: `https://your-domain.com` (defaults to `https://velanture.pages.dev`)
   - `VITE_WHATSAPP_NUMBER`: digits only with country code, e.g. `918921787873`
   - `VITE_CONTACT_EMAIL`: e.g. `hello@velanture.com`
5. Click **Save and Deploy**.

Cloudflare Pages automatically serves `dist/<route>/index.html` for clean URLs, `dist/404.html` for unknown routes, and automatic HTTPS.

---

## 2. Deploy to Render Static Sites

1. Open **Render Dashboard → New → Static Site** and connect the GitHub repository.
2. Configure the exact same build settings:
   - **Branch**: `feature/static-agency-website` (or your target branch)
   - **Root Directory**: `portfolio-frontend`
   - **Build Command**: `npm ci && npm run build`
   - **Publish Directory**: `dist`
3. Optional Environment Variables:
   - `NODE_VERSION`: `22`
   - `VITE_SITE_URL`: `https://your-render-domain.onrender.com` (or your custom domain)
   - `VITE_WHATSAPP_NUMBER`: digits only with country code
   - `VITE_CONTACT_EMAIL`: your business email
4. **Routing / 404 handling**: Because every valid route is prerendered to `dist/<route>/index.html` and unknown paths fall back to `dist/404.html`, **do not** add a catch-all `/* -> /index.html` rewrite rule unless you want client-side 404s; Render serves `404.html` natively with HTTP 404.
5. Click **Create Static Site**.

---

## 3. Custom Domain & HTTPS

- **Cloudflare Pages**: Go to **Custom domains → Set up a custom domain**, add your domain (e.g. `velanture.com` and `www.velanture.com`), and Cloudflare provisions TLS/HTTPS automatically. Update `VITE_SITE_URL` (or `websiteUrl` in `src/content/site-config.ts`) to your custom domain and redeploy so `canonical` URLs and `sitemap.xml` match.
- **Render Static Sites**: Go to **Settings → Custom Domains**, add your domain, point your DNS `CNAME`/`ALIAS` record as shown in Render, and Render provisions a free Let's Encrypt TLS certificate automatically.

---

## 4. Before Going Live — Contact Configuration Checklist

Update `portfolio-frontend/src/content/site-config.ts` (or set the corresponding `VITE_*` build env vars):

1. `whatsappNumber`: Confirm your active WhatsApp Business number (`918921787873`, digits only with country code, no `+` or spaces).
2. `contactEmail`: Confirm your business email address (default: `hello@velanture.com`).
3. `websiteUrl`: Set your final production `https://...` URL so canonical tags, Open Graph URLs, `robots.txt`, and `sitemap.xml` point to the live domain.

---

## 5. How to Add or Remove Content Safely

1. Edit only the relevant file under `portfolio-frontend/src/content/` (for example `services.ts`, `projects.ts`, `team.ts`, `faqs.ts`, `pricing.ts`, or `testimonials.ts`).
2. To hide an item temporarily without deleting it, set `published: false`.
3. Run `npm --prefix portfolio-frontend run build` locally before pushing:
   - `scripts/validate-content.ts` checks unique IDs/slugs, valid URLs, and required fields.
   - `scripts/prerender.mjs` automatically generates HTML pages and updates `sitemap.xml` for every published service and project slug.

---

## 6. Automatic IndexNow Notifications (Bing / Search Engines)

When changes under `portfolio-frontend/` are pushed to `feature/static-agency-website`, [indexnow.yml](.github/workflows/indexnow.yml) runs `portfolio-frontend/scripts/notify-indexnow.mjs`:

1. **Required GitHub Secret & Optional Variable:**
   - **Secret (`Settings → Secrets and variables → Actions → Secrets`):** `INDEXNOW_KEY` (must match the key inside `portfolio-frontend/public/d1dad884c0184e8cab983f865eaeece0.txt`).
   - **Optional Variable (`Actions → Variables`):** `INDEXNOW_KEY_LOCATION` (defaults to `https://velanture.com/d1dad884c0184e8cab983f865eaeece0.txt`).
2. **Automatic vs. Manual Execution:**
   - **Automatic:** Triggers on pushes to `feature/static-agency-website` touching `portfolio-frontend/**`. Builds the previous commit's `sitemap.xml` baseline and current commit's `dist/deployment.json` (`commit` via `RENDER_GIT_COMMIT`/`GITHUB_SHA` and `sitemapSha256`), then polls `https://velanture.com/` until the live homepage (`200`), key file (`200`), `sitemap.xml` URL set, and `deployment.json` (`commit` + `sitemapSha256`) all match before submitting only added, modified, or confirmed-deleted (`404`/`410`) canonical URLs.
   - **Manual (`workflow_dispatch`):** Run **Actions → IndexNow Production Notification → Run workflow** with `submit_all: true` to submit all canonical URLs from the live sitemap, or `submit_all: false` with a valid `base_sha` commit SHA for an incremental run.
   - Local `npm run build` never triggers IndexNow.
3. **Diagnosing Failed Submissions:**
   - **Deployment readiness timeout:** Render Static Site took longer than ~3 minutes to publish, or `velanture.com` is serving a cached/older `sitemap.xml`. Re-run the workflow once Render finishes publishing.
   - **Key verification failed:** Confirm `INDEXNOW_KEY` matches `https://velanture.com/d1dad884c0184e8cab983f865eaeece0.txt` and returns HTTP `200`.
   - **HTTP 400 / 403 / 422 from IndexNow:** Verify `keyLocation` is reachable at `https://velanture.com/` and all submitted URLs use `https://velanture.com/`.
