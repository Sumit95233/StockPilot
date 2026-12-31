from __future__ import annotations

import json
from pathlib import Path

from .cleaning import normalize_header


def apply_column_mapping(row: dict[str, str], mapping: dict[str, str]) -> dict[str, str]:
    normalized = {normalize_header(k): v for k, v in row.items()}
    if not mapping:
        return normalized
    out = dict(normalized)
    for raw_col, canonical_col in mapping.items():
        raw_key = normalize_header(raw_col)
        if raw_key in normalized and canonical_col not in out:
            out[canonical_col] = normalized[raw_key]
    return out


def load_platform_mapping(mapping_dir: Path, platform: str, template_type: str) -> dict[str, str]:
    path = mapping_dir / f"{platform}.mapping.json"
    if not path.is_file():
        return {}
    return dict(json.loads(path.read_text(encoding="utf-8")).get("templates", {}).get(template_type, {}))
