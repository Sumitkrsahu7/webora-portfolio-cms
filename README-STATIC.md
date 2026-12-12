# Velanture — Static Company Website Documentation

> **Note:** The original `README.md` in the repository root documents the legacy full-stack application on `main`. This document (`README-STATIC.md`) covers the **100% static, backend-free Velanture company website** on the `feature/static-agency-website` branch.

---

## 1. Project Overview & Architecture

The Velanture website is a **completely static, content-driven company website** built with React, TypeScript, and Vite with build-time Server-Side Rendering (SSR) prerendering.

### Key Architectural Guarantees
- **No backend server** (`portfolio-backend` is not used or required)
- **No database** (all content lives in typed TypeScript files under `portfolio-frontend/src/content/`)
- **No authentication or admin portal** (`portfolio-admin` is not used or required)
- **No enquiry forms or server-side message storage** — all customer enquiries open directly in **WhatsApp** (`https://wa.me/918921787873`) or the visitor's **Email client** (`mailto:velanture@gmail.com`) or **Phone dialer** (`tel:+917631699493`)
- **Prerendered HTML + SEO** — every canonical route, published service page, and published project page is prerendered at build time into `portfolio-frontend/dist/<route>/index.html` along with `dist/404.html`, `dist/sitemap.xml`, and `dist/robots.txt`
- **Portable Free Static Hosting** — the exact same `portfolio-frontend/dist` directory deploys identically to **Cloudflare Pages** or **Render Static Sites**

---

## 2. Technologies & Dependencies

| Layer | Technology | Version (from `package.json`) |
|---|---|---|
| UI Framework | React & React DOM | `^19.1.1` |
| Language | TypeScript | `~5.9.2` |
| Routing | `react-router-dom` | `^7.8.2` |
| Bundler & SSR | Vite + `@vitejs/plugin-react` | `^7.1.5` / `^5.0.2` |
| 3D Hero Visual | `three`, `@react-three/fiber`, `@react-three/drei` | `^0.187.0` / `^9.8.2` / `^10.7.9` |
| Icons | `lucide-react` | `^0.468.0` |
| Validation & Tests | Node.js `--experimental-strip-types` + `node:test` | Node 22+ |

---

## 3. Complete Project Folder Structure

```text
portfolio-project/
├── README.md                              # Original full-stack README (preserved)
├── README-STATIC.md                       # This static website guide
├── DEPLOYMENT.md                          # Cloudflare Pages & Render deployment checklist
└── portfolio-frontend/                    # Root directory for all static website code
    ├── index.html                         # HTML template & Google Fonts
    ├── package.json                       # Scripts (dev, typecheck, lint, test, build)
    ├── vite.config.ts                     # Vite config + sitemap.xml & robots.txt generator
    ├── vercel.json                        # Optional security headers
    ├── .env.example                       # Optional build-time VITE_* override examples
    ├── public/
    │   ├── favicon.svg                    # Site icon
    │   ├── robots.txt                     # Default robots.txt (overwritten dynamically on build)
    │   └── theme-init.js                  # Early Dark/Light theme initializer
    ├── scripts/
    │   ├── validate-content.ts            # Build-time schema, slug, and URL validator
    │   └── prerender.mjs                  # SSR prerenderer -> dist/<route>/index.html + 404.html
    ├── tests/
    │   └── contract.test.ts               # Unit tests for WhatsApp/Email URLs, assets & selectors
    └── src/
        ├── App.tsx                        # Client & SSR route definitions
        ├── main.tsx                       # Client hydration / mount entrypoint
        ├── entry-server.tsx               # Node SSR render() & prerender route list
        ├── utils.ts                       # Safe URL checks, Cloudinary optimizer, date formatting
        ├── styles.css, pages.css, motion.css, redesign.css
        ├── config/
        │   └── brand.ts                   # Brand wrapper delegating to SITE_CONFIG
        ├── content/                       # <-- ALL EDITABLE WEBSITE CONTENT LIVES HERE
        │   ├── types.ts                   # TypeScript interfaces for all content types
        │   ├── site-config.ts             # Company name, email, WhatsApp, phone, URLs, nav
        │   ├── company.ts                 # Story, mission, values, differentiator pillars
        │   ├── services.ts                # Published services & detail guides
        │   ├── projects.ts                # Published projects & case studies
        │   ├── team.ts                    # Published team member profiles
        │   ├── testimonials.ts            # Written & video client testimonials
        │   ├── pricing.ts                 # INR pricing packages & support policies
        │   ├── process.ts                 # 6-step delivery workflow
        │   ├── faqs.ts                    # Frequently asked questions
        │   ├── experience.ts              # Company milestones & background
        │   ├── skills.ts                  # Technical capabilities
        │   └── index.ts                   # Published/sorted content selectors
        ├── components/
        │   ├── ContactActions.tsx         # Reusable WhatsApp & Email CTA buttons
        │   ├── FloatingWhatsApp.tsx       # Non-obstructing floating WhatsApp button
        │   ├── SiteLayout.tsx             # Header, navigation, footer, assistant & WhatsApp
        │   ├── Hero3DScene.tsx            # Client-only Three.js 3D hero sculpture
        │   └── ...                        # CommandPalette, ProcessSection, FaqSection, CtaBand, etc.
        ├── hooks/
        │   ├── useRouteSeo.ts             # Route/slug SEO metadata + JSON-LD schema
        │   ├── useTheme.ts                # SSR-safe Dark/Light theme hook
        │   └── useViewportOrientation.ts  # SSR-safe viewport & orientation hook
        ├── pages/
        │   ├── Home.tsx, About.tsx, Services.tsx, ServiceDetail.tsx,
        │   ├── OurWork.tsx, ProjectDetail.tsx, Pricing.tsx, RequestQuote.tsx,
        │   ├── Faq.tsx, Experience.tsx, StaticPages.tsx, LegalPages.tsx
        └── utils/
            └── contact.ts                 # WhatsApp (wa.me) & Email (mailto:) URL builders
```

