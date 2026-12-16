"""Preprocessing teks yang SAMA untuk pelatihan dan inferensi."""
from __future__ import annotations

import re
import unicodedata

# Kamus singkatan chat yang umum (dibuat tim, bukan dari dataset). Kecil dan eksplisit.
SLANG = {
    "brp": "berapa", "brapa": "berapa", "hrg": "harga", "hrga": "harga",
    "gk": "tidak", "ga": "tidak", "gak": "tidak", "nggak": "tidak", "engga": "tidak", "tdk": "tidak",
    "yg": "yang", "utk": "untuk", "untk": "untuk", "dgn": "dengan", "sy": "saya", "aku": "saya",
    "ad": "ada", "bs": "bisa", "bsa": "bisa", "gmn": "bagaimana", "gimana": "bagaimana",
    "jt": "juta", "rb": "ribu",  # "min"/"mimin" sengaja TIDAK dipetakan ke "admin": itu sapaan, bukan permintaan admin
    "ukr": "ukuran", "sz": "size", "warnanya": "warna", "bahannya": "bahan", "harganya": "harga",
    "stoknya": "stok", "ready": "tersedia", "redy": "tersedia", "tq": "terima kasih", "thx": "terima kasih",
    "makasih": "terima kasih", "mksh": "terima kasih", "trims": "terima kasih",
    "graduation": "wisuda",
}

_URL = re.compile(r"https?://\S+")
_REPEAT = re.compile(r"(.)\1{2,}")  # "kakkkk" -> "kakk"
_NON_WORD = re.compile(r"[^0-9a-z\s,.\-]")


def normalize(text: str) -> str:
    """Huruf kecil, buang URL & simbol, batasi huruf berulang, ganti singkatan umum."""
    t = unicodedata.normalize("NFKC", text or "").lower()
    t = _URL.sub(" ", t)
    t = _REPEAT.sub(r"\1\1", t)
    t = _NON_WORD.sub(" ", t)
    tokens = [SLANG.get(tok, tok) for tok in t.split()]
    return " ".join(tokens).strip()


# ---------------- penyamaran nama produk untuk model intent ----------------
# Kata dari katalog yang MEMBAWA MAKSUD kalimat tidak disamarkan (atribut, occasion, ukuran, perawatan).
INTENT_KEEP_WORDS = frozenset({
    "bahan", "warna", "motif", "kain", "batik", "atasan", "baju", "panjang", "lengan", "leher", "perut",
    "pudar", "formal", "kasual", "casual", "kerja", "tulis",
    # kata Inggris/umum di nama produk yang juga dipakai pelanggan untuk menyatakan maksud
    # ("size S", "semi formal", "one set", "long sleeve", "cotton fabric", "jeans" = produk yang tidak dijual)
    "s", "semi", "with", "one", "set", "long", "sleeve", "collar", "men", "pakaian", "fabric", "cotton",
    "silk", "shirt", "jeans",
})
MASK_TOKEN = "produk"
# Warna yang juga nama barang di luar katalog (logam mulia): disamarkan hanya bila didahului warna dasar.
CONTEXT_COLORS = frozenset({"emas", "perak", "gold", "golden", "silver"})
BASE_COLORS = frozenset({"hitam", "putih", "biru", "kuning", "merah", "hijau", "cokelat", "coklat", "abu",
                         "oranye", "ungu", "pink", "muda", "tua", "navy", "indigo", "maroon", "tosca",
                         "black", "white", "blue", "green", "red", "brown"})
_WORD = re.compile(r"[a-z]+")


def build_product_vocab(catalog: list[dict], keep: frozenset = INTENT_KEEP_WORDS) -> frozenset:
    """Kata nama/warna/kategori/model produk dari katalog, dikurangi kata bermakna intent."""
    vocab: set[str] = set()
    for p in catalog:
        for f in ("product_name", "color_detail", "category", "model_group"):
            vocab |= set(_WORD.findall(normalize(str(p.get(f) or ""))))
    return frozenset(vocab - keep)


class ProductMasker:
    """normalize() lalu ganti kata nama produk dengan token 'produk'.

    Kosakata dibekukan saat training dan ikut tersimpan di file model, sehingga perubahan
    katalog di kemudian hari tidak mengubah perilaku model yang sudah dilatih.
    """

    def __init__(self, vocab: frozenset):
        self.vocab = frozenset(vocab)

    def __call__(self, text: str) -> str:
        t = normalize(text)
        words = _WORD.findall(t)
        keep = set()
        for i, w in enumerate(words):
            if w in CONTEXT_COLORS:
                # "emas"/"perak" hanya nama warna bila menempel pada warna lain ("hitam emas",
                # "putih-emas", "hitam dan perak"); "harga emas" / "kalung emas" bukan produk toko.
                prev = words[i - 2] if i >= 2 and words[i - 1] == "dan" else (words[i - 1] if i else "")
                if prev not in BASE_COLORS:
                    keep.add(i)
        idx = iter(range(len(words)))

        def repl(m: re.Match) -> str:
            i = next(idx)
            return MASK_TOKEN if m.group() in self.vocab and i not in keep else m.group()
        return _WORD.sub(repl, t)
