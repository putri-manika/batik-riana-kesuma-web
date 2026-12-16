"""Rekomendasi ukuran berdasarkan size chart resmi UMKM (ukuran pakaian jadi).

Aturan: pilih ukuran TERKECIL dengan lingkar dada pakaian >= lingkar dada pelanggan + ease.
Untuk produk Dress, bila lingkar panggul diberikan, panggul diperiksa dengan prinsip sama.
Nilai ease adalah ASUMSI TIM (belum dikonfirmasi UMKM) dan selalu dilaporkan di respons.
"""
from __future__ import annotations

from app.services.data_store import DataStore

MIN_CM, MAX_CM = 50.0, 200.0
ASSUMPTION_LABEL = "Asumsi tim (belum dikonfirmasi UMKM)"


class SizeInputError(ValueError):
    pass


def _validate(name: str, value) -> float | None:
    if value is None or value == "":
        return None
    try:
        v = float(value)
    except (TypeError, ValueError):
        raise SizeInputError(f"{name} harus berupa angka dalam cm")
    if not (MIN_CM <= v <= MAX_CM):
        raise SizeInputError(f"{name} harus di antara {MIN_CM:g} dan {MAX_CM:g} cm")
    return v


class SizeHelper:
    def __init__(self, store: DataStore, ease_chest_cm: float, ease_hip_cm: float):
        self.store = store
        self.ease_chest = ease_chest_cm
        self.ease_hip = ease_hip_cm

    def _ease_info(self) -> dict:
        return {"chest_cm": self.ease_chest, "hip_cm": self.ease_hip, "label": ASSUMPTION_LABEL}

    def recommend(self, chest_cm, hip_cm=None, product_id: str | None = None,
                  gender: str | None = None) -> dict:
        chest = _validate("Lingkar dada", chest_cm)
        if chest is None:
            raise SizeInputError("Lingkar dada wajib diisi")
        hip = _validate("Lingkar panggul", hip_cm)

        product = None
        if product_id:
            product = self.store.get(product_id)
            if not product:
                raise SizeInputError(f"Produk {product_id} tidak ditemukan")

        base = {"product_id": product["product_id"] if product else None,
                "input": {"chest_cm": chest, "hip_cm": hip}, "ease": self._ease_info(), "notes": []}

        if product and product["size_mode"] == "fabric":
            return {**base, "supported": False, "recommended_size": None,
                    "message": "Produk kain tidak memakai size chart pakaian.",
                    "size_detail": product["size_detail"]}
        if product and product["size_mode"] != "all_size" and not product["chart_ref"]:
            return {**base, "supported": False, "recommended_size": None,
                    "message": (f"Produk kategori {product['category']} tidak memakai size chart pakaian. "
                                f"Keterangan ukuran: {product['size_detail']}."),
                    "size_detail": product["size_detail"]}
        if product and product["size_mode"] == "all_size":
            allsize = [r for ref in ("women_all_size_armhole", "women_all_size_armsleeves")
                       for r in self.store.size_charts.get(ref, [])]
            return {**base, "supported": False, "recommended_size": None,
                    "message": ("Produk ini berukuran All Size. Ukuran tidak dapat dihitung karena jenis "
                                "lengan (kerung lengan / tangan langsung) tidak tercatat untuk produk ini."),
                    "size_detail": product["size_detail"],
                    "all_size_reference": [{"size_label": r["size_label"], "chest_cm": r["chest_cm"]}
                                           for r in allsize]}

        if product:
            chart_ref = product["chart_ref"]
            assumed_gender = False
        else:
            g = (gender or "Perempuan").strip().capitalize()
            if g not in {"Perempuan", "Laki-laki"}:
                raise SizeInputError("gender harus 'Perempuan' atau 'Laki-laki'")
            chart_ref = "men_standard" if g == "Laki-laki" else "women_standard"
            assumed_gender = gender is None
        rows = self.store.size_charts[chart_ref]

        check_hip = hip is not None and product is not None and product["category"] == "Dress"
        if hip is not None and not check_hip:
            base["notes"].append("Lingkar panggul hanya diperiksa untuk produk Dress; tidak dipakai di sini.")
        if assumed_gender:
            base["notes"].append("Produk tidak disebutkan; memakai size chart perempuan.")

        target_chest = chest + self.ease_chest
        target_hip = (hip + self.ease_hip) if check_hip else None
        rec = None
        for r in rows:
            if r["chest_cm"] < target_chest:
                continue
            if target_hip is not None and (r["hip_cm"] is None or r["hip_cm"] < target_hip):
                continue
            rec = r
            break

        result = {**base, "supported": True, "chart_ref": chart_ref,
                  "target": {"chest_cm": target_chest, "hip_cm": target_hip}}
        if rec is None:
            biggest = rows[-1]
            return {**result, "recommended_size": None, "available": False,
                    "message": (f"Ukuran tubuh melebihi ukuran terbesar pada size chart "
                                f"({biggest['size_label']}, lingkar dada pakaian {biggest['chest_cm']:g} cm). "
                                "Silakan hubungi admin untuk pesanan khusus.")}

        if "chest_cm" in rec["needs_confirmation"]:
            result["notes"].append(f"Lingkar dada ukuran {rec['size_label']} masih perlu dikonfirmasi UMKM.")
        result.update({"recommended_size": rec["size_label"],
                       "garment": {"chest_cm": rec["chest_cm"], "hip_cm": rec["hip_cm"] if check_hip else None}})

        if product is None:
            result.update({"available": None,
                           "message": f"Saran ukuran berdasarkan size chart: {rec['size_label']}."})
            return result
        return {**result, **self._availability(product, rec["size_label"])}

    @staticmethod
    def _availability(product: dict, size: str) -> dict:
        mode, sizes = product["size_mode"], product["sizes_available"]
        if product["stock"] <= 0:
            return {"available": False, "message": f"Saran ukuran {size}, tetapi produk ini sedang habis."}
        if mode == "request_po":
            return {"available": True, "via_preorder": True,
                    "message": f"Saran ukuran {size}. Produk ini dibuat melalui pre-order mengikuti size chart."}
        if size in sizes:
            return {"available": True,
                    "message": f"Saran ukuran {size}, dan ukuran tersebut tercantum untuk produk ini."}
        return {"available": False,
                "message": (f"Saran ukuran {size}, tetapi produk ini hanya tersedia dalam ukuran "
                            f"{', '.join(sizes)}.")}
