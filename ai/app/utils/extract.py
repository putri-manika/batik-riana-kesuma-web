"""Ekstraksi slot sederhana berbasis regex + kamus kata kunci.

Kamus occasion/kategori/warna di bawah adalah ASUMSI TIM untuk prototype; nilai tujuannya
selalu nilai yang benar-benar ada di katalog (Kasual / Semi-Formal / Formal, dst.).
"""
from __future__ import annotations

import re

from app.utils.text import normalize

OCCASION_SYNONYMS = {
    "Formal": ["formal", "kondangan", "lamaran", "pernikahan", "nikahan", "resepsi", "akad",
               "wisuda", "acara resmi", "pesta", "gala", "kenegaraan", "wedding", "kawinan"],
    "Semi-Formal": ["semi formal", "semi-formal", "semiformal", "kantor", "kerja", "meeting",
                    "rapat", "arisan", "seminar", "office"],
    "Kasual": ["kasual", "casual", "santai", "jalan", "hangout", "sehari-hari", "sehari hari",
               "liburan", "nongkrong", "daily"],
}

CATEGORY_SYNONYMS = {
    "Kemeja Pria": ["kemeja pria", "kemeja laki", "baju pria", "pria", "laki-laki", "laki laki",
                    "cowok", "suami", "bapak", "men"],
    "Kemeja Wanita": ["kemeja wanita", "kemeja perempuan", "kemeja cewek"],
    "Blouse": ["blouse", "blus", "atasan"],
    "Dress": ["dress", "gaun", "tunik", "kaftan", "terusan"],
    "Outer / Blazer": ["outer", "blazer", "luaran", "cardigan", "kardigan"],
    "Kain": ["kain", "bahan batik", "jarik", "sarimbit", "kain panjang"],
    "Kebaya": ["kebaya"],
    "Shawl / Selendang": ["selendang", "shawl", "scarf", "stole", "syal", "slayer"],
}

# Nilai kanan = nilai colors_standardized di katalog
COLOR_SYNONYMS = {
    "Hitam": ["hitam", "black"], "Putih": ["putih", "white"], "Merah": ["merah", "red"],
    "Biru": ["biru", "blue", "indigo", "navy"], "Hijau": ["hijau", "green"],
    "Cokelat": ["cokelat", "coklat", "brown", "sogan"], "Abu-abu": ["abu-abu", "abu", "grey", "gray"],
    "Kuning": ["kuning", "yellow"], "Oranye": ["oranye", "orange", "jingga"],
    "Emas": ["emas", "gold"], "Merah Muda": ["merah muda", "pink"], "Ungu": ["ungu", "purple"],
    "Perak": ["perak", "silver"], "Tosca": ["tosca", "toska", "turquoise", "teal"],
}

SIZE_LABELS = ["XS", "S", "M", "L", "XL", "3L", "4L", "5L"]
_SIZE_ALIASES = {"XXL": "3L", "2XL": "3L", "XXXL": "4L", "3XL": "4L"}

_PRODUCT_ID = re.compile(r"\bBRK[-\s]?(\d{3})\b", re.IGNORECASE)
_MONEY = re.compile(
    r"(?:(?:rp|idr)\.?\s*)?(\d+(?:[.,]\d+)*)\s*"
    r"(jutaan|juta|jt|millions|million|mio|mil|mn|m|ribuan|ribu|rb|thousand|k)?\b", re.IGNORECASE)
_MILLION = {"jutaan", "juta", "jt", "millions", "million", "mio", "mil", "mn", "m"}
_THOUSAND = {"ribuan", "ribu", "rb", "thousand", "k"}
# "m"/"mn" juga bisa berarti meter atau ukuran M: dianggap juta hanya bila ada tanda uang/budget
_BUDGET_CUE = re.compile(r"\b(rp|idr|budget|budgetnya|anggaran|dana|under|below|less than|max|maks|maksimal|"
                         r"di ?bawah|kurang dari|up to|sampai|paling mahal)\b", re.IGNORECASE)
_CHEST = re.compile(r"(?:lingkar\s*dada|\bld\b|\bdada\b)\D{0,12}?(\d{2,3}(?:[.,]\d)?)", re.IGNORECASE)
_HIP = re.compile(r"(?:lingkar\s*(?:panggul|pinggul)|\bpanggul\b|\bpinggul\b)\D{0,12}?(\d{2,3}(?:[.,]\d)?)",
                  re.IGNORECASE)


