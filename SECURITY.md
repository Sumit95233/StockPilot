# Security & Data Privacy Policy

StockPilot processes sensitive commercial and financial data for Indian SMEs and e-commerce sellers (orders, margins, SKU costs, bank settlements, and ad spend). Security and tenant isolation are first-class requirements from Day 1.

## Reporting a Vulnerability

Do **not** open a public GitHub issue for security vulnerabilities.
Instead, contact the repository maintainer privately with:
- A concise description of the issue and affected component.
- Steps to reproduce (using synthetic data only — never real seller data).
- Potential impact (e.g., cross-tenant access, secret leak, unauthorized file access).

## Non-Negotiable Security Rules

1. **No Secrets in Git:** API tokens, database URLs, storage keys, webhook secrets, and `.env` files must never be committed. Use `.env.example` with placeholders only.
2. **No Customer Data in Git:** Raw seller uploads (`.csv`, `.xlsx`), settlement reports, or production exports must never enter version control.
3. **Strict Tenant Isolation:** Every database query and object storage path must be scoped by `workspace_id`.
4. **Environment Separation:** Development, demo/seed data, preview, and production environments must remain strictly isolated.
5. **Private File Storage:** Uploaded files and generated exports reside in private buckets accessed via short-lived signed URLs only.
6. **Data Export & Deletion:** Workspaces must support owner-initiated export and deletion of uploaded files and derived records (aligned with India's DPDP Act principles).
7. **Marketplace Tokens (Future API Sync):** OAuth tokens and API credentials must be encrypted at rest and never logged.
