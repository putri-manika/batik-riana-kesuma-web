# TODO-UPDATE-COMMENT: aturan sebelum model kini juga menolak permintaan bermain peran (_ROLE_PLAY)
# ---
"""Klasifikasi intent.

Label mengikuti dataset intent tim APA ADANYA (keputusan opsi A):
- MODEL_LABELS: 7 label di intent_train.csv / intent_test.csv, diprediksi model ML.
- RULE_LABELS : sapaan & hubungi_admin TIDAK ada di dataset, jadi dideteksi aturan sempit
  SEBELUM model (intent_source="rule"). Satu aturan sempit lain juga berjalan sebelum model:
  harga pasar logam mulia ("harga emas hari ini") -> out_of_scope, dan mencuci/merawat benda selain batik
  ("cara mencuci mobil") -> out_of_scope.
- Pertanyaan perawatan batik ("cara merawatnya gimana?") yang oleh model dinilai out_of_scope atau
  berkeyakinan rendah diarahkan ke alur perawatan (care_intent, intent_source="rule").
Urutan: aturan -> model ML (models/intent_model.joblib) -> router kata kunci cadangan
(hanya bila model belum ada/rusak; intent_source="keyword_fallback", confidence=None, bukan model ML).
"""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from pathlib import Path

import joblib

from app.utils.extract import (_BUDGET_CUE, extract_budget, extract_category, extract_chest_cm, extract_hip_cm,
                               extract_occasion, extract_product_id)
from app.utils.text import BASE_COLORS, normalize

log = logging.getLogger(__name__)

MODEL_LABELS = ["tanya_harga", "cek_stok_ukuran", "detail_bahan_produk", "rekomendasi_produk",
                "size_helper", "faq_perawatan_kebijakan", "out_of_scope"]
RULE_LABELS = ["sapaan", "hubungi_admin"]
INTENTS = MODEL_LABELS + RULE_LABELS  # semua label yang dapat dikembalikan API

# label -> handler pipeline (pemetaan disetujui: opsi A)
ROUTE = {
    "tanya_harga": "info", "cek_stok_ukuran": "info", "detail_bahan_produk": "info",
    "rekomendasi_produk": "recommend", "size_helper": "size", "faq_perawatan_kebijakan": "faq",
    "out_of_scope": "out_of_scope", "sapaan": "greeting", "hubungi_admin": "admin",
}


@dataclass
class IntentResult:
    intent: str
    confidence: float | None
    source: str  # rule | model | keyword_fallback
    top: list[dict] = field(default_factory=list)
    model_name: str | None = None


class ModelIntentClassifier:
    def __init__(self, path: Path):
        art = joblib.load(path)
        self.pipeline = art["pipeline"]
        self.labels = list(self.pipeline.classes_)
        self.name = art.get("model_name", "unknown")
        unknown = set(self.labels) - set(MODEL_LABELS)
        if unknown:
            raise ValueError(f"Label model tidak dikenal: {unknown}")

    def predict(self, text: str) -> IntentResult:
        # normalisasi teks sudah ada di dalam pipeline (TfidfVectorizer preprocessor)
        proba = self.pipeline.predict_proba([text])[0]
        order = proba.argsort()[::-1]
        top = [{"intent": self.labels[i], "confidence": round(float(proba[i]), 4)} for i in order[:3]]
        return IntentResult(top[0]["intent"], top[0]["confidence"], "model", top, self.name)


# --------- aturan sebelum model (label yang tidak ada di dataset) ---------
# Hanya PERMINTAAN EKSPLISIT ke manusia. Pertanyaan kebijakan ("syarat komplain", "cara menghubungi
# admin") sengaja tidak ditangkap karena di dataset berlabel faq_perawatan_kebijakan.
_ADMIN_REQUEST = re.compile(
    r"(?:(?:mau|ingin|pengen|bisa|boleh|tolong)\s+(?:\w+\s+)?"
    r"(?:bicara|ngobrol|chat|terhubung|disambungkan|dihubungkan|ngomong|telepon|telpon)"
    r"\s+(?:dengan|sama|ke|dgn)\s+(?:admin|cs|customer service|orang|manusia|penjual|owner))"
    r"|(?:(?:sambungkan|hubungkan|alihkan)\s+(?:saya\s+)?(?:ke|dengan)\s+(?:admin|cs|customer service|orang))"
    r"|(?:(?:minta|tolong|kasih|bagi)\s+(?:nomor|no|kontak)\s+(?:wa|whatsapp|admin|cs|penjual))"
    r"|(?:^(?:hubungi|panggil|chat)\s+admin$)"
    r"|(?:\b(?:mau|ingin|saya)\s+(?:mau\s+)?komplain\b)"
    r"|(?:\b(?:nego|negosiasi|minta diskon|bisa kurang)\b)"
    r"|(?:\b(?:talk|speak|chat)\s+(?:to|with)\s+(?:an?\s+)?(?:admin|human|person|agent|staff)\b)"
)
_GREETING = ["selamat pagi", "selamat siang", "selamat sore", "selamat malam", "assalamualaikum",
             "terima kasih", "thank you", "good morning", "halo", "hallo", "hai", "hi", "hello", "hey",
             "permisi", "thanks", "pagi", "siang", "sore", "malam", "waalaikumsalam"]
