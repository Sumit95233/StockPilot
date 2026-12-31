# StockPilot Documentation Index

Single source of truth for **StockPilot** product planning, architecture, metric definitions, workflows, and release operations.

## Product
- [Vision & Mission](product/vision-and-mission.md) — Long-term Indian SME platform vision + MVP wedge alignment
- [Product Blueprint (31 Dec 2026)](product/product-blueprint.md) — Complete structured capture of the blueprint PDF
- [Five Core Intelligence Areas](product/five-core-areas.md) — Sales, Profit, Inventory, Reconciliation, BI & AI
- [User Personas](product/user-personas.md) — D2C sellers, multi-outlet retailers, wholesalers/distributors
- [Scope & Non-Goals](product/scope-and-non-goals.md) — Explicit MVP boundaries

## Architecture
- [System Overview](architecture/system-overview.md) — Modular monolith design & diagram
- [Data Flow Pipeline](architecture/data-flow-pipeline.md) — Raw → Cleaned → Calculated 3-zone separation
- [Tech Stack](architecture/tech-stack.md) — Layer-by-layer MVP technology choices
- [Storage & Retention](architecture/storage-and-retention.md) — Object storage prefixes, security & lifecycle
- [Multi-Tenancy & Auth](architecture/multi-tenancy-and-auth.md) — Workspace isolation, RBAC & secrets
- [Architecture Decision Records (ADRs)](architecture/adr/README.md)

## Metrics & Profitability Logic
- [Metric Dictionary (Frozen v1)](metrics/metric-dictionary.md) — Net sales, CM1/CM2/CM3, RTO/COD, Fees, CAC
- [Calculation Rules & Edge Cases](metrics/calculation-rules.md) — Returns, cancellations, GST, idempotency
- [Reconciliation Logic](metrics/reconciliation-logic.md) — Expected vs settlement-charged fees
- [Business Leakage Taxonomy](metrics/leakage-taxonomy.md) — Exception categories & severity thresholds

## Workflows & Automation
- [End-to-End Seller Journey](workflows/end-to-end-journey.md) — 6-step conceptual + 7-step operational flow
- [Validation & Error Reporting](workflows/validation-and-error-reporting.md) — Row validation rules & error CSV spec
- [Automation & Alerts](workflows/automation-and-alerts.md) — Daily refresh, alerts & weekly digest
- [Future API Sync Design](workflows/future-api-sync.md) — Post-MVP Shopify & marketplace connectors

## Roadmap & Operations
- [Implementation Phases (1–5)](roadmap/implementation-phases.md)
- [First-Release Checklist](roadmap/release-checklist.md)
- [Pilot Plan (2–3 Sellers)](roadmap/pilot-plan.md)
- [Environments & Release Flow](deployment/environments-and-release-flow.md)
- [Operations Runbook](deployment/operations-runbook.md)
- [Vercel Setup Guide](deployment/vercel-setup-guide.md)
- [API Contract Outline](api/api-contract-outline.md)

## Guides & Governance (Wave 3)
- [Hinglish Owner FAQ](product/hinglish-owner-faq.md) — Simple CM1/CM2/CM3, RTO, TCS/TDS & dedupe guide
- [Seller Channel Export Guide](workflows/channel-export-guide.md) — Export steps for Amazon, Flipkart, Myntra, Shopify & Tally/Vyapar
- [Canonical Error Code Catalog](api/error-codes.md) — Upload validation & HTTP API error codes
- [India DPDP Act Checklist](deployment/dpdp-compliance-checklist.md) — SME data privacy & portability readiness

## Wave 5 — API Specs & Operations
- [OpenAPI 3.1 Spec](api/openapi.yaml) — Full machine-readable API reference
- [Pilot Onboarding Playbook](deployment/pilot-onboarding-playbook.md) — Step-by-step guide for Sellers #1–#3
- [Local Docker Postgres Guide](deployment/local-postgres-guide.md) — One-command 3-zone DB setup
