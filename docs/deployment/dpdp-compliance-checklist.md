# India DPDP Act 2023 Readiness Checklist

Baseline engineering safeguards for handling Indian SME financial, seller, and customer-adjacent records:

- [ ] **Data Minimization:** Only collect fields required for profitability & reconciliation (`customer_id` may be hashed/pseudonymized).
- [ ] **Purpose Limitation:** Seller data is used strictly to generate that workspace's analytics, alerts, and exports.
- [ ] **Tenant Isolation:** PostgreSQL `workspace_id` RLS + private object storage prefixes + signed URLs (15-min TTL).
- [ ] **Owner Export Control:** One-click full JSON/CSV workspace backup (`/api/reports/export?type=backup`).
- [ ] **Owner Erasure Control:** Workspace reset/deletion purges DB rows and schedules object storage prefix purge.
- [ ] **Encryption:** TLS in transit, encrypted backups and OAuth tokens at rest (when API sync launches).
- [ ] **Breach Hygiene:** Structured logs exclude PII, secrets, and raw invoice payloads.
