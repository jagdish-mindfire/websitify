# Websitify

Turn a Google Maps business listing into a polished, shareable website in seconds.

Paste your Google Maps business link → Websitify scrapes the public business
details (name, category, rating, address, hours, website) → an LLM (or a built-in
template) generates a complete responsive website → you get a live, shareable
preview.

> **Roadmap (v2):** chat-based customization — edit your generated site just by
> describing the changes you want.

## How it works

```
Google Maps URL
      │
      ▼
 scrapeBusiness()      src/lib/scraper.ts   (headless Chrome via puppeteer-core)
      │  → BusinessData
      ▼
 generateWebsite()     src/lib/llm.ts       (OpenAI gpt-5-nano, template fallback)
      │  → self-contained HTML
      ▼
 prisma.site.create()  src/lib/db.ts        (SQLite via Prisma)
      │
      ▼
 /sites/[slug]         served as raw HTML
```

## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript** + **Tailwind CSS v4**
- **OpenAI** `gpt-5-nano` for generation, with a deterministic template fallback
- **Prisma 7** + **SQLite** (better-sqlite3 driver adapter) for storage
- **puppeteer-core** driving system Chrome for scraping

## Getting started

```bash
npm install
cp .env.example .env       # then fill in OPENAI_API_KEY (optional)
npx prisma migrate dev     # create the local SQLite database
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No Google Maps link handy? Click **“Try it with a sample business”** to run the
full generate → preview flow against built-in sample data.

## Environment variables

| Variable         | Required | Description                                                        |
| ---------------- | -------- | ------------------------------------------------------------------ |
| `DATABASE_URL`   | yes      | SQLite connection string, e.g. `file:./dev.db`.                    |
| `OPENAI_API_KEY` | no       | Enables LLM generation. Without it, the built-in template is used. |
| `OPENAI_MODEL`   | no       | LLM model id. Defaults to `gpt-5-nano`.                            |
| `CHROME_PATH`    | no       | Path to a Chrome/Chromium binary for scraping. Auto-detected.     |

## Cost

Designed to run essentially free: scraping needs no paid API, storage is local
SQLite, and `gpt-5-nano` is OpenAI's cheapest tier (~$0.05 / 1M input tokens).
With no API key configured, generation is 100% free via the template.

## Notes & limitations

- Scraping relies on Google Maps' public DOM and is inherently best-effort; some
  fields (full weekly hours, photos, phone) may be partial depending on the listing.
- For production, point `DATABASE_URL` at a hosted database (the local SQLite
  file is ephemeral on serverless platforms) and provide a serverless-compatible
  Chromium (e.g. `@sparticuz/chromium`) for scraping.
