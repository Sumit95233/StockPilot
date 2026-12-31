"""End-to-end live smoke verification script for any running StockPilot instance."""
from __future__ import annotations

import argparse
import csv
import http.cookiejar
import io
import json
import urllib.error
import urllib.request


def run_smoke(base: str) -> None:
    def get(path: str) -> str:
        with urllib.request.urlopen(base + path, timeout=15) as r:
            assert r.status == 200, f"GET {path} -> {r.status}"
            return r.read().decode("utf-8")

    def send(method: str, path: str, body: dict, opener=None) -> tuple[int, dict]:
        req = urllib.request.Request(
            base + path,
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method=method,
        )
        fn = opener.open if opener else urllib.request.urlopen
        try:
            with fn(req, timeout=15) as r:
                return r.status, json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read().decode("utf-8"))

    routes = [
        "/overview", "/sales", "/profitability", "/inventory", "/reconciliation",
        "/leakage", "/insights", "/simulator", "/uploads", "/reports",
        "/reports/print", "/settings", "/help", "/welcome", "/login",
    ]
    for rt in routes:
        get(rt)

    health = json.loads(get("/api/health"))
    assert health["status"] == "ok"

    ov = json.loads(get("/api/analytics/overview?channel=myntra"))
    ex = list(csv.DictReader(io.StringIO(get("/api/reports/export?type=executive&channel=myntra"))))
    csv_net = float([r for r in ex if r["metric"] == "Net Sales (INR)"][0]["value"])
    assert csv_net == ov["summary"]["net_sales"], "Dashboard vs export slice mismatch"

    st_ask, d_ask = send("POST", "/api/insights/ask", {"question": "Kaunsa SKU loss mein hai?"})
    assert st_ask == 200 and "headline" in d_ask

    cj = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    send("POST", "/api/auth/session", {"email": "viewer@example.com", "role": "viewer"}, op)
    st_403, _ = send("POST", "/api/uploads", {"template_type": "orders", "csv_text": "a\n1"}, op)
    assert st_403 == 403, f"Expected 403 for viewer upload, got {st_403}"
    op.open(urllib.request.Request(base + "/api/auth/session", method="DELETE"), timeout=10)

    print(f"ALL SMOKE CHECKS PASSED against {base} ({len(routes)} routes + parity + Ask AI + RBAC 403)!")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--base-url", default="http://127.0.0.1:3000")
    run_smoke(ap.parse_args().base_url.rstrip("/"))
