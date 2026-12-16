"""Alternatif produk saat stok habis (maks. 3, semuanya berstok).

Urutan prioritas:
 1. model_group sama, warna utama berbeda
 2. kategori & warna utama sama, model_group berbeda
 3. kategori & occasion sama, harga paling dekat dengan produk awal
Catatan data: di katalog saat ini kategori dan model_group berpasangan 1:1, sehingga
prioritas 2 tidak menghasilkan kandidat (tetap diimplementasikan agar berlaku bila data bertambah).
"""
from __future__ import annotations

from app.services.data_store import DataStore
from app.services.product_service import card


def size_compatible(p: dict, size: str | None) -> bool | None:
    """True/False bila dapat dipastikan; None bila tidak dapat dipastikan (All Size)."""
    if not size:
        return True
    mode = p["size_mode"]
    if mode in {"standard_range", "single"}:
        return size in p["sizes_available"]
    if mode == "request_po":
        return True  # dibuat mengikuti size chart
    if mode == "all_size":
        return None
    return False  # kain


class AlternativeService:
    def __init__(self, store: DataStore, max_items: int = 3):
        self.store = store
        self.max_items = max_items

    def find(self, product_id: str, size: str | None = None) -> dict:
        origin = self.store.get(product_id)
        if not origin:
            raise KeyError(product_id)

        pool = [p for p in self.store.products if p["product_id"] != origin["product_id"] and p["stock"] > 0]
        picked: list[tuple[dict, str]] = []
        seen: set[str] = set()

        def add(cands: list[dict], reason_fn) -> None:
            for p in cands:
                if len(picked) >= self.max_items:
                    return
                if p["product_id"] in seen:
                    continue
                fit = size_compatible(p, size)
                if fit is False:
                    continue
                reason = reason_fn(p)
                if size and fit is None:
                    reason += f"; kecocokan ukuran {size} tidak dapat dipastikan (All Size)"
                picked.append((p, reason))
                seen.add(p["product_id"])

        by_price = lambda p: (abs(p["price_idr"] - origin["price_idr"]), p["product_id"])  # noqa: E731
        add(sorted([p for p in pool if p["model_group"] == origin["model_group"]
                    and p["color_primary"] != origin["color_primary"]], key=by_price),
            lambda p: f"Model sama dengan warna berbeda ({p['color_detail']})")
        add(sorted([p for p in pool if p["category"] == origin["category"]
                    and p["color_primary"] == origin["color_primary"]
                    and p["model_group"] != origin["model_group"]], key=by_price),
            lambda p: f"Kategori dan warna sama ({p['color_primary']}), model berbeda")
        add(sorted([p for p in pool if p["category"] == origin["category"]
                    and p["occasion"] == origin["occasion"]], key=by_price),
            lambda p: f"Kategori dan occasion sama ({p['occasion']}), harga terdekat")

        return {
            "product_id": origin["product_id"],
            "origin_stock_status": origin["stock_status"],
            "size_filter": size,
            "alternatives": [card(p, r) for p, r in picked],
            "found": bool(picked),
        }
