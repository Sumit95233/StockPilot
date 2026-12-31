-- ============================================================================
-- StockPilot Migration 0002: Tenant Indexes & Row-Level Security (RLS)
-- Enforce workspace_id isolation at the PostgreSQL layer as defense-in-depth.
-- Set `app.current_workspace_id` per transaction from the authenticated server.
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_upload_batches_ws_checksum
    ON raw.upload_batches (workspace_id, sha256_checksum);
CREATE INDEX IF NOT EXISTS idx_validation_errors_upload
    ON raw.validation_errors (upload_id, severity);

CREATE INDEX IF NOT EXISTS idx_orders_ws_date_channel
    ON cleaned.orders (workspace_id, order_date, channel);
CREATE INDEX IF NOT EXISTS idx_orders_ws_sku
    ON cleaned.orders (workspace_id, sku);
CREATE INDEX IF NOT EXISTS idx_returns_ws_order
    ON cleaned.returns (workspace_id, channel, order_id);
CREATE INDEX IF NOT EXISTS idx_settlements_ws_order
    ON cleaned.settlements (workspace_id, channel, order_id);
CREATE INDEX IF NOT EXISTS idx_ad_spend_ws_date_channel
    ON cleaned.ad_spend (workspace_id, spend_date, channel);
CREATE INDEX IF NOT EXISTS idx_skus_ws_lookup
    ON cleaned.skus (workspace_id, sku, effective_from DESC);

CREATE INDEX IF NOT EXISTS idx_prof_sku_run ON analytics.profitability_sku (run_id, workspace_id);
CREATE INDEX IF NOT EXISTS idx_recon_var_run_status ON analytics.reconciliation_variances (run_id, status);
CREATE INDEX IF NOT EXISTS idx_leakage_run_priority ON analytics.leakage_exceptions (run_id, priority_score DESC);

-- Enable RLS across tenant-scoped tables
DO $$
DECLARE
    tbl RECORD;
BEGIN
    FOR tbl IN
        SELECT schemaname, tablename
        FROM pg_tables
        WHERE schemaname IN ('raw', 'cleaned', 'analytics', 'ops')
           OR (schemaname = 'core' AND tablename IN ('workspaces', 'channels'))
    LOOP
        EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', tbl.schemaname, tbl.tablename);
        EXECUTE format(
            'DROP POLICY IF EXISTS tenant_isolation ON %I.%I',
            tbl.schemaname, tbl.tablename
        );
        EXECUTE format(
            'CREATE POLICY tenant_isolation ON %I.%I USING (workspace_id = NULLIF(current_setting(''app.current_workspace_id'', true), '''')::uuid)',
            tbl.schemaname, tbl.tablename
        );
    END LOOP;
END
$$;
