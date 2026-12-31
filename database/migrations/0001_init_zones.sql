-- ============================================================================
-- StockPilot Migration 0001: Three-Zone PostgreSQL Schema + Core & Ops
-- Follows ADR 0003: strict separation of raw, cleaned, and analytics zones.
-- Monetary columns use NUMERIC(14, 2) (never floating-point).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS raw;
CREATE SCHEMA IF NOT EXISTS cleaned;
CREATE SCHEMA IF NOT EXISTS analytics;
CREATE SCHEMA IF NOT EXISTS ops;

-- ----------------------------------------------------------------------------
-- CORE ZONE: Users, Workspaces, RBAC, Channels, Alert Thresholds
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS core.users (
    user_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT NOT NULL UNIQUE,
    full_name     TEXT NOT NULL,
    password_hash TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.workspaces (
    workspace_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                 TEXT NOT NULL,
    currency             CHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
    tax_basis            TEXT NOT NULL DEFAULT 'gst_exclusive'
                         CHECK (tax_basis IN ('gst_inclusive', 'gst_exclusive')),
    timezone             TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    fee_tolerance_inr    NUMERIC(10, 2) NOT NULL DEFAULT 2.00 CHECK (fee_tolerance_inr >= 0),
    fee_tolerance_pct    NUMERIC(6, 2) NOT NULL DEFAULT 1.00 CHECK (fee_tolerance_pct >= 0),
    rto_alert_pct        NUMERIC(6, 2) NOT NULL DEFAULT 20.00 CHECK (rto_alert_pct >= 0),
    refund_alert_pct     NUMERIC(6, 2) NOT NULL DEFAULT 15.00 CHECK (refund_alert_pct >= 0),
    settlement_sla_days  INTEGER NOT NULL DEFAULT 14 CHECK (settlement_sla_days >= 1),
    is_demo              BOOLEAN NOT NULL DEFAULT false,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS core.workspace_members (
    workspace_id UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES core.users(user_id) ON DELETE CASCADE,
    role         TEXT NOT NULL CHECK (role IN ('owner', 'analyst', 'viewer')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS core.channels (
    channel_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id         UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    platform             TEXT NOT NULL CHECK (platform IN ('amazon', 'flipkart', 'myntra', 'shopify', 'excel_billing', 'other')),
    display_name         TEXT NOT NULL,
    settlement_sla_days  INTEGER NOT NULL DEFAULT 14 CHECK (settlement_sla_days >= 1),
    is_active            BOOLEAN NOT NULL DEFAULT true,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, platform, display_name)
);

-- ----------------------------------------------------------------------------
-- RAW ZONE: Immutable Uploads, Row Payloads & Validation Errors
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS raw.upload_batches (
    upload_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id      UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    template_type     TEXT NOT NULL CHECK (template_type IN ('orders', 'returns', 'settlements', 'ad_spend', 'sku_costs')),
    original_filename TEXT NOT NULL,
    storage_key       TEXT NOT NULL,
    sha256_checksum   CHAR(64) NOT NULL,
    status            TEXT NOT NULL CHECK (status IN ('pending', 'validating', 'completed', 'completed_with_errors', 'failed', 'duplicate_file')),
    total_rows        INTEGER NOT NULL DEFAULT 0,
    valid_rows        INTEGER NOT NULL DEFAULT 0,
    duplicate_rows    INTEGER NOT NULL DEFAULT 0,
    rejected_rows     INTEGER NOT NULL DEFAULT 0,
    warning_rows      INTEGER NOT NULL DEFAULT 0,
    error_report_key  TEXT,
    uploaded_by       UUID REFERENCES core.users(user_id),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    processed_at      TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS raw.raw_upload_rows (
    raw_row_id    BIGSERIAL PRIMARY KEY,
    workspace_id  UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    upload_id     UUID NOT NULL REFERENCES raw.upload_batches(upload_id) ON DELETE CASCADE,
    row_number    INTEGER NOT NULL CHECK (row_number >= 1),
    payload       JSONB NOT NULL,
    ingested_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (upload_id, row_number)
);

CREATE TABLE IF NOT EXISTS raw.validation_errors (
    error_id       BIGSERIAL PRIMARY KEY,
    workspace_id   UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    upload_id      UUID NOT NULL REFERENCES raw.upload_batches(upload_id) ON DELETE CASCADE,
    row_number     INTEGER NOT NULL,
    severity       TEXT NOT NULL CHECK (severity IN ('ERROR', 'WARNING', 'INFO')),
    error_code     TEXT NOT NULL,
    column_name    TEXT,
    raw_value      TEXT,
    message        TEXT NOT NULL,
    suggested_fix  TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- CLEANED ZONE: Canonical Common Data Model (Idempotent Upserts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cleaned.skus (
    sku_record_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id    UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    sku             TEXT NOT NULL,
    product_name    TEXT NOT NULL DEFAULT '',
    category        TEXT NOT NULL DEFAULT '',
    unit_cogs       NUMERIC(14, 2) NOT NULL CHECK (unit_cogs >= 0),
    packaging_cost  NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (packaging_cost >= 0),
    gst_rate_pct    NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (gst_rate_pct >= 0 AND gst_rate_pct <= 100),
    hsn_code        TEXT,
    effective_from  DATE NOT NULL,
    effective_to    DATE,
    source_upload_id UUID REFERENCES raw.upload_batches(upload_id) ON DELETE SET NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, sku, effective_from),
    CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE TABLE IF NOT EXISTS cleaned.orders (
    order_record_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id                 UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    channel                      TEXT NOT NULL,
    order_id                     TEXT NOT NULL,
    order_item_id                TEXT NOT NULL DEFAULT '',
    order_date                   DATE NOT NULL,
    sku                          TEXT NOT NULL,
    product_name                 TEXT NOT NULL DEFAULT '',
    quantity                     INTEGER NOT NULL CHECK (quantity >= 1),
    payment_mode                 TEXT NOT NULL DEFAULT 'unknown' CHECK (payment_mode IN ('prepaid', 'cod', 'unknown')),
    gross_sales                  NUMERIC(14, 2) NOT NULL CHECK (gross_sales >= 0),
    seller_discount              NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (seller_discount >= 0),
    tax_amount                   NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (tax_amount >= 0),
    shipping_charged_to_customer NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (shipping_charged_to_customer >= 0),
    status                       TEXT NOT NULL CHECK (status IN ('placed', 'shipped', 'delivered', 'cancelled', 'rto', 'returned')),
    customer_id                  TEXT,
    is_new_customer              BOOLEAN,
    idempotency_key              TEXT NOT NULL,
    source_upload_id             UUID REFERENCES raw.upload_batches(upload_id) ON DELETE SET NULL,
    updated_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS cleaned.returns (
    return_record_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id          UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    channel               TEXT NOT NULL,
    return_id             TEXT NOT NULL,
    order_id              TEXT NOT NULL,
    order_item_id         TEXT NOT NULL DEFAULT '',
    return_date           DATE NOT NULL,
    sku                   TEXT NOT NULL,
    return_type           TEXT NOT NULL CHECK (return_type IN ('customer_return', 'rto', 'cancellation_refund')),
    quantity              INTEGER NOT NULL CHECK (quantity >= 1),
    refund_amount         NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (refund_amount >= 0),
    reverse_shipping_cost NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (reverse_shipping_cost >= 0),
    non_recoverable_fees  NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (non_recoverable_fees >= 0),
    stock_condition       TEXT NOT NULL DEFAULT 'unknown' CHECK (stock_condition IN ('sellable', 'damaged', 'lost', 'unknown')),
    reason                TEXT NOT NULL DEFAULT '',
    idempotency_key       TEXT NOT NULL,
    source_upload_id      UUID REFERENCES raw.upload_batches(upload_id) ON DELETE SET NULL,
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS cleaned.settlements (
    settlement_record_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id            UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    channel                 TEXT NOT NULL,
    settlement_id           TEXT NOT NULL,
    settlement_date         DATE NOT NULL,
    order_id                TEXT NOT NULL,
    order_item_id           TEXT NOT NULL DEFAULT '',
    gross_payment           NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    marketplace_commission  NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    fixed_closing_fee       NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    collection_payment_fee  NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    fulfilment_fee          NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    shipping_fee            NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    refund_deduction        NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    tcs_tds_withholding     NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    expected_total_fee      NUMERIC(14, 2),
    net_payout              NUMERIC(14, 2) NOT NULL,
    utr_reference           TEXT,
    idempotency_key         TEXT NOT NULL,
    source_upload_id        UUID REFERENCES raw.upload_batches(upload_id) ON DELETE SET NULL,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS cleaned.ad_spend (
    ad_record_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id           UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    spend_date             DATE NOT NULL,
    channel                TEXT NOT NULL,
    ad_platform            TEXT NOT NULL CHECK (ad_platform IN ('amazon_ads', 'flipkart_ads', 'myntra_ads', 'meta_ads', 'google_ads', 'other')),
    campaign_name          TEXT NOT NULL DEFAULT '',
    sku                    TEXT,
    spend_amount           NUMERIC(14, 2) NOT NULL CHECK (spend_amount >= 0),
    attributed_revenue     NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (attributed_revenue >= 0),
    attributed_orders      INTEGER NOT NULL DEFAULT 0 CHECK (attributed_orders >= 0),
    new_customers_acquired INTEGER,
    idempotency_key        TEXT NOT NULL,
    source_upload_id       UUID REFERENCES raw.upload_batches(upload_id) ON DELETE SET NULL,
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, idempotency_key)
);

-- ----------------------------------------------------------------------------
-- ANALYTICS ZONE: Versioned, Rebuildable Calculations (Dashboard == Exports)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS analytics.calculation_runs (
    run_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id   UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    metric_version TEXT NOT NULL DEFAULT '1.0',
    period_start   DATE NOT NULL,
    period_end     DATE NOT NULL,
    status         TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
    summary        JSONB NOT NULL DEFAULT '{}'::jsonb,
    started_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS analytics.profitability_sku (
    id                 BIGSERIAL PRIMARY KEY,
    run_id             UUID NOT NULL REFERENCES analytics.calculation_runs(run_id) ON DELETE CASCADE,
    workspace_id       UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    sku                TEXT NOT NULL,
    product_name       TEXT NOT NULL DEFAULT '',
    units_ordered      INTEGER NOT NULL DEFAULT 0,
    units_cancelled    INTEGER NOT NULL DEFAULT 0,
    units_returned     INTEGER NOT NULL DEFAULT 0,
    units_rto          INTEGER NOT NULL DEFAULT 0,
    gross_sales        NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    net_sales          NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    cogs               NUMERIC(14, 2),
    cm1                NUMERIC(14, 2),
    variable_fees      NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    cm2                NUMERIC(14, 2),
    ad_spend_direct    NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    ad_spend_allocated NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    cm3                NUMERIC(14, 2),
    rto_cod_impact     NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    fee_variance       NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    data_quality_flags TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS analytics.reconciliation_variances (
    id                  BIGSERIAL PRIMARY KEY,
    run_id              UUID NOT NULL REFERENCES analytics.calculation_runs(run_id) ON DELETE CASCADE,
    workspace_id        UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    channel             TEXT NOT NULL,
    order_id            TEXT NOT NULL,
    order_item_id       TEXT NOT NULL DEFAULT '',
    settlement_id       TEXT,
    match_level         TEXT NOT NULL CHECK (match_level IN ('order_item', 'order_fallback', 'unmatched')),
    status              TEXT NOT NULL CHECK (status IN ('MATCHED', 'OVERCHARGED', 'UNDERCHARGED', 'PENDING_SETTLEMENT', 'REFUND_MISMATCH', 'ORPHAN_SETTLEMENT')),
    expected_fee        NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    charged_fee         NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    fee_variance        NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    expected_payout     NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    actual_payout       NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    tcs_tds_withholding NUMERIC(14, 2) NOT NULL DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS analytics.leakage_exceptions (
    exception_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id            UUID NOT NULL REFERENCES analytics.calculation_runs(run_id) ON DELETE CASCADE,
    workspace_id      UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    code              TEXT NOT NULL,
    severity          TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
    entity_type       TEXT NOT NULL,
    entity_id         TEXT NOT NULL,
    estimated_impact  NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    priority_score    NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    what_happened     TEXT NOT NULL,
    why_it_happened   TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    acknowledged      BOOLEAN NOT NULL DEFAULT false,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- OPS ZONE: Alerts, Report Exports, Job Logs, Future API Sync Checkpoints
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ops.report_exports (
    export_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id  UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    run_id        UUID REFERENCES analytics.calculation_runs(run_id) ON DELETE SET NULL,
    report_type   TEXT NOT NULL,
    format        TEXT NOT NULL CHECK (format IN ('csv', 'xlsx', 'json')),
    storage_key   TEXT,
    created_by    UUID REFERENCES core.users(user_id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ops.job_runs (
    job_run_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id  UUID REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    job_type      TEXT NOT NULL CHECK (job_type IN ('upload_pipeline', 'daily_refresh', 'threshold_alerts', 'weekly_digest', 'api_sync')),
    status        TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
    metrics       JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    started_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ops.sync_checkpoints (
    checkpoint_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id    UUID NOT NULL REFERENCES core.workspaces(workspace_id) ON DELETE CASCADE,
    platform        TEXT NOT NULL,
    last_synced_at  TIMESTAMPTZ,
    cursor_token    TEXT,
    status          TEXT NOT NULL DEFAULT 'disabled',
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, platform)
);
