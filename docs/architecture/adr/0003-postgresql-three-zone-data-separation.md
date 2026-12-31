# ADR 0003: Separate Raw, Cleaned, and Analytics Zones in PostgreSQL

- **Status:** Accepted | **Date:** 2026-12-31

## Context
Overwriting uploaded rows in place prevents auditing seller disputes and replaying improved calculation rules.

## Decision
Maintain three logical zones: **Raw** (immutable), **Cleaned** (idempotent CDM), and **Analytics** (versioned, rebuildable calculations).

## Consequences
Full audit trail, deterministic recomputation, zero silent data loss, matching dashboard and export totals.