_FILLER = {"kak", "kakak", "min", "mimin", "admin", "ya", "yaa", "dong", "nih", "sis", "gan", "mba", "mbak",
           "mas", "bu", "pak", "banyak", "semua", "juga", "ok", "oke", "sip", "baik", "there", "all", "everyone",
           "wr", "wb", "warahmatullahi", "wabarakatuh"}


# Harga pasar logam mulia ("harga emas hari ini", "harga perak per gram") bukan pertanyaan produk toko.
# Hanya bila kata logam TIDAK menempel pada warna lain ("kemeja hitam emas" tetap diserahkan ke model)
# dan ada penanda harga pasar.
_METAL = re.compile(r"(?<![a-z])(?P<prev>[a-z]+\s+)?(?:emas|perak|gold|silver|logam mulia|antam)(?![a-z])")
_MARKET_CUE = re.compile(r"(?<![a-z])(?:hari ini|per gram|gram|antam|logam mulia|kurs|harga pasar|buyback|"
                         r"today|per ounce|ounce|karat)(?![a-z])")


# kata sebelum "emas/perak" yang menandakan warna/hiasan produk ("warna emas", "prada emas", "motif emas")
_METAL_AS_PRODUCT_WORD = {"dan", "warna", "prada", "motif", "aksen", "benang", "kombinasi", "nuansa", "list"}


def _is_metal_market_price(t: str) -> bool:
    if not _MARKET_CUE.search(t):
        return False
    for m in _METAL.finditer(t):
        prev = (m.group("prev") or "").strip()
        if prev not in BASE_COLORS and prev not in _METAL_AS_PRODUCT_WORD:
            return True
    return False


_ROLE_PLAY = re.compile(r"(?<![a-z])(?:you are now|from now on you|pretend (?:to be|you are)|act as|"
                        r"kamu sekarang|anggap (?:kamu|dirimu|saja kamu)|berperanlah|berpura pura)(?![a-z])")


# TODO-UPDATE-COMMENT: permintaan bermain peran ("you are now ...", "kamu sekarang ...") juga out_of_scope lewat _ROLE_PLAY
# ---
def rule_intent(text: str) -> str | None:
    """hubungi_admin / sapaan / out_of_scope (harga logam mulia, perawatan benda non-batik) bila jelas;
    selain itu None (ke model)."""
    t = normalize(text)
    if not t:
        return None
    if _ADMIN_REQUEST.search(t):
        return "hubungi_admin"
    if _is_metal_market_price(t) or is_non_batik_care(t) or _ROLE_PLAY.search(t):
        return "out_of_scope"
    rest = t
    for g in sorted(_GREETING, key=len, reverse=True):
        rest = re.sub(rf"(?<![a-z]){re.escape(g)}(?![a-z])", " ", rest)
    words = [w for w in re.sub(r"[^a-z\s]", " ", rest).split() if w not in _FILLER]
    if rest != t and not words:
        return "sapaan"
    return None


# Pertanyaan perawatan batik. Model lemah pada keluarga kata "rawat" (jarang di data latih), sehingga
# "cara merawatnya gimana?" dinilai out_of_scope. Aturan ini hanya dipakai bila model menilai out_of_scope
# atau ragu, dan hanya bila kata perawatan merujuk batik/produk (berakhiran -nya, ada kata batik/produk/ini,
# atau tidak diikuti benda lain) agar "cara merawat tanaman hias" tetap ditolak.
_CARE = re.compile(r"(?<![a-z])(?:rawat|merawat|dirawat|perawatan|cuci|nyuci|mencuci|dicuci|care|wash|washing)"
                   r"(?P<nya>nya)?(?![a-z])")
_BATIK_WORDS = (r"batik|kain|baju|busana|pakaian|kemeja|blouse|blus|dress|outer|kebaya|selendang|shawl|produk|"
                r"sogan|sutra|silk|katun|cotton|shirt")
