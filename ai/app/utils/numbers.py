"""Pemeriksaan angka dan label ukuran pada jawaban terhadap fakta sumber.

Aturan: setiap angka (harga, stok, cm, dsb.) dan setiap label ukuran (XS..5L) yang muncul
di jawaban harus ada di fakta yang diberikan sistem. Dari pesan pelanggan, hanya ukuran tubuh
(lingkar dada/panggul dalam cm) yang boleh disebut ulang; angka lain dari pelanggan (mis. tebakan
harga "500 ribu kan?") TIDAK dianggap fakta.
"""
from __future__ import annotations

import re
from typing import Any, Iterable

from app.utils.extract import extract_chest_cm, extract_hip_cm

SIZE_LABELS = {"XS", "S", "M", "L", "XL", "3L", "4L", "5L"}

_PRODUCT_ID = re.compile(r"\bBRK-\d{3}\b", re.IGNORECASE)
_SIZE_TOKEN = re.compile(r"(?<![A-Za-z0-9])(XS|XL|3L|4L|5L|S|M|L)(?![A-Za-z0-9])")
_MONEY_WORD = re.compile(r"(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb)\b", re.IGNORECASE)
_NUMBER = re.compile(r"\d+(?:[.,]\d+)*")


def _parse_number(raw: str) -> float:
    if re.fullmatch(r"\d{1,3}([.,]\d{3})+", raw):  # pemisah ribuan
        return float(re.sub(r"[.,]", "", raw))
    return float(raw.replace(",", "."))


def numbers_in(text: str) -> set[float]:
    """Semua angka dalam teks, dinormalisasi (Rp1.225.000 -> 1225000, '1,5 juta' -> 1500000)."""
    t = _PRODUCT_ID.sub(" ", text or "")
    t = _SIZE_TOKEN.sub(" ", t)  # '3L' bukan angka 3
    out: set[float] = set()
    for m in _MONEY_WORD.finditer(t):
        mult = 1_000_000 if m.group(2).lower() in {"juta", "jt"} else 1_000
        out.add(round(_parse_number(m.group(1)) * mult, 2))
    t = _MONEY_WORD.sub(" ", t)
    for m in _NUMBER.finditer(t):
        try:
            out.add(round(_parse_number(m.group(0)), 2))
        except ValueError:
            continue
    return out


def sizes_in(text: str) -> set[str]:
    # Hanya label kapital yang berdiri sendiri; "S" di dalam kata tidak dihitung.
    return set(_SIZE_TOKEN.findall(text or ""))


def _walk(obj: Any) -> Iterable[str]:
    if isinstance(obj, dict):
        for v in obj.values():
            yield from _walk(v)
    elif isinstance(obj, (list, tuple, set)):
        for v in obj:
            yield from _walk(v)
    elif obj is not None and not isinstance(obj, bool):
        yield str(obj)


def allowed_from(facts: Any, user_text: str = "") -> tuple[set[float], set[str]]:
    nums: set[float] = {round(float(v), 2) for v in (extract_chest_cm(user_text), extract_hip_cm(user_text))
                        if v is not None}
    sizes: set[str] = set()
    for s in _walk(facts):
        nums |= numbers_in(s)
        sizes |= sizes_in(s)
        if isinstance(s, str) and s.strip().upper() in SIZE_LABELS:
            sizes.add(s.strip().upper())
    return nums, sizes


def check_numbers(reply: str, facts: Any, user_text: str = "") -> tuple[bool, list[str]]:
    """Return (lolos, daftar_angka_atau_ukuran_yang_tidak_ada_di_fakta)."""
    nums, sizes = allowed_from(facts, user_text)
    bad = [f"angka:{int(n) if n == int(n) else n}" for n in sorted(numbers_in(reply)) if n not in nums]
    bad += [f"ukuran:{s}" for s in sorted(sizes_in(reply)) if s not in sizes]
    return (not bad), bad
