# Infina Web

Marketing website for Infina Finance, built with Next.js 15 (App Router), React 19 and TypeScript.
Converted from nine static HTML pages in `source-html/`.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm run start
npm run lint && npm run typecheck
```

Copy `.env.example` to `.env.local` to override `NEXT_PUBLIC_SITE_URL` and set the mail variables.

UAT on the AWS server under `/infina-new`: see [deploy/README.md](deploy/README.md) (`NEXT_PUBLIC_BASE_PATH`, pm2, nginx).

## Routes

| Route | Feature folder |
|---|---|
| `/` | `features/home` |
| `/about` | `features/about` |
| `/loan-against-securities` | `features/loan-against-securities` |
| `/las-calculators` | `features/las-calculators` |
| `/loan-against-property` | `features/loan-against-property` |
| `/lap-calculators` | `features/lap-calculators` |
| `/esop-financing` | `features/esop-financing` |
| `/esop-calculators` | `features/esop-calculators` |
| `/corporate-real-estate` | `features/corporate-real-estate` |
| `/blogs` | `features/blogs` (topic filter chips) |
| `/blogs/<article-slug>` (6 articles) | `features/blog-articles/<cre\|esop\|lap-how\|lap-vs-pl\|las-guide\|las-vs-lamf>` |
| `/author/infina` | `features/author` |
| `/careers` | `features/careers` |
| `/channel-partner` | `features/channel-partner` (application form) |
| `/contact` | `features/contact` |
| `/investor-relations` | `features/investor-relations` (tabs; 100+ documents in `public/docs/investor-relations`) |
| `/partner` | `features/partner` (LSPs and DLAs) |
| `/diwali-las-offer` | `features/diwali-las-offer` (campaign landing page) |
| `/privacy-policy`, `/terms-of-use`, `/cookie-policy`, `/disclaimer-mobile-app`, `/gst-registrations` | `features/<same name>` (legal pages with table of contents) |
| `POST /api/leads` | `app/api/leads/route.ts` |
| `POST /api/send-email` | `app/api/send-email/route.ts` (channel partner applications) |

## Structure

```
src/
  app/                 Routes only: thin page.tsx files re-export metadata and render a feature
  features/<page>/     index.tsx (page composition), metadata.ts, structured-data.ts, sections/*.tsx
  components/
    layout/            Header, Footer, PageShell, StickyCta
    v2/                Redesigned pages (home and the four product pages): V2Page frame, V2Behavior, sandbox,
                       scripts/<page>.ts (interaction scripts) and sections/ shared by several pages
    sections/          Sections identical on several pages (Trust, Safety)
    behaviors/         Client-side progressive enhancement for server-rendered markup
    seo/  icons/
  lib/                 calculators (pure, framework-free), validation, lead submission, xlsx-lite
  lib/server/          api-guard (origin, size, rate limit) and delivery (form webhook)
  config/              site constants, navigation, leadership-links
  hooks/  styles/
public/images/         Images extracted from the original pages
public/docs/           PDFs (privacy policy, charges, approved securities, terms) hosted locally
```

### Design notes

- **Server-first.** Page sections are server components. Only the header, footer, lead form, sticky CTA and
  the `components/behaviors/*` enhancers ship JavaScript.
- **Behaviours.** Calculators, tabs, carousel, the home service picker and the ESOP calculator enhance
  server-rendered markup. Their maths lives in `lib/calculators` as pure functions, which are easy to unit test.
- **Styles.** `styles/globals.css` holds the few global rules. Each page imports its own complete stylesheet,
  `styles/pages/<key>.css`, generated from the original page. Every rule is scoped with
  `:where([data-page="<key>"])` (set by `PageShell`), which adds no specificity, so cascade order and specificity
  match the original documents exactly and pages do not affect each other during client-side navigation.
- **Forms and leads.** Three forms exist: the "Check your eligibility" forms (the lead form in each redesigned page, and the home estimator's call-back step; see `components/v2/V2Behavior.tsx`
  ), the Diwali offer form and the channel partner application. All post JSON to `/api/leads` or
  `/api/send-email`. Both routes go through `lib/server/api-guard` (same-origin check, 8 KB body cap, per-IP rate
  limit, hidden spam-trap field) and are validated again on the server. Valid submissions are forwarded by
  `lib/server/delivery`, which e-mails every submission to `connect@infina.in` through Gmail SMTP (`SMTP_USER`, `SMTP_APP_PASSWORD`, `MAIL_TO`) and can also post to a CRM: set `FORM_WEBHOOK_URL` (and optionally `FORM_WEBHOOK_SECRET`, an HMAC signature) to the CRM
  or workflow endpoint. **Until it is set, submissions are only written to the server log.**
- **Content is now maintained in code.** The pages were bootstrapped from the original static HTML, and the
  generated files have since been edited by hand (no "To confirm" badges, FAQ accordions, hero slides, navigation).
  Do not re-run the one-time converter over them.
- **FAQs.** Every FAQ is a native `<details>` list that starts closed; `components/behaviors/faq` closes the other
  answers when one opens. Product, calculator, home and about pages share the same structure and styles.
- **Redesigned pages (home, LAS, ESOP, LAP, CRE).** Built from the design prototypes in `source-html/new`. Each page is
  server-rendered sections (`features/<page>/sections`, a few shared in `components/v2/sections`) plus one stylesheet
  `styles/v2/<page>.css` scoped to the page wrapper. Interactions (scroll animations, calculators, the 3D background,
  the lead form) come from `components/v2/scripts/<page>.ts`, ported from the prototype and run by
  `components/v2/sandbox.ts`, which scopes `document` to the page and removes every listener, frame and observer when the
  visitor leaves. The 3D library (`three`, r128) and each page script are lazy chunks loaded after hydration; the font
  (Plus Jakarta Sans) is self-hosted by `next/font`. First-screen content shows within 2.5 s even if scripts are slow
  (CSS safety animation), and below-the-fold content shows without JavaScript. Draft placeholders from the prototypes
  ("[Confirm]") were filled from the previous site or removed; the previous site's answers are in `faq-data.ts`.
  The header is one shared component, `components/v2/V2Header.tsx` (dropdowns on desktop, full-screen menu on phones,
  menu items from `config/navigation.ts`). The other pages (about, blogs, calculators, careers and so on) keep the
  previous design for now.
- **Security headers** are set in `next.config.ts` (CSP that only allows this origin, HSTS, `X-Frame-Options`,
  `nosniff`, referrer and permissions policies). Only `/channel-partner` may be framed, and only by infina.co.in.

## Known follow-ups

- **Set `FORM_WEBHOOK_URL`** in the hosting environment so form submissions reach Infina (see above).
- **LinkedIn profile of each leader** is still unknown (`config/leadership-links.ts`; the "LinkedIn Profile" link
  appears on /about once a URL is filled in).
- One investor document is still linked on `api.infina.co.in` (the host was unreachable when the PDFs were copied);
  download it into `public/docs/investor-relations/` and update the link on `/investor-relations`.
- Remaining external links are outbound navigation only: the loan application portal (`digilas.infina.co.in`),
  social sharing links, Google Maps and regulator websites. No third-party scripts, fonts, images or embeds load.
- `npm audit` still reports `next` (moderate) and the `postcss` copy bundled inside it (build time only). The fix is
  the Next.js 16 major upgrade, which should be planned and tested separately.
- The home hero artwork is a captured DOM snapshot (`features/home/sections/Hero.tsx`) and could become an SVG asset.
- Add unit tests for `lib/calculators` and an e2e smoke test per route.

## Deployment (Azure Pipelines → Azure App Service)

`azure-pipelines.yml` builds, verifies and deploys the site. `next.config.ts` sets `output: 'standalone'`, so the
pipeline ships a small self-contained server bundle (`node server.js`).

Pipeline stages:

1. **Build**: `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, then zips `.next/standalone`
   (plus `.next/static` and `public/`) and publishes it as the `drop` artifact. Runs on pull requests too.
2. **Deploy** (switched off by default, via the `deployToAzure` pipeline parameter, until Infina provides an Azure subscription): only for `main` (not PRs). Deploys the zip to a Linux App Service (Node 22 LTS) in the `production` environment.

One-time Azure DevOps setup:

1. Repos: add the Azure remote and push (`git remote add azure <clone-url>`, `git push -u azure main`).
2. Create an Azure Resource Manager **service connection** (Project settings → Service connections).
3. Create a **Linux Web App** (Node 22 LTS) in Azure.
4. Edit `azureServiceConnection` and `webAppName` in `azure-pipelines.yml`.
5. Pipelines → New pipeline → Azure Repos Git → *Existing Azure Pipelines YAML file* → `/azure-pipelines.yml`.
6. Optional: add an approval check on the `production` environment (Pipelines → Environments).

Local check of the production bundle:

```bash
npm run build
cp -r .next/static .next/standalone/.next/static && cp -r public .next/standalone/public
PORT=3000 HOSTNAME=0.0.0.0 node .next/standalone/server.js
```