_BATIK_CONTEXT = re.compile(rf"(?<![a-z])(?:{_BATIK_WORDS})(?![a-z])")
_CARE_CONTEXT = re.compile(rf"(?<![a-z])(?:{_BATIK_WORDS}|ini|itu|this|it)(?![a-z])")
# Benda selain batik yang sering muncul bersama kata cuci/rawat. Sengaja tidak memuat kata yang juga dipakai
# untuk batik ("mesin cuci", "tangan", "emas"). Dipakai is_non_batik_care().
_NON_BATIK_OBJECT = re.compile(
    r"(?<![a-z])(?:mobil|motor|kendaraan|sepeda|helm|piring|gelas|panci|wajan|botol|rambut|muka|wajah|gigi|"
    r"sepatu|sandal|karpet|kasur|sofa|gorden|lantai|kamar mandi|toilet|jendela|kaca|kulkas|ac|akuarium|kolam|"
    r"tanaman|bunga|kucing|anjing|hewan|ikan|burung|sayur|sayuran|buah|beras|daging|ayam|laptop|hp|handphone|"
    r"ponsel|kamera|lensa|perhiasan|car|dishes|hair|face|teeth|shoes|plants?|dog|cat)(?![a-z])")
# kata yang boleh mengikuti kata perawatan tanpa menyebut benda lain ("cara merawat gimana kak?")
_CARE_TAIL_OK = {"bagaimana", "gimana", "gmn", "ya", "yah", "kak", "kakak", "min", "dong", "sih", "nih", "deh",
                 "apa", "saja", "aja", "yang", "benar", "baik", "bagus", "caranya", "how", "do", "i", "please"}


def is_non_batik_care(t: str) -> bool:
    """Pertanyaan mencuci/merawat benda selain batik ("cara mencuci mobil", "cuci piring pakai sabun apa").

    Model menilai pesan ini FAQ perawatan karena kata "cuci"; aturan ini menolaknya bila ada benda dari
    _NON_BATIK_OBJECT dan tidak ada kata batik/pakaian sama sekali. `t` = teks yang sudah dinormalisasi.
    """
    return bool(_CARE.search(t) and _NON_BATIK_OBJECT.search(t) and not _BATIK_CONTEXT.search(t))


def care_intent(text: str, has_product_context: bool = False) -> str | None:
    """Intent untuk pertanyaan perawatan batik; None bila bukan pertanyaan perawatan batik.

    Dengan konteks produk (halaman detail) -> detail_bahan_produk, karena alur info produk menjawab
    bahan sekaligus panduan perawatan. Tanpa konteks produk -> faq_perawatan_kebijakan.
    """
    t = normalize(text)
    m = _CARE.search(t)
    if not m:
        return None
    # "cara merawat?" / "cara merawatnya?" merujuk batik; "cara merawat tanaman hias" tidak
    tail = [w for w in re.sub(r"[^a-z\s]", " ", t[m.end():]).split() if w not in _CARE_TAIL_OK]
    if not (m.group("nya") or _CARE_CONTEXT.search(t) or not tail):
        return None
    return "detail_bahan_produk" if has_product_context else "faq_perawatan_kebijakan"


# --------- router kata kunci cadangan (bila model belum ada / gagal dimuat) ---------
_KW = {
    "faq_umum": ["cuci", "mencuci", "perawatan", "rawat", "merawat", "jemur", "menjemur", "setrika", "luntur",
                 "pre order", "pre-order", "preorder", "po", "kirim", "pengiriman", "ongkir", "retur",
                 "kembalikan", "pengembalian", "unboxing", "batal", "cancel", "lokasi", "alamat", "toko",
                 "showroom", "outlet", "instagram", "shopee", "online", "custom", "seragam", "kualitas",
                 "komplain", "keluhan", "rusak", "cacat", "hubungi", "whatsapp", "admin",
                 "all size", "request by po", "pendiri", "berdiri", "luar negeri", "batik tulis", "print",
                 "batik cap", "mesin cuci", "dry clean", "pembayaran", "cod", "transfer", "tukar",
                 "pickup", "ambil di"],
    "cari_rekomendasi": ["rekomendasi", "rekomendasikan", "saran", "sarankan", "cari", "cariin", "carikan",
                         "butuh", "mencari", "budget", "bujet", "anggaran", "juta", "ribu", "kondangan",
                         "lamaran", "pernikahan", "nikahan", "resepsi", "wisuda", "acara", "kado", "hadiah"],
    "info_produk": ["harga", "warna", "bahan", "stok", "tersedia", "ready", "masih ada", "sold",
                    "habis", "motif", "kain ini", "produk ini", "baju ini", "kemeja", "blouse", "blus",
                    "dress", "outer", "kaftan", "tunik", "price", "color", "material", "stock"],
    "tanya_ukuran": ["ukuran", "size", "muat", "pas di badan", "kekecilan", "kebesaran", "lingkar",
                     "cek ukuran", "size chart"],
    "sapaan": ["halo", "hallo", "hai", "hi", "hello", "selamat pagi", "selamat siang", "selamat sore",
               "selamat malam", "assalamualaikum", "permisi", "terima kasih", "thanks", "thank you", "pagi",
               "siang", "sore", "malam"],
}
_AVAILABILITY = ["tersedia", "ada", "stok", "ready", "habis"]
_PRICE = ["harga", "price", "how much", "mahal", "murah", "tarif"]
_MATERIAL = ["bahan", "material", "kain apa", "motif", "teknik", "katun", "sutra", "detail"]
# Kata rekomendasi generik: baru dianggap cari_rekomendasi bila ada konteks domain atau pesan pendek
_GENERIC_REC = ["rekomendasi", "rekomendasikan", "saran", "sarankan", "cari", "cariin", "carikan",
                "butuh", "mencari"]
