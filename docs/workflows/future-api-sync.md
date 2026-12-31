# Future API Sync Design (Post-MVP — Phase 5+)

Deferred until CSV/XLSX profitability calculations are verified with 2–3 pilot sellers.

- **Planned connectors:** Shopify Admin API, Amazon SP-API, Flipkart Seller API, Myntra Partner API, Meta/Google/Amazon Ads, and Indian SME billing/POS bridges (Tally, Vyapar, Marg).
- **Guardrails:** Encrypted tokens at rest, writes directly into the **Raw Zone** (reusing the exact same validation/cleaning/calculation pipeline), natural-key duplicate protection, checkpoint sync logs, and rate-limit retry handling.
