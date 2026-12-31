# Contributing to StockPilot

Thank you for helping build **StockPilot** — India's operating intelligence platform for growing businesses.

## Current Phase Guardrail

StockPilot is currently in **Phase 0 (Blueprint & Architecture)**.
Before writing application code, ensure the relevant metric definition, JSON schema, and CSV template are reviewed and frozen.

## Branching Strategy

- `main` — Protected source of truth (blueprint docs, frozen schemas, verified releases).
- Feature branches:
  - `docs/<topic>` — Documentation and blueprint updates
  - `schema/<entity>` — Data model or upload schema changes
  - `feat/<scope>` — Phase 1+ feature work
  - `fix/<scope>` — Bug fixes or metric discrepancy corrections
  - `chore/<scope>` — Tooling, CI, or housekeeping

## Commit Convention (Conventional Commits)

```text
<type>(<optional-scope>): <imperative summary>
```

Common types: `docs`, `schemas`, `templates`, `chore`, `ci`, `feat`, `fix`, `test`, `refactor`.

Examples:
- `docs(metrics): clarify partial return COGS reversal rule`
- `schemas(uploads): enforce ISO-8601 date format in orders schema`
- `fix(reconciliation): account for GST on marketplace commission`

## Accuracy Rules for Metric or Calculation Changes

Any change touching Net sales, CM1, CM2, CM3, RTO/COD impact, Fee Reconciliation, or CAC vs Revenue **must**:

1. Update [docs/metrics/metric-dictionary.md](docs/metrics/metric-dictionary.md) and [docs/metrics/calculation-rules.md](docs/metrics/calculation-rules.md).
2. Add or update golden test cases under `tests/golden-datasets/`.
3. Verify dashboard totals and exported report totals stay identical.
4. Keep repeated uploads idempotent (no double-counting).

## Pull Request Checklist

- Changes stay within the active implementation phase.
- No real customer files, PII, or credentials committed (`.env`, `.xlsx`, raw CSVs).
- JSON schemas and CSV templates pass `.github/workflows/repo-check.yml`.
- Docs and links stay accurate.
