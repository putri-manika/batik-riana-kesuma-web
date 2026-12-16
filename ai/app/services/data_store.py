"""Memuat data/processed sekali saat start-up. Data hanya dibaca, tidak diubah."""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path


@dataclass
class DataStore:
    products: list[dict]
    faq: list[dict]
    size_charts: dict[str, list[dict]]

    def __post_init__(self) -> None:
        self.by_id = {p["product_id"]: p for p in self.products}

    def get(self, product_id: str | None) -> dict | None:
        return self.by_id.get((product_id or "").strip().upper())

    def faq_by_id(self, faq_id: str) -> dict | None:
        return next((f for f in self.faq if f["faq_id"] == faq_id), None)

    @classmethod
    def load(cls, data_dir: Path) -> "DataStore":
        def read(name: str):
            path = data_dir / name
            if not path.exists():
                raise FileNotFoundError(
                    f"{path} tidak ditemukan. Jalankan dulu: python scripts/prepare_data.py")
            return json.loads(path.read_text(encoding="utf-8"))

        return cls(products=read("catalog.json"), faq=read("faq.json"), size_charts=read("size_chart.json"))
