# ADR 0004: CSV/XLSX Templates First, Marketplace APIs Later

- **Status:** Accepted | **Date:** 2026-12-31

## Context
Marketplace API onboarding (Amazon SP-API, Flipkart, Myntra, Shopify) requires OAuth approvals, rate-limit handling, and sync recovery before profitability rules are even verified.

## Decision
Ship 5 standard CSV/XLSX templates (`orders`, `returns`, `settlements`, `ad_spend`, `sku_costs`) first, prove accuracy with 2–3 pilot sellers, and add API connectors in Phase 5+.

## Consequences
Fastest path to real seller value; forces clean CDM and mapping contracts early.