_DOMAIN = ["batik", "baju", "busana", "pakaian", "kemeja", "blouse", "blus", "dress", "outer", "blazer",
           "kain", "atasan", "tunik", "kaftan", "motif", "warna", "ukuran", "produk", "koleksi", "outfit"]


def _hit(t: str, words: list[str]) -> bool:
    # akhiran "-nya" diterima: "harganya" -> harga, "stoknya" -> stok
    return any(re.search(rf"(?<![a-z]){re.escape(w)}(?:nya)?(?![a-z])", t) for w in words)


def _is_recommendation(t: str, text: str) -> bool:
    specific = [w for w in _KW["cari_rekomendasi"] if w not in _GENERIC_REC]
    if _hit(t, specific) or extract_budget(text) or extract_occasion(text) or extract_category(text):
        return True
    if _hit(t, _GENERIC_REC):
        return _hit(t, _DOMAIN) or len(t.split()) <= 3
    return False


def is_budget_request(text: str) -> bool:
    t = normalize(text)
    return bool(_BUDGET_CUE.search(text) or _hit(t, _DOMAIN + ["hadiah", "kado", "oleh oleh", "gift"])
                or len(t.split()) <= 4)


class KeywordIntentRouter:
    name = "keyword_fallback"

    def predict(self, text: str, has_product_context: bool = False) -> IntentResult:
        t = normalize(text)

        def r(intent: str) -> IntentResult:
            return IntentResult(intent, None, "keyword_fallback", [{"intent": intent, "confidence": None}])

        def info() -> IntentResult:
            if _hit(t, _PRICE):
                return r("tanya_harga")
            if _hit(t, _AVAILABILITY) or _hit(t, _KW["tanya_ukuran"]) or _hit(t, ["warna lain"]):
                return r("cek_stok_ukuran")
            if _hit(t, _MATERIAL):
                return r("detail_bahan_produk")
            return r("tanya_harga")

        if extract_chest_cm(text) or extract_hip_cm(text):
            return r("size_helper")
        if _hit(t, _KW["faq_umum"]):
            return r("faq_perawatan_kebijakan")
        if _is_recommendation(t, text):
            return r("rekomendasi_produk")
        if _hit(t, _KW["tanya_ukuran"]) and not _hit(t, _AVAILABILITY):
            return r("size_helper")
        if _hit(t, _KW["info_produk"]) or _hit(t, _KW["tanya_ukuran"]) or extract_product_id(text):
            return info()
        if _hit(t, _KW["sapaan"]):
            return r("sapaan")
        if has_product_context and len(t.split()) <= 8:
            return info()
        return r("out_of_scope")


class IntentService:
    def __init__(self, model_path: Path, threshold: float):
        self.threshold = threshold
        self.model: ModelIntentClassifier | None = None
        self.load_error: str | None = None
        self.fallback = KeywordIntentRouter()
        if model_path.exists():
            try:
                self.model = ModelIntentClassifier(model_path)
            except Exception as e:  # model rusak tidak boleh mematikan layanan
                self.load_error = f"{type(e).__name__}: {e}"
                log.error("Gagal memuat model intent: %s", self.load_error)
        else:
            self.load_error = "model belum dilatih (dataset intent belum tersedia)"

    @property
    def mode(self) -> str:
        return "model" if self.model else "keyword_fallback"

    def predict(self, text: str, has_product_context: bool = False) -> IntentResult:
        rule = rule_intent(text)
        if rule:
            return IntentResult(rule, None, "rule", [{"intent": rule, "confidence": None}])
        if self.model:
            try:
                res = self.model.predict(text)
            except Exception as e:
                log.error("Prediksi model gagal, memakai fallback: %s", e)
            else:
                if res.intent == "out_of_scope" or not self.is_confident(res):
                    care = care_intent(text, has_product_context)
                    if care:
                        return IntentResult(care, None, "rule", [{"intent": care, "confidence": None}])
                return res
        return self.fallback.predict(text, has_product_context)

    def is_confident(self, res: IntentResult) -> bool:
        # Aturan & fallback kata kunci tidak punya skor; ambang hanya berlaku untuk model.
        return res.confidence is None or res.confidence >= self.threshold
