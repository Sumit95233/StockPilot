from __future__ import annotations

import csv
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "templates" / "sample-data"
PUBLIC = ROOT / "apps" / "web" / "public" / "templates"

SKU_ROWS = [
    ("KC-KURTA-IND", "Indigo Cotton Kurta", "Apparel", "360.00", "22.00", "5", "6204", "2026-01-01", ""),
    ("KC-DUP-SLK", "Banarasi Silk Dupatta", "Apparel", "480.00", "25.00", "5", "6214", "2026-01-01", ""),
    ("KC-LAMP-BRS", "Hammered Brass Table Lamp", "Home Decor", "620.00", "45.00", "12", "9405", "2026-01-01", ""),
    ("KC-TOTE-JUT", "Block-Print Jute Tote", "Accessories", "190.00", "18.00", "12", "4202", "2026-01-01", ""),
    ("KC-MUG-CER", "Jaipur Ceramic Mug Set", "Kitchen", "240.00", "35.00", "12", "6912", "2026-01-01", ""),
    ("KC-SCARF-LIN", "Handloom Linen Scarf", "Accessories", "310.00", "15.00", "5", "6214", "2026-01-01", ""),
    ("KC-CANDLE-SOY", "Sandalwood Soy Candle", "Home Decor", "150.00", "20.00", "18", "3406", "2026-01-01", ""),
]
# Intentionally omit KC-GIFT-BOX to trigger UNMATCHED_SKU warning (TC-07)!

PRICES = {
    "KC-KURTA-IND": 1299.00,
    "KC-DUP-SLK": 1699.00,
    "KC-LAMP-BRS": 1899.00,
    "KC-TOTE-JUT": 549.00,
    "KC-MUG-CER": 799.00,
    "KC-SCARF-LIN": 749.00,
    "KC-CANDLE-SOY": 499.00,
    "KC-GIFT-BOX": 899.00,
}
NAMES = {r[0]: r[1] for r in SKU_ROWS} | {"KC-GIFT-BOX": "Festive Gift Hamper (Unmapped SKU)"}

COMM_RATES = {"amazon": 0.14, "flipkart": 0.15, "myntra": 0.18, "shopify": 0.025}
SHIP_FEES = {"amazon": 68.00, "flipkart": 72.00, "myntra": 82.00, "shopify": 58.00}
CLOSING_FEES = {"amazon": 28.00, "flipkart": 25.00, "myntra": 30.00, "shopify": 0.00}


