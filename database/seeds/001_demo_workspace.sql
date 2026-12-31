-- ==========================================================================
-- StockPilot Synthetic Demo Seed (DEVELOPMENT / STAGING ONLY!)
-- NEVER run this seed against a production customer database.
-- ==========================================================================
BEGIN;
INSERT INTO core.workspaces (workspace_id, name, currency, tax_basis, is_demo)
VALUES ('00000000-0000-0000-0000-000000000001', 'Kaveri Craft D2C (Demo)', 'INR', 'gst_exclusive', true)
ON CONFLICT (workspace_id) DO NOTHING;
INSERT INTO core.channels (workspace_id, platform, display_name, settlement_sla_days, is_active) VALUES ('00000000-0000-0000-0000-000000000001', 'amazon', 'Amazon India', 14, true) ON CONFLICT DO NOTHING;
INSERT INTO core.channels (workspace_id, platform, display_name, settlement_sla_days, is_active) VALUES ('00000000-0000-0000-0000-000000000001', 'flipkart', 'Flipkart', 14, true) ON CONFLICT DO NOTHING;
INSERT INTO core.channels (workspace_id, platform, display_name, settlement_sla_days, is_active) VALUES ('00000000-0000-0000-0000-000000000001', 'myntra', 'Myntra', 14, true) ON CONFLICT DO NOTHING;
INSERT INTO core.channels (workspace_id, platform, display_name, settlement_sla_days, is_active) VALUES ('00000000-0000-0000-0000-000000000001', 'shopify', 'Shopify D2C', 14, true) ON CONFLICT DO NOTHING;
INSERT INTO cleaned.skus (workspace_id, sku, product_name, category, unit_cogs, packaging_cost, gst_rate_pct, hsn_code, effective_from, effective_to) VALUES ('00000000-0000-0000-0000-000000000001', 'KC-KURTA-IND', 'Indigo Cotton Kurta', 'Apparel', 360.00, 22.00, 5, '6204', '2026-01-01', NULL) ON CONFLICT (workspace_id, sku, effective_from) DO NOTHING;
INSERT INTO cleaned.skus (workspace_id, sku, product_name, category, unit_cogs, packaging_cost, gst_rate_pct, hsn_code, effective_from, effective_to) VALUES ('00000000-0000-0000-0000-000000000001', 'KC-DUP-SLK', 'Banarasi Silk Dupatta', 'Apparel', 480.00, 25.00, 5, '6214', '2026-01-01', NULL) ON CONFLICT (workspace_id, sku, effective_from) DO NOTHING;
INSERT INTO cleaned.skus (workspace_id, sku, product_name, category, unit_cogs, packaging_cost, gst_rate_pct, hsn_code, effective_from, effective_to) VALUES ('00000000-0000-0000-0000-000000000001', 'KC-LAMP-BRS', 'Hammered Brass Table Lamp', 'Home Decor', 620.00, 45.00, 12, '9405', '2026-01-01', NULL) ON CONFLICT (workspace_id, sku, effective_from) DO NOTHING;
INSERT INTO cleaned.skus (workspace_id, sku, product_name, category, unit_cogs, packaging_cost, gst_rate_pct, hsn_code, effective_from, effective_to) VALUES ('00000000-0000-0000-0000-000000000001', 'KC-TOTE-JUT', 'Block-Print Jute Tote', 'Accessories', 190.00, 18.00, 12, '4202', '2026-01-01', NULL) ON CONFLICT (workspace_id, sku, effective_from) DO NOTHING;
INSERT INTO cleaned.skus (workspace_id, sku, product_name, category, unit_cogs, packaging_cost, gst_rate_pct, hsn_code, effective_from, effective_to) VALUES ('00000000-0000-0000-0000-000000000001', 'KC-MUG-CER', 'Jaipur Ceramic Mug Set', 'Kitchen', 240.00, 35.00, 12, '6912', '2026-01-01', NULL) ON CONFLICT (workspace_id, sku, effective_from) DO NOTHING;
INSERT INTO cleaned.skus (workspace_id, sku, product_name, category, unit_cogs, packaging_cost, gst_rate_pct, hsn_code, effective_from, effective_to) VALUES ('00000000-0000-0000-0000-000000000001', 'KC-SCARF-LIN', 'Handloom Linen Scarf', 'Accessories', 310.00, 15.00, 5, '6214', '2026-01-01', NULL) ON CONFLICT (workspace_id, sku, effective_from) DO NOTHING;
INSERT INTO cleaned.skus (workspace_id, sku, product_name, category, unit_cogs, packaging_cost, gst_rate_pct, hsn_code, effective_from, effective_to) VALUES ('00000000-0000-0000-0000-000000000001', 'KC-CANDLE-SOY', 'Sandalwood Soy Candle', 'Home Decor', 150.00, 20.00, 18, '3406', '2026-01-01', NULL) ON CONFLICT (workspace_id, sku, effective_from) DO NOTHING;
COMMIT;
