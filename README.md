# Velanure — Static Company Website

Official static website for **Velanure**, a software development and digital solutions company building fast websites, online stores, and custom web applications.

## Architecture Overview

- **100% Static & Prerendered**: React 19 + TypeScript + Vite with build-time SSR prerendering (`dist/<route>/index.html`, `dist/404.html`, `dist/sitemap.xml`, `dist/robots.txt`).
- **Zero Backend / Zero Database / Zero Auth / Zero CMS**: All content lives in typed TypeScript files under `portfolio-frontend/src/content/` and is validated on every build.
- **Direct Customer Enquiries Only**: Visitors connect directly via pre-filled WhatsApp (`https://wa.me/...`) and `mailto:` links—no enquiry forms or personal data storage on the website.
- **Portable Free Static Hosting**: The exact same `portfolio-frontend/dist` build deploys to **Cloudflare Pages** or **Render Static Sites**.

## Local Development & Verification

```bash
cd portfolio-frontend
npm ci
npm run dev
```

### Quality & Build Commands

```bash
cd portfolio-frontend
npm run lint              # TypeScript typecheck + content validation
npm test                  # Unit tests (contact URLs, asset helpers, content selectors)
npm run build             # Validate content -> TypeScript -> Vite client + SSR prerender -> dist/
npm run preview           # Preview the production dist/ bundle locally
```

## Updating Content Without Editing UI Components

All website content is organized into dedicated files under `portfolio-frontend/src/content/`:

| Content Type | File |
|---|---|
| Company name, WhatsApp number, email, URLs | `portfolio-frontend/src/content/site-config.ts` |
| Company story, mission, values, pillars | `portfolio-frontend/src/content/company.ts` |
| Services & service detail guides | `portfolio-frontend/src/content/services.ts` |
| Projects & case studies | `portfolio-frontend/src/content/projects.ts` |
| Team member profiles | `portfolio-frontend/src/content/team.ts` |
| Client testimonials & video stories | `portfolio-frontend/src/content/testimonials.ts` |
| Pricing packages & support policies | `portfolio-frontend/src/content/pricing.ts` |
| Delivery process steps | `portfolio-frontend/src/content/process.ts` |
| Frequently asked questions | `portfolio-frontend/src/content/faqs.ts` |
| Team background & milestones | `portfolio-frontend/src/content/experience.ts` |
| Technical capabilities | `portfolio-frontend/src/content/skills.ts` |

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Cloudflare Pages and Render Static Sites setup.