---

## 4. Prerequisites for Local Development

- **Git**
- **Node.js 22.x or later** (required for native `--experimental-strip-types` used by `npm run lint`, `npm test`, and content validation)
- **npm 10.x or later**

Verify your environment:
```bash
node -v   # Should be v22.x+
npm -v
```

---

## 5. Cloning & Running Locally (Step by Step)

1. **Clone the repository and switch to the static branch:**
   ```bash
   git clone https://github.com/Sumitkrsahu7/webora-portfolio-cms.git
   cd webora-portfolio-cms
   git checkout feature/static-agency-website
   ```

2. **Install dependencies inside `portfolio-frontend`:**
   ```bash
   cd portfolio-frontend
   npm ci
   ```

3. **Start the local development server:**
   ```bash
   npm run dev
   ```
   Open the local URL printed by Vite (typically `http://localhost:5173`).

---

## 6. Verification, Testing & Production Build Commands

Run all commands from inside `portfolio-frontend/`:

| Purpose | Command |
|---|---|
| TypeScript typecheck | `npm run typecheck` |
| Typecheck + content validation | `npm run lint` |
| Validate content files only | `npm run validate:content` |
| Run unit tests | `npm test` |
| Build full static + prerendered site | `npm run build` |
| Preview production `dist/` locally | `npm run preview` |

### What `npm run build` Does
1. Runs `scripts/validate-content.ts` to verify unique IDs/slugs, valid URLs, and required fields.
2. Runs `tsc -b` to compile/check TypeScript.
3. Runs `vite build` to bundle client assets and emit `dist/sitemap.xml` and `dist/robots.txt`.
4. Runs `vite build --ssr src/entry-server.tsx --outDir dist-ssr` to compile the SSR bundle.
5. Runs `node scripts/prerender.mjs` to render every route (and `dist/404.html`) into static HTML and removes temporary `dist-ssr/`.

---

## 7. How Static Prerendering & Routing Work

- **Routes** are defined in `portfolio-frontend/src/App.tsx` and mirrored in `getPrerenderRoutes()` inside `portfolio-frontend/src/entry-server.tsx`.
- During `npm run build`, every static route (`/`, `/about`, `/services`, `/our-work`, `/pricing`, `/request-quote`, `/faq`, `/experience`, `/skills`, `/contact`, `/privacy-policy`, `/terms`) plus every published `/services/:slug` and `/projects/:slug` is rendered to static HTML at `dist/<route>/index.html`.
- Unknown routes are served `dist/404.html` with `noindex, nofollow` metadata.
- On the browser side, `src/main.tsx` hydrates the prerendered HTML via `ReactDOM.hydrateRoot(...)`, so visitors get instant first-paint HTML, full SEO tags on direct URL loads, and smooth client-side navigation.

