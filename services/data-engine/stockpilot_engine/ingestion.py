from __future__ import annotations

import csv
import hashlib
import io
from pathlib import Path

from .cleaning import normalize_header


def compute_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def read_csv_bytes(data: bytes) -> tuple[list[str], list[dict[str, str]]]:
    text = data.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        return [], []
    raw_headers = list(reader.fieldnames)
    norm_headers = [normalize_header(h) for h in raw_headers]
    rows: list[dict[str, str]] = []
    for raw_row in reader:
        normalized: dict[str, str] = {}
        for orig_h, norm_h in zip(raw_headers, norm_headers):
            if norm_h:
                val = raw_row.get(orig_h, "")
                normalized[norm_h] = "" if val is None else str(val).strip()
        if any(v != "" for v in normalized.values()):
            rows.append(normalized)
    return norm_headers, rows


def read_file_records(path: Path) -> tuple[str, list[str], list[dict[str, str]]]:
    raw_bytes = path.read_bytes()
    checksum = compute_sha256(raw_bytes)
    suffix = path.suffix.lower()
    if suffix == ".csv":
        headers, rows = read_csv_bytes(raw_bytes)
        return checksum, headers, rows
    if suffix in {".xlsx", ".xls"}:
        try:
            import pandas as pd  # type: ignore[import-untyped]
        except ImportError as exc:
            raise RuntimeError("XLSX requires: pip install pandas openpyxl") from exc
        df = pd.read_excel(path, dtype=str).fillna("")
        norm_headers = [normalize_header(str(c)) for c in df.columns]
        df.columns = norm_headers
        rows = [{k: str(v).strip() for k, v in rec.items()} for rec in df.to_dict(orient="records")]
        return checksum, norm_headers, rows
    raise ValueError(f"Unsupported file type: {suffix}")
