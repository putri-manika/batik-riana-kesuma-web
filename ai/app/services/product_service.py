"""Pencarian produk (ID / nama / konteks halaman detail) dan penyusunan fakta produk."""
from __future__ import annotations

import re

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.services.data_store import DataStore
from app.utils.extract import extract_product_id
from app.utils.text import normalize

# Panduan perawatan per produk tidak tercatat di katalog (100/100 kosong); yang tersedia
# hanya panduan umum UMKM di FAQ berikut.
GENERAL_CARE_FAQ_IDS = ["FAQ-018", "FAQ-019", "FAQ-020"]

# Kata generik yang tidak membedakan produk (muncul di hampir semua nama produk).
_GENERIC = {"batik", "riana", "kesuma", "atasan", "wanita", "kasual", "kerja", "katun", "berapa",
            "harga", "ada", "ini", "itu", "yang", "apa", "masih", "stok", "warna", "bahan", "ukuran"}


class ProductService:
    def __init__(self, store: DataStore, name_threshold: float = 0.35):
        self.store = store
        self.name_threshold = name_threshold
        docs = [normalize(f"{p['product_name']} {p['color_detail']}") for p in store.products]
        self._vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))
        self._matrix = self._vec.fit_transform(docs)

    # ---------- pencarian ----------
    def resolve(self, text: str, product_id: str | None = None) -> tuple[dict | None, str]:
        """Urutan: ID yang ditulis di teks -> product_id halaman detail -> kecocokan nama."""
        pid = extract_product_id(text)
        if pid:
            p = self.store.get(pid)
            return (p, "id_in_text") if p else (None, "unknown_id")
        if product_id:
            p = self.store.get(product_id.strip().upper())
            return (p, "context") if p else (None, "unknown_id")
        p = self.match_by_name(text)
        return (p, "name_match") if p else (None, "not_found")

    def match_by_name(self, text: str) -> dict | None:
        words = [w for w in normalize(text).split() if w not in _GENERIC and len(w) > 2]
        if not words:
            return None
        sims = cosine_similarity(self._vec.transform([" ".join(words)]), self._matrix)[0]
        best = int(sims.argmax())
        ranked = sorted(sims, reverse=True)
        # wajib cukup mirip DAN jelas lebih unggul dari kandidat kedua (hindari tebakan)
        if ranked[0] >= self.name_threshold and (len(ranked) < 2 or ranked[0] - ranked[1] >= 0.05):
            return self.store.products[best]
        return None

    def same_model_other_colors(self, product: dict) -> list[dict]:
        return [p for p in self.store.products
                if p["model_group"] == product["model_group"] and p["product_id"] != product["product_id"]
                and p["color_primary"] != product["color_primary"]]

    # ---------- fakta ----------
    def general_care(self) -> list[str]:
        out = []
        for fid in GENERAL_CARE_FAQ_IDS:
            f = self.store.faq_by_id(fid)
            if f:
                out.append(f["answer"])
        return out

    def facts(self, p: dict) -> dict:
        """Fakta terstruktur untuk template & prompt LLM. Nilai kosong ditulis eksplisit."""
        return {
            "product_id": p["product_id"],
            "nama": p["product_name"],
            "kategori": p["category"],
            "occasion": p["occasion"],
            "harga_idr": p["price_idr"],
            "harga_maks_idr": p["price_max_idr"],
            "harga_adalah_contoh": p["is_price_dummy"],
            "varian_harga": [{"varian": v["value"], "dimensi": v["dimension"], "harga_idr": v["price_idr"]}
                             for v in p["variants"]],
            "catatan_harga": p["price_note"],
            "warna": p["color_detail"],
            "ukuran_tersedia": p["sizes_available"],
            "keterangan_ukuran": p["size_detail"],
            "bahan": p["material"] or "TIDAK TERCATAT",
            "stok": p["stock"],
            "status_stok": p["stock_status"],
            "stok_adalah_simulasi": p["is_stock_dummy"],
            "bisa_pre_order": p["is_preorder_available"],
            "produk_set": p["is_set"],
            "perawatan_khusus_produk": p["care_instructions"] or "TIDAK TERCATAT",
            "perawatan_umum_umkm": self.general_care(),
        }


def card(p: dict, reason: str | None = None) -> dict:
    """Kartu produk ringkas untuk respons API."""
    return {
        "product_id": p["product_id"],
        "name": p["product_name"],
        "category": p["category"],
        "price_idr": p["price_idr"],
        "price_max_idr": p["price_max_idr"],
        "is_price_dummy": p["is_price_dummy"],
        "stock_status": p["stock_status"],
        "sizes_available": p["sizes_available"],
        "image_url": p["image_url"],
        "reason": reason,
    }


def format_rupiah(value: int) -> str:
    return "Rp" + f"{int(value):,}".replace(",", ".")


def price_label(d: dict, lang: str = "id") -> str:
    """Harga untuk ditampilkan dari produk atau kartu produk.

    Produk bervarian ditulis "mulai RpX"; harga contoh (is_price_dummy) diberi penanda agar tidak
    terbaca sebagai harga resmi.
    """
    text = format_rupiah(d["price_idr"])
    if d.get("price_max_idr", d["price_idr"]) > d["price_idr"]:
        text = ("mulai " if lang == "id" else "from ") + text
    if d.get("is_price_dummy"):
        text += " (harga contoh)" if lang == "id" else " (sample price)"
    return text


def price_note_key(p: dict) -> str:
    """Kunci template catatan sumber harga, sesuai kolom is_price_dummy dan data_source katalog."""
    if p["is_price_dummy"]:
        return "p_price_note_dummy"
    return "p_price_note" if p["data_source"].startswith("shopee") else "p_price_note_web"


def variant_items(p: dict) -> str:
    """'S (130 x 30 cm) Rp275.000, M (...) Rp375.000' dari tabel varian katalog."""
    out = []
    for v in p["variants"]:
        label = v["value"] + (f" ({v['dimension']})" if v["dimension"] else "")
        out.append(f"{label} {format_rupiah(v['price_idr'])}")
    return ", ".join(out)


def is_product_id(text: str) -> bool:
    return bool(re.fullmatch(r"BRK-\d{3}", (text or "").strip().upper()))


def display_name(p: dict) -> str:
    """Nama tampilan: segmen pertama product_name (nama Shopee memuat beberapa judul dipisah '|')."""
    return p.get("display_name") or p["product_name"].split("|")[0].strip()
