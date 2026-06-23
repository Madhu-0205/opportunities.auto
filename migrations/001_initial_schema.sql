CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

DO $$ BEGIN
  CREATE TYPE opportunity_type AS ENUM (
    'Internship', 'Job', 'Freelance', 'Hackathon', 'Scholarship',
    'Fellowship', 'Campus Ambassador', 'Competition', 'Workshop'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE moderation_status AS ENUM ('pending', 'approved', 'rejected', 'auto-approved');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  display_name text NOT NULL,
  base_url text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  last_collected_at timestamptz,
  last_success_at timestamptz,
  consecutive_failures integer NOT NULL DEFAULT 0,
  total_collected bigint NOT NULL DEFAULT 0,
  total_inserted bigint NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id text,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 300),
  company text NOT NULL CHECK (char_length(company) BETWEEN 1 AND 200),
  description text NOT NULL,
  summary text,
  type opportunity_type NOT NULL,
  category opportunity_type NOT NULL,
  location text,
  remote boolean NOT NULL DEFAULT false,
  stipend text,
  salary text,
  skills text[] NOT NULL DEFAULT '{}',
  tags text[] NOT NULL DEFAULT '{}',
  deadline timestamptz,
  apply_link text NOT NULL,
  normalized_apply_link text,
  source_name text NOT NULL,
  source_url text NOT NULL,
  logo_url text,
  verified boolean NOT NULL DEFAULT false,
  status moderation_status NOT NULL DEFAULT 'pending',
  metadata jsonb NOT NULL DEFAULT '{}',
  view_count bigint NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  search_vector tsvector
);

CREATE UNIQUE INDEX IF NOT EXISTS opportunities_apply_link_unique
  ON opportunities(normalized_apply_link);
CREATE UNIQUE INDEX IF NOT EXISTS opportunities_source_external_unique
  ON opportunities(source_name, external_id) WHERE external_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS opportunities_search_idx ON opportunities USING gin(search_vector);
CREATE INDEX IF NOT EXISTS opportunities_skills_idx ON opportunities USING gin(skills);
CREATE INDEX IF NOT EXISTS opportunities_title_trgm_idx ON opportunities USING gin(lower(title) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS opportunities_company_title_idx ON opportunities(lower(company), lower(title));
CREATE INDEX IF NOT EXISTS opportunities_feed_idx ON opportunities(status, category, created_at DESC);
CREATE INDEX IF NOT EXISTS opportunities_deadline_idx ON opportunities(deadline) WHERE deadline IS NOT NULL;
CREATE INDEX IF NOT EXISTS opportunities_location_idx ON opportunities(lower(location));

CREATE TABLE IF NOT EXISTS collection_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name text NOT NULL,
  status text NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
  collected_count integer NOT NULL DEFAULT 0,
  inserted_count integer NOT NULL DEFAULT 0,
  duplicate_count integer NOT NULL DEFAULT 0,
  invalid_count integer NOT NULL DEFAULT 0,
  error_message text,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS collection_runs_source_time_idx ON collection_runs(source_name, started_at DESC);

CREATE TABLE IF NOT EXISTS publication_events (
  id bigserial PRIMARY KEY,
  opportunity_id uuid NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  destination text NOT NULL DEFAULT 'campusconnect',
  status text NOT NULL CHECK (status IN ('published', 'failed')),
  response_code integer,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id bigserial PRIMARY KEY,
  opportunity_id uuid REFERENCES opportunities(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN ('view', 'created', 'expired', 'published')),
  category opportunity_type,
  source_name text,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
) ;

CREATE INDEX IF NOT EXISTS analytics_events_type_time_idx ON analytics_events(event_type, created_at DESC);

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS opportunities_updated_at ON opportunities;
CREATE TRIGGER opportunities_updated_at BEFORE UPDATE ON opportunities
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS sources_updated_at ON sources;
CREATE TRIGGER sources_updated_at BEFORE UPDATE ON sources
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Supabase/PostgREST-safe defaults. Service roles bypass RLS; configure user policies in CampusConnect.
ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS public_read_published_opportunities ON opportunities;
CREATE POLICY public_read_published_opportunities ON opportunities FOR SELECT
USING (status IN ('approved', 'auto-approved'));

CREATE OR REPLACE VIEW source_performance AS
SELECT s.name, s.display_name, s.enabled, s.last_success_at, s.consecutive_failures,
       s.total_collected, s.total_inserted,
       CASE WHEN s.total_collected = 0 THEN 0
            ELSE round((s.total_inserted::numeric / s.total_collected) * 100, 2) END AS insertion_rate
FROM sources s;

CREATE OR REPLACE VIEW opportunity_stats AS
SELECT count(*) AS total,
       count(*) FILTER (WHERE created_at >= now() - interval '24 hours') AS new_last_24h,
       count(*) FILTER (WHERE deadline < now()) AS expired,
       count(*) FILTER (WHERE status = 'pending') AS pending,
       count(*) FILTER (WHERE status IN ('approved', 'auto-approved')) AS published
FROM opportunities;

