# Object Storage Layout & Data Retention

All uploaded files, validation error reports, and exported summaries live in a **private** bucket (no public-read).

```text
{bucket}/
├── raw/{workspace_id}/{year}/{month}/{upload_id}/{sanitized_filename}
├── errors/{workspace_id}/{upload_id}/rejected_rows.csv
├── exports/{workspace_id}/{export_id}/{report_type}_{date_range}.{ext}
└── templates/public/v1/{template_name}.csv
```

- Upload/download strictly via short-lived pre-signed URLs (15 min default TTL).
- Validate session + `workspace_id` membership before issuing every signed URL.
- Accepted formats: `.csv`, `.xlsx` (UTF-8 / BOM-safe), max 25 MB default.
- Proposed retention: raw uploads 24 months (or until workspace deletion), error reports 90 days, exports 30 days.
