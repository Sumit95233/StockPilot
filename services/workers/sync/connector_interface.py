"""Abstract connector contract for Phase 5+ marketplace API sync (Shopify, Amazon, Flipkart, Myntra)."""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class SyncResult:
    platform: str
    stream: str
    records_fetched: int
    next_cursor: str | None


class MarketplaceConnector(ABC):
    """All future API sync workers write fetched payloads into the Raw Zone only."""

    platform: str

    @abstractmethod
    def fetch_orders(self, *, since_cursor: str | None = None) -> tuple[list[dict[str, Any]], SyncResult]:
        raise NotImplementedError

    @abstractmethod
    def fetch_returns(self, *, since_cursor: str | None = None) -> tuple[list[dict[str, Any]], SyncResult]:
        raise NotImplementedError

    @abstractmethod
    def fetch_settlements(self, *, since_cursor: str | None = None) -> tuple[list[dict[str, Any]], SyncResult]:
        raise NotImplementedError
