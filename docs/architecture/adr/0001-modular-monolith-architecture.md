# ADR 0001: Start with a Modular Monolith

- **Status:** Accepted | **Date:** 2026-12-31

## Context
StockPilot is targeting 2–3 initial pilot sellers. Microservices add deployment complexity and slow iteration without MVP benefit.

## Decision
Build one Next.js web/API application, one managed PostgreSQL database, one Python/Pandas processing pipeline, and clear internal module boundaries (`apps/web`, `services/data-engine`, `services/workers`, `database`).

## Consequences
Faster iteration, transactional clarity, lower cost; internal boundaries keep future extraction straightforward.
