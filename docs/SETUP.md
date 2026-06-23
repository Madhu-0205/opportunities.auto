# Local setup

1. Install Node.js 20+, PostgreSQL 15+ (with `pg_trgm`) and Redis 7+.
2. Copy `.env.example` to `.env`. Generate distinct random values of at least 16 characters for `API_KEY` and `ADMIN_API_KEY`.
3. Run `npm install`, then `npm run migrate`.
4. Start the API with `npm run dev` and the worker in a second process with `npm run worker:dev`.
5. Verify `GET http://localhost:3000/health`.

Alternatively, after creating `.env`, run `docker compose up --build`. The migration container runs before the API and worker.

## Source configuration

Built-in portal collectors remain disabled until their corresponding URL variable is provided; selectors on third-party sites change frequently and should be smoke-tested before enabling production schedules. Career pages are configured as JSON:

```json
[
  {
    "name": "acme-careers",
    "displayName": "Acme Careers",
    "url": "https://acme.example/jobs",
    "defaultCompany": "Acme",
    "selectors": {
      "item": ".job-card",
      "title": ".title",
      "location": ".location",
      "description": ".description",
      "applyLink": "a.apply"
    }
  }
]
```

Set this minified JSON in `CAREER_PAGE_SOURCES` or `STARTUP_CAREER_PAGE_SOURCES`.

## External connectors

An external ESM module may export a default collector, an array, or `collectors`. Add its absolute path to the comma-separated `COLLECTOR_MODULES` value. Each collector implements `name`, `displayName`, `sourceUrl`, `enabled`, `collect()`, `normalize()`, and `validate()`. This provides extension without editing core or registry code.
