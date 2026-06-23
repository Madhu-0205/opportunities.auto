# Production deployment

Run the API, worker, PostgreSQL, and Redis as separate managed services. Execute `npm run migrate:prod` as a release job before rolling out API and workers. Run at least two workers for availability; BullMQ coordinates leases and retries.

Required production controls:

- Store database, Redis, API, AI, and CampusConnect credentials in a secret manager.
- Use a pooled PostgreSQL connection string. For Supabase, use the transaction/session pooler URL appropriate to the workload and enable `DATABASE_SSL`.
- Keep Redis persistence enabled and use `noeviction`; BullMQ must not share an evicting cache.
- Terminate TLS at the load balancer, restrict CORS, rotate both API keys, and place `/collect` and `/revalidate` behind administrator access.
- Configure autoscaling on worker queue depth and API latency. Begin with 2 API replicas and 2 worker replicas.
- Alert on failed jobs, source consecutive failures, collection freshness, publication failures, PostgreSQL saturation, Redis memory, and API 5xx rate.
- Back up PostgreSQL with point-in-time recovery. Retain publication events and collection runs for audit; partition analytics monthly at higher volumes.

For 100,000+ records, the included GIN, trigram, feed, deadline, and source indexes cover the primary access paths. Review `EXPLAIN (ANALYZE, BUFFERS)` against real query distributions before adding indexes. Paginate all feeds and keep the 100-row API ceiling.

CampusConnect publishing uses the opportunity UUID as an idempotency key. The receiving endpoint should persist that key and return success for safe retries.
