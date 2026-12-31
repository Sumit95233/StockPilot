-- ============================================================================
-- StockPilot Migration 0003: Auth Password Index & Serverless State Cache
-- Keeps normalized SQL tables (`core`, `raw`, `cleaned`, `analytics`, `ops`)
-- as the audited record AND provides a single-round-trip JSON read model per
-- workspace for fast Vercel serverless cold starts.
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_users_email_lower ON core.users (LOWER(email));

CREATE TABLE IF NOT EXISTS analytics.workspace_state_cache (
    workspace_id UUID PRIMARY KEY REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    state_json   JSONB NOT NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE analytics.workspace_state_cache ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON analytics.workspace_state_cache;
CREATE POLICY tenant_isolation ON analytics.workspace_state_cache
    USING (workspace_id = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid);
