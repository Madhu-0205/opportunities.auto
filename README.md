# opportunities.auto

A standalone TypeScript service that discovers, normalizes, enriches, validates, deduplicates, moderates, stores, and publishes opportunities to CampusConnect.

```text
Sources → Collectors → Normalizer → AI enrichment → Validation → Deduplication
        → PostgreSQL → Moderation → CampusConnect publisher
```

## Capabilities

- Modular AICTE, Unstop, career page, startup, scholarship, and hackathon connectors
- JSON-configured and external plugin collectors without core changes
- OpenAI-compatible structured enrichment with a no-AI fallback
- Apply URL, source ID, company/title, and PostgreSQL trigram duplicate detection
- BullMQ retries, concurrency controls, idempotent jobs, and isolated workers
- Hourly collection, daily link revalidation, and weekly expiration
- Moderation through `pending`, `approved`, `rejected`, and `auto-approved`
- Indexed full-text, skill, location, category, source, status, and active filters
- Source performance, creation/expiration, publication, and category-view analytics
- API/admin keys, timing-safe comparison, validation, rate limiting, security headers, and bounded bodies
- Supabase-compatible PostgreSQL migration and public-read RLS policy

## Quick start

```bash
cp .env.example .env
# Set API_KEY and ADMIN_API_KEY in .env
npm install
npm run migrate
npm run dev
```

Run `npm run worker:dev` separately. See [local setup](docs/SETUP.md) or [production deployment](docs/DEPLOYMENT.md). Docker users can run `docker compose up --build` after creating `.env`.

## API

Use `Authorization: Bearer <API_KEY>` for reads. Mutations require `ADMIN_API_KEY`.

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Dependency health |
| GET | `/opportunities` | API | Search/filter/paginate |
| GET | `/opportunities/:id` | API | Detail and view tracking |
| POST | `/opportunities` | Admin | Create |
| PUT | `/opportunities/:id` | Admin | Edit/moderate |
| DELETE | `/opportunities/:id` | Admin | Delete |
| GET | `/stats` | API | Aggregated analytics |
| GET | `/sources` | API | Source health/performance |
| POST | `/collect` | Admin | Queue collection |
| POST | `/revalidate` | Admin | Queue link checks |

Search example: `/opportunities?q=typescript+intern&skill=React&location=Bengaluru&category=Internship&remote=true&active=true&page=1&limit=20`.

## Development

```bash
npm run typecheck
npm test
npm run build
```

The API and scheduler run in `src/server.ts`; queue consumers run in `src/worker.ts`. Migrations are forward-only and recorded in `schema_migrations`.
