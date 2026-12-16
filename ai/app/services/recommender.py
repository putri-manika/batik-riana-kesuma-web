"""Rekomendasi produk berbasis aturan (occasion + budget), dapat diperiksa ulang.

LLM TIDAK dipakai untuk memilih produk; LLM hanya boleh merapikan kalimat.
Alur: occasion & budget wajib (ditanyakan satu per satu) -> saring stok>0, occasion, budget,
kategori, ukuran -> urutkan: kecocokan warna, lalu motif, lalu harga terdekat dengan budget.
"""
from __future__ import annotations

from app.services.alternatives import size_compatible
from app.services.data_store import DataStore
from app.services.product_service import card, price_label
from app.services.size_helper import SizeHelper, SizeInputError
from app.utils.text import normalize

# Kata motif/model yang benar-benar muncul di nama produk katalog
MOTIF_WORDS = ["parang", "truntum", "gurdo", "wahyu tumurun", "sarimbit", "encim", "stripe",
               "indigo", "sogan", "payet", "brokat", "aplikasi", "polos", "sutra", "janggan", "hibiscus",
               "hokokai", "kerancang", "lasem", "monochrome", "wayang"]

REQUIRED_ORDER = ["occasion", "budget_max"]


def extract_motifs(text: str) -> list[str]:
    t = normalize(text)
    return [m for m in MOTIF_WORDS if m in t]


class Recommender:
    def __init__(self, store: DataStore, size_helper: SizeHelper, max_items: int = 3):
        self.store = store
        self.size_helper = size_helper
        self.max_items = max_items

    def missing_slot(self, slots: dict) -> str | None:
        return next((k for k in REQUIRED_ORDER if not slots.get(k)), None)

    def recommend(self, slots: dict) -> dict:
        missing = self.missing_slot(slots)
        if missing:
            return {"status": "need_slot", "missing": missing, "products": []}

        occasion, budget = slots["occasion"], int(slots["budget_max"])
        category, size = slots.get("category"), slots.get("size")
        chest = slots.get("chest_cm")
        colors = set(slots.get("colors") or [])
        motifs = set(slots.get("motifs") or [])

        base = [p for p in self.store.products if p["stock"] > 0 and p["occasion"] == occasion]
        if category:
            base = [p for p in base if p["category"] == category]
        in_budget = [p for p in base if p["price_idr"] <= budget]

        fitted: list[tuple[dict, str | None]] = []
        for p in in_budget:
            note = None
            if chest:
                try:
                    r = self.size_helper.recommend(chest, product_id=p["product_id"])
                except SizeInputError:
                    r = {"supported": False}
                if not r.get("supported"):
                    if p["size_mode"] != "all_size":
                        continue  # kain / selendang: bukan pakaian berukuran badan
                    note = "ukuran All Size, kecocokan tidak dapat dipastikan"
                elif not r.get("available"):
                    continue
                else:
                    note = f"saran ukuran {r['recommended_size']}"
            elif size:
                fit = size_compatible(p, size)
                if fit is False:
                    continue
                if fit is None:
                    note = f"kecocokan ukuran {size} tidak dapat dipastikan (All Size)"
            fitted.append((p, note))

        def score(item):
            p, _ = item
            name = normalize(p["product_name"] + " " + p["color_detail"])
            color_hit = len(colors & set(p["colors_standardized"]))
            motif_hit = sum(1 for m in motifs if m in name)
            return (-color_hit, -motif_hit, budget - p["price_idr"], p["product_id"])

        ranked = sorted(fitted, key=score)[: self.max_items]
        items = []
        for p, note in ranked:
            parts = [f"occasion {p['occasion']}", f"harga {price_label(p)} sesuai budget"]
            if colors & set(p["colors_standardized"]):
                parts.append("warna sesuai preferensi")
            if note:
                parts.append(note)
            items.append(card(p, "; ".join(parts)))

        return {
            "status": "ok" if items else "empty",
            "products": items,
            "counts": {"occasion_and_category_in_stock": len(base), "within_budget": len(in_budget),
                       "after_size_filter": len(fitted)},
            "cheapest_matching_price": min((p["price_idr"] for p in base), default=None),
        }