---

## 8. Updating Content (Without Editing React Components)

Edit the corresponding file in `portfolio-frontend/src/content/` and run `npm run build`:

- **Services:** `src/content/services.ts` (automatically adds cards on `/services`, detail pages at `/services/<slug>`, and entries in `sitemap.xml`)
- **Projects / Case Studies:** `src/content/projects.ts` (automatically renders on `/our-work`, `/projects/<slug>`, and `sitemap.xml`; set `featured: true` to highlight on Home)
- **Team Members:** `src/content/team.ts` (renders on `/about` when non-empty and `published: true`)
- **Testimonials:** `src/content/testimonials.ts` (supports `WRITTEN` and `VIDEO` entries on `/our-work` and Home)
- **Pricing & Support Policies:** `src/content/pricing.ts`
- **FAQs:** `src/content/faqs.ts`
- **Company Info & Pillars:** `src/content/company.ts`
- **Process Steps / Milestones / Tech Stack:** `src/content/process.ts`, `src/content/experience.ts`, `src/content/skills.ts`

To temporarily hide any item without deleting it, set `published: false`.

---

## 9. Changing Email, WhatsApp & Phone Numbers

All contact details are configured in **one central file**: `portfolio-frontend/src/content/site-config.ts`.

Current configuration:
- **Company Email:** `velanture@gmail.com` (`contactEmail`)
- **WhatsApp Number:** `89217 87873` (`whatsappDisplay`), stored as digits with Indian country code `918921787873` (`whatsappNumber`)
- **Additional Phone Number:** `7631699493` (`secondaryPhone`), clickable via `tel:+917631699493` (`secondaryPhoneHref`)

### How WhatsApp & Email Links Work
- `src/utils/contact.ts` exposes `buildWhatsAppUrl(message?)` and `buildEmailUrl(subject?, body?)`.
- `buildWhatsAppUrl()` strips non-digits from `SITE_CONFIG.whatsappNumber` (`918921787873`) and generates `https://wa.me/918921787873?text=<URL_ENCODED_MESSAGE>`.
- `buildEmailUrl()` generates `mailto:velanture@gmail.com?subject=...&body=...`.
- Contextual helpers (`getServiceWhatsAppMessage`, `getProjectWhatsAppMessage`, etc.) pre-fill relevant project/service context when clicked from Service Detail pages, the Scope Builder (`/request-quote`), or `/contact`.

---

## 10. Deploying to Cloudflare Pages & Render Static Sites

Both platforms use the **exact same build settings** and deploy `portfolio-frontend/dist`:

| Setting | Value |
|---|---|
| **Root Directory** | `portfolio-frontend` |
| **Build Command** | `npm ci && npm run build` |
| **Build Output / Publish Directory** | `dist` |
| **Node Version** | `22` (set `NODE_VERSION=22` if the host defaults to an older Node) |

### Optional Build-Time Environment Variables
- `VITE_SITE_URL` — production `https://...` URL (used for `<link rel="canonical">`, Open Graph `og:url`, `sitemap.xml`, and `robots.txt`; defaults to `https://velanture.pages.dev`)
- `VITE_CONTACT_EMAIL` — overrides `velanture@gmail.com`
- `VITE_WHATSAPP_NUMBER` — overrides `918921787873`

See [DEPLOYMENT.md](./DEPLOYMENT.md) for custom domain and HTTPS setup steps.

---

## 11. Troubleshooting & Important Notes

- **`ERR_MODULE_NOT_FOUND` when running `validate-content.ts` or `npm test`:** Ensure you are running **Node 22+** and that relative imports inside `src/content/index.ts`, `src/content/services.ts`, and `src/utils/contact.ts` include explicit `.ts` extensions.
- **SSR Prerender Error in `Hero3DScene.tsx`:** Browser-only Three.js `<Canvas>` code must remain inside the `mounted` guard (`useEffect`), never executed during Node SSR.
- **Hydration Mismatch Warnings (`React #418`):** Hooks reading `window` or `localStorage` (`useViewportOrientation`, `useTheme`) must initialize with deterministic SSR defaults and sync inside `useEffect`.
- **No Backend / DB / Auth / Admin / Enquiry Storage:** If a future feature requires server-side form storage or an admin CMS, refer to the full-stack codebase preserved on `main` (`README.md`) rather than mixing backend dependencies into this static site.