def write_csv(path: Path, headers: list[str], rows: list[list]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(headers)
        w.writerows(rows)


def generate() -> None:
    start = date(2026, 11, 25)
    channels = ["amazon", "flipkart", "myntra", "shopify"]
    sku_keys = ["KC-KURTA-IND", "KC-DUP-SLK", "KC-LAMP-BRS", "KC-TOTE-JUT", "KC-MUG-CER", "KC-SCARF-LIN", "KC-CANDLE-SOY", "KC-GIFT-BOX"]

    orders, returns, settlements, ads = [], [], [], []
    for i in range(1, 57):
        dt = start + timedelta(days=(i * 3) // 5)
        ch = channels[(i - 1) % 4]
        sku = sku_keys[(i * 3) % len(sku_keys)]
        if i in {6, 14, 22, 30, 38, 46}:
            sku = "KC-SCARF-LIN"  # Heavy volume on thin-margin scarf to create negative CM3
        if i in {12, 28}:
            sku = "KC-GIFT-BOX"   # Intentionally unmapped SKU
        qty = 2 if i % 9 == 0 else 1
        gross = round(PRICES[sku] * qty, 2)
        disc = round(gross * 0.08, 2) if i % 5 == 0 else 0.00
        net_pre = round(gross - disc, 2)
        tax = round(net_pre * 0.05, 2) if sku in {"KC-KURTA-IND", "KC-DUP-SLK", "KC-SCARF-LIN"} else round(net_pre * 0.12, 2)
        pay_mode = "cod" if (i % 3 == 0 or ch == "flipkart" and i % 2 == 0) else "prepaid"

        status = "delivered"
        if i in {5, 31}:
            status = "cancelled"
        elif i in {9, 15, 21, 27, 39, 45}:
            status = "rto"
            pay_mode = "cod"
        elif i in {11, 23, 35, 49}:
            status = "returned"

        oid = f"SP-{ch[:3].upper()}-{1000 + i}"
        iid = f"{oid}-1"
        orders.append([
            oid, iid, dt.isoformat(), ch, sku, NAMES[sku], qty, pay_mode,
            f"{gross:.2f}", f"{disc:.2f}", f"{tax:.2f}", "0.00", status,
            f"CUST-{100 + (i % 34)}", "true" if i <= 34 else "false",
        ])

        if status == "rto":
            cond = "damaged" if i in {9, 27} else "sellable"
            returns.append([
                f"RET-{1000 + i}", oid, iid, (dt + timedelta(days=5)).isoformat(), ch, sku,
                "rto", qty, f"{net_pre:.2f}", "85.00", "32.00", cond, "COD refused at doorstep",
            ])
        elif status == "returned":
            cond = "damaged" if i == 23 else "sellable"
            returns.append([
                f"RET-{1000 + i}", oid, iid, (dt + timedelta(days=7)).isoformat(), ch, sku,
                "customer_return", qty, f"{net_pre:.2f}", "74.00", "18.00", cond, "Size/colour mismatch",
            ])

        # Skip settlement on i in {4, 16, 20} (delivered >= 14 days ago -> PENDING_SETTLEMENT)
        if status != "cancelled" and i not in {4, 16, 20}:
            set_dt = min(date(2026, 12, 30), dt + timedelta(days=8))
            exp_comm = round(net_pre * COMM_RATES[ch], 2)
            exp_fixed = CLOSING_FEES[ch]
            exp_coll = round(net_pre * 0.015, 2) if pay_mode == "cod" else round(net_pre * 0.01, 2)
            exp_fulf = 22.00 if ch != "shopify" else 0.00
            exp_ship = SHIP_FEES[ch]
            expected_total = round(exp_comm + exp_fixed + exp_coll + exp_fulf + exp_ship, 2)

            # Inject realistic fee overcharges on 4 orders & 1 undercharge
            actual_comm = exp_comm
            actual_ship = exp_ship
            if i in {3, 13, 25, 41}:
                actual_ship = round(exp_ship + 48.00 if i != 25 else exp_ship + 62.50, 2)
            if i == 19:
                actual_comm = round(exp_comm - 24.00, 2)

            refund_ded = net_pre if status in {"rto", "returned"} else (net_pre if i == 17 else 0.00)  # i=17 -> REFUND_MISMATCH
            tcs_tds = round(net_pre * 0.01, 2) if ch != "shopify" else 0.00
            charged_total = round(actual_comm + exp_fixed + exp_coll + exp_fulf + actual_ship, 2)
            net_payout = round(net_pre - charged_total - refund_ded - tcs_tds, 2)
            settlements.append([
                f"SET-{2000 + i}", set_dt.isoformat(), ch, oid, iid,
                f"{net_pre:.2f}", f"{actual_comm:.2f}", f"{exp_fixed:.2f}", f"{exp_coll:.2f}",
                f"{exp_fulf:.2f}", f"{actual_ship:.2f}", f"{refund_ded:.2f}", f"{tcs_tds:.2f}",
                f"{expected_total:.2f}", f"{net_payout:.2f}", f"UTR202612{1000 + i}",
            ])

    # Add 1 orphan settlement (no matching order)
    settlements.append([
        "SET-9991", "2026-12-22", "amazon", "SP-AMZ-9991", "SP-AMZ-9991-1",
        "999.00", "139.86", "28.00", "9.99", "22.00", "68.00", "0.00", "9.99",
        "267.85", "721.16", "UTR2026129991",
    ])

    # Ad spend (mix of SKU-direct and channel-level)
    ad_specs = [
        ("2026-12-01", "amazon", "amazon_ads", "SP - Kurta Hero", "KC-KURTA-IND", 1850.00, 9600.00, 8, 6),
        ("2026-12-08", "amazon", "amazon_ads", "SP - Linen Scarf Push", "KC-SCARF-LIN", 4200.00, 3100.00, 4, 3),
        ("2026-12-15", "amazon", "amazon_ads", "SB - Brand Store", "", 1400.00, 5200.00, 5, 4),
        ("2026-12-05", "flipkart", "flipkart_ads", "PLA - Home Decor", "KC-LAMP-BRS", 1600.00, 7400.00, 4, 3),
        ("2026-12-18", "flipkart", "flipkart_ads", "PLA - General Catalog", "", 1250.00, 3900.00, 4, 3),
        ("2026-12-06", "myntra", "myntra_ads", "Myntra Silk Spotlight", "KC-DUP-SLK", 2100.00, 8400.00, 5, 4),
        ("2026-12-14", "myntra", "myntra_ads", "Myntra Scarf Clearance", "KC-SCARF-LIN", 2950.00, 2100.00, 3, 2),
        ("2026-12-04", "shopify", "meta_ads", "Meta D2C Prospecting", "", 2200.00, 11400.00, 9, 8),
        ("2026-12-16", "shopify", "google_ads", "Google Shopping Mugs", "KC-MUG-CER", 950.00, 4800.00, 6, 4),
    ]
    for row in ad_specs:
        ads.append([row[0], row[1], row[2], row[3], row[4], f"{row[5]:.2f}", f"{row[6]:.2f}", row[7], row[8]])

    headers = {
        "orders": ["order_id", "order_item_id", "order_date", "channel", "sku", "product_name", "quantity", "payment_mode", "gross_sales", "seller_discount", "tax_amount", "shipping_charged_to_customer", "status", "customer_id", "is_new_customer"],
        "returns": ["return_id", "order_id", "order_item_id", "return_date", "channel", "sku", "return_type", "quantity", "refund_amount", "reverse_shipping_cost", "non_recoverable_fees", "stock_condition", "reason"],
        "settlements": ["settlement_id", "settlement_date", "channel", "order_id", "order_item_id", "gross_payment", "marketplace_commission", "fixed_closing_fee", "collection_payment_fee", "fulfilment_fee", "shipping_fee", "refund_deduction", "tcs_tds_withholding", "expected_total_fee", "net_payout", "utr_reference"],
        "ad_spend": ["spend_date", "channel", "ad_platform", "campaign_name", "sku", "spend_amount", "attributed_revenue", "attributed_orders", "new_customers_acquired"],
        "sku_costs": ["sku", "product_name", "category", "unit_cogs", "packaging_cost", "gst_rate_pct", "hsn_code", "effective_from", "effective_to"],
    }

    datasets = {
        "orders": orders,
        "returns": returns,
        "settlements": settlements,
        "ad_spend": ads,
        "sku_costs": [list(r) for r in SKU_ROWS],
    }

    for name, rows in datasets.items():
        write_csv(OUT / f"sample_{name}.csv", headers[name], rows)
        write_csv(PUBLIC / f"sample_{name}.csv", headers[name], rows)
        write_csv(PUBLIC / f"{name}_template.csv", headers[name], [])

    print(f"Generated synthetic dataset: orders={len(orders)}, returns={len(returns)}, settlements={len(settlements)}, ads={len(ads)}, skus={len(SKU_ROWS)}")


if __name__ == "__main__":
    generate()
