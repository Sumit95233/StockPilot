# Synthetic Sample Data Specification

> **Policy:** Only synthetic / anonymized demo datasets are allowed here. Never place real seller exports in Git.

Phase 2 will add a compact synthetic dataset covering:
- 4 channels (`amazon`, `flipkart`, `myntra`, `shopify`)
- Delivered prepaid orders, COD orders, partial cancellations, customer returns (sellable vs damaged), and RTOs
- Matched settlements, overcharged fee variance rows, delayed pending settlements, and orphan settlements
- Direct SKU ad spend + channel-level ad spend
- 1 intentionally unmatched SKU (`UNMATCHED_SKU`) and 1 negative-CM3 SKU (`NEG_MARGIN_SKU`)
