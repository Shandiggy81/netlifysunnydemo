# SunStay Partner Intelligence Hub

Investor-grade, single-page outreach command center built with Next.js 16 (App Router), TypeScript, Tailwind, shadcn-style UI primitives, Recharts, Mapbox GL JS, OpenWeather, and OpenAI.

## Features
- **Partners home (/partners)**: search, segment filters, verified toggle, pipeline status cards, per-row status dropdowns, copy email draft, and exportable company packs. LocalStorage key: `sunstay_partner_hub_v1` (statuses + notes only).
- **Partner dashboard (/partner/[slug])**: Melbourne-time header, live weather snapshot, outreach kit (decision-maker + email draft copy), local notes editor, SunHour scoring per venue with 7-day chart, explainer accordion, Mapbox map with cached 10-minute heatmap overlay, and DEMO-only value preview fields.
- **Reply Analyzer (/reply-analyzer)**: paste a reply, optional company selector, CTA timeslot toggle, tone/concerns/suggestions, and three draft responses. Draft-only with rate-limited OpenAI Responses API and JSON schema validation.
- **Settings (/settings)**: environment key status, DEMO placeholder editor, hide-unverified toggle, and import/export JSON for all local data.
- **APIs**: `/api/weather` (OpenWeather with 5-minute cache + deterministic fallback) and `/api/analyze-reply` (OpenAI Responses API + in-memory IP rate limit).
- **Data ingest**: build-time script normalizes Google Drive inputs (when creds available) into `data/companies.seed.json`, merges decision-maker/email drafts, attaches research briefs, geocodes missing venues with Mapbox, and falls back to the included seed list.
 - **Mock mode**: set `MOCK_MODE=1` (default in `.env.example`) to run without API keys; all live calls are replaced with clearly labeled “Demo Mock” responses.

## Prerequisites
- Node 18+
- npm (bundled) or pnpm/bun/yarn
- API keys (set in `.env.local` or Vercel project):
  - `OPENAI_API_KEY`
  - `OPENAI_MODEL` (optional, defaults to `gpt-4o-mini`)
  - `OPENWEATHER_API_KEY` (server-side only)
  - `NEXT_PUBLIC_MAPBOX_TOKEN`
  - Optional Google Drive service account: `GOOGLE_SERVICE_ACCOUNT_KEY` (JSON string)
  - `MOCK_MODE` (use `1` to force deterministic mock weather, reply analysis, and map overlays)

## Local development
```bash
npm install
npm run ingest   # normalize data/companies.seed.json (uses Drive if configured, otherwise fallback seed)
npm run dev      # http://localhost:3000 -> redirects to /partners
```

## Quality checks
```bash
npm run lint
npm run typecheck
npm run build
```

## Deployment
- Vercel: connect the repo, add the environment variables above, and deploy. `npm run build` triggers the ingest step to refresh `data/companies.seed.json` and cache any Mapbox geocodes in `data/geocache.json`.
- Replit: import the repo, set environment variables in the Secrets panel, and run `npm run dev` or `npm run build && npm start` for preview.

## Data model
- Types live in `src/types.ts`.
- Seed output: `data/companies.seed.json` with `companies`, `extraProspects`, `generatedAt`.
- Geocoding cache: `data/geocache.json` (server-side only).

## Notes
- Timezone is forced to **Australia/Melbourne** for all formatting.
- Outreach is draft-only (no sends, no scheduling, no payments, no CRM writes).
- Value previews are labeled **DEMO** and editable in Settings.