def _has(text: str, phrase: str) -> bool:
    return re.search(rf"(?<![a-z]){re.escape(phrase)}(?![a-z])", text) is not None


def extract_product_id(text: str) -> str | None:
    m = _PRODUCT_ID.search(text or "")
    return f"BRK-{m.group(1)}" if m else None


def _to_number(num: str) -> float:
    """'1,5' -> 1.5 ; '1.500.000' -> 1500000 ; '1.5' -> 1.5"""
    if re.fullmatch(r"\d{1,3}([.,]\d{3})+", num):
        return float(re.sub(r"[.,]", "", num))
    return float(num.replace(",", "."))


def extract_budget(text: str) -> int | None:
    """Ambil budget maksimum dalam rupiah. Hanya angka yang tampak sebagai uang."""
    t = (text or "").lower()
    best = None
    for m in _MONEY.finditer(t):
        raw, unit = m.group(1), (m.group(2) or "").lower()
        has_rp = m.group(0).strip().startswith(("rp", "idr"))
        try:
            val = _to_number(raw)
        except ValueError:
            continue
        if unit in {"m", "mn"} and not (has_rp or _BUDGET_CUE.search(t)):
            continue
        if unit in _MILLION:
            val *= 1_000_000
        elif unit in _THOUSAND:
            val *= 1_000
        elif not has_rp and val < 10_000:
            continue  # angka kecil tanpa satuan (mis. lingkar dada 96) bukan uang
        best = int(round(val)) if best is None else max(best, int(round(val)))
    return best


def _measure(pattern: re.Pattern, text: str) -> float | None:
    m = pattern.search(text or "")
    if not m:
        return None
    return float(m.group(1).replace(",", "."))


def extract_chest_cm(text: str) -> float | None:
    return _measure(_CHEST, text)


def extract_hip_cm(text: str) -> float | None:
    return _measure(_HIP, text)


_BARE_CM = re.compile(r"(?<![\d.,])(\d{2,3}(?:[.,]\d)?)(?!\d)")


def extract_bare_cm(text: str) -> float | None:
    if extract_product_id(text):
        return None
    nums = _BARE_CM.findall(text or "")
    return float(nums[0].replace(",", ".")) if len(nums) == 1 else None


def extract_size_label(text: str) -> str | None:
    """Label ukuran ditulis sebagai kata tersendiri, mis. 'ukuran L' / 'size XL'."""
    for tok in re.findall(r"\b[0-9]?[A-Za-z]{1,4}\b", text or ""):
        up = tok.upper()
        up = _SIZE_ALIASES.get(up, up)
        if up in SIZE_LABELS:
            # huruf tunggal (S/M/L) hanya diterima bila ditulis kapital atau didahului kata ukuran
            if len(tok) == 1 and not tok.isupper() and not re.search(
                    rf"(ukuran|size|uk)\s+{re.escape(tok)}\b", text, re.IGNORECASE):
                continue
            return up
    return None


def _first_key(text: str, table: dict[str, list[str]]) -> str | None:
    best, best_len = None, 0
    for key, words in table.items():
        for w in words:
            if _has(text, w) and len(w) > best_len:  # frasa terpanjang menang ("semi formal" > "formal")
                best, best_len = key, len(w)
    return best


def extract_occasion(text: str) -> str | None:
    return _first_key(normalize(text), OCCASION_SYNONYMS)


def extract_category(text: str) -> str | None:
    return _first_key(normalize(text), CATEGORY_SYNONYMS)


def extract_colors(text: str) -> list[str]:
    t = normalize(text)
    # "merah muda" tidak boleh ikut terbaca sebagai "merah"
    t_wo_pink = t.replace("merah muda", " ")
    found = []
    for key, words in COLOR_SYNONYMS.items():
        target = t if key == "Merah Muda" else t_wo_pink
        if any(_has(target, w) for w in words):
            found.append(key)
    return found


def extract_slots(text: str) -> dict:
    """Semua slot yang dapat dikenali dari satu pesan (nilai None tidak dikembalikan)."""
    slots = {
        "product_id": extract_product_id(text),
        "budget_max": extract_budget(text),
        "chest_cm": extract_chest_cm(text),
        "hip_cm": extract_hip_cm(text),
        "size": extract_size_label(text),
        "occasion": extract_occasion(text),
        "category": extract_category(text),
        "colors": extract_colors(text) or None,
    }
    return {k: v for k, v in slots.items() if v is not None}
