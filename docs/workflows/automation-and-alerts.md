# Automation, Alerts & Report Delivery

1. **Upload automation:** Upload → validate → import valid rows → map to CDM → calculate → refresh dashboard.
2. **Scheduled refresh (daily):** Recalculate trailing 30/90-day window for late returns, settlements, and cost updates.
3. **Exception alerts:** Configurable thresholds for fee variance, RTO rate, refunds, negative-margin SKUs, and settlement delays (in-app + email in MVP; WhatsApp/Slack optional post-MVP).
4. **Report delivery:** Automated weekly profitability summary email + on-demand in-app CSV/XLSX export sourced from the same Analytics Zone queries as the dashboard.
5. **Reliability:** Idempotent job runs, exponential backoff retries, job logs, and manual re-run support.
