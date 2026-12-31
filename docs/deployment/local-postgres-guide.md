# Local 3-Zone PostgreSQL Guide (Docker)

Boot a local PostgreSQL 16 instance pre-loaded with StockPilot's `core`, `raw`, `cleaned`, `analytics`, and `ops` schemas, indexes, Row-Level Security (RLS) policies, and synthetic demo seed:

```bash
docker compose up -d postgres
```

Verify schemas & seeded SKU count:

```bash
docker exec -it stockpilot-postgres psql -U postgres -d stockpilot_dev -c "\dn"
docker exec -it stockpilot-postgres psql -U postgres -d stockpilot_dev -c "SELECT sku, unit_cogs FROM cleaned.skus;"
```

Stop and reset (wipes local data volume):

```bash
docker compose down -v
```
