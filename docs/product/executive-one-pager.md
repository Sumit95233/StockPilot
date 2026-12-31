# StockPilot — Executive One-Pager

> **The AI-powered operating intelligence platform for growing Indian businesses.**

## The Problem
Indian D2C brands and SMEs (Amazon, Flipkart, Myntra, Shopify, retail chains) track sales, returns, marketplace deductions, ads, and inventory in disconnected spreadsheets. Owners chase **gross revenue** while losing money silently to **RTO/COD failures**, **fee overcharges**, and **negative-CM3 ad spend**.

## The Solution
One modular platform covering **5 Core Intelligence Areas**:
1. **Sales Analytics** — Orders, AOV, net sales, channel mix, prepaid vs COD
2. **Expense & Profit Analytics** — Exact `Net → CM1 → CM2 → CM3`, break-even price, min ROAS, What-If Profit Simulator
3. **Inventory Analytics** — Multi-outlet stock cover, slow-movers, safety-stock ROP & PO planning *(SME expansion)*
4. **Transaction & Reconciliation** — Expected vs charged fees, refund mismatches, overdue payouts, claim-pack CSVs
5. **Business Intelligence & AI** — Grounded English/Hinglish Q&A, leakage ranking & weekly digest

## What Already Works Today
- **Web App (Next.js 15 + TypeScript + Recharts):** 14 interactive routes, 17 API routes, real HTTP `403` RBAC, drag-and-drop CSV auto-mapper, printable CA/Board PDF view, What-If Profit Simulator.
- **Python Data Engine (`Decimal` precision):** 31/31 unit, golden, drift-guard & E2E tests passing; **5,000 orders in `0.282s` with zero rounding drift**.
- **PostgreSQL 3-Zone Schema:** `core`, `raw`, `cleaned`, `analytics`, `ops` + RLS + Docker Compose bootstrap.
- **Verified Demo Outcome (`Kaveri Craft D2C`):** Diagnoses `-₹4,736.61` baseline CM3, pinpoints `COD RTO 22.2% vs Prepaid 0.0%` & bleeding SKUs, and models turnaround to **`+₹7,831.84` CM3** (`+₹12,568.45` profit unlocked!).

## Roadmap
**MVP CSV Proof (Now)** → **Managed Postgres + Auth & 2–3 Pilot Sellers** → **Marketplace API Sync (Shopify/Amazon/Flipkart/Myntra)** → **Multi-Outlet SME Retail Expansion**.
