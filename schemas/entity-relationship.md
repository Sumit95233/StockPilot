# Entity-Relationship Diagram (Three-Zone PostgreSQL Model)

```mermaid
erDiagram
    WORKSPACES ||--o{ CHANNELS : configures
    WORKSPACES ||--o{ UPLOADS : owns
    WORKSPACES ||--o{ SKUS : tracks
    UPLOADS ||--o{ RAW_RECORDS : stores
    WORKSPACES ||--o{ ORDERS : has
    SKUS ||--o{ ORDER_ITEMS : referenced_by
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--o{ RETURNS : incurs
    ORDERS ||--o{ SETTLEMENTS : reconciled_with
    WORKSPACES ||--o{ AD_SPEND : spends
    SKUS ||--o{ AD_SPEND : attributed_to
    WORKSPACES ||--o{ PROFITABILITY_RESULTS : computes
    WORKSPACES ||--o{ RECONCILIATION_VARIANCES : detects
    WORKSPACES ||--o{ ALERTS : emits
```

Every table in the Raw, Cleaned, and Analytics zones is scoped by `workspace_id` for strict tenant isolation.
