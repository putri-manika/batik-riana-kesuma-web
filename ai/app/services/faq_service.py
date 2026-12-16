"""Pencarian FAQ dengan TF-IDF + cosine similarity (tanpa embedding / vector DB).

Indeks berisi pertanyaan utama + setiap variasi pertanyaan + teks jawaban; skor FAQ = skor tertinggi
dari dokumen-dokumennya. FAQ berstatus selain 'siap' tidak diindeks kecuali diizinkan.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.utils.text import normalize

# Kata fungsi yang tidak membedakan topik FAQ (ID + EN). Dibuang sebelum vektorisasi agar
# kemiripan tidak didominasi "bisa", "apakah", "how do i", dll.
STOPWORDS = set("""
apa apakah bagaimana gimana gmn bisa boleh dong deh sih ya yah kak kakak min admin saya aku kami kita
anda kamu di ke dari yang dengan untuk dan atau ini itu ada tidak nya mau ingin pakai pake kalau kalo
mana kapan berapa kenapa mengapa juga sudah udah belum harus perlu cara caranya the a an is are do does
i you your we can how what where when why will it to of for in on my me be with
""".split())

# Kamus istilah EN -> ID (asumsi tim) agar pertanyaan berbahasa Inggris dapat dicocokkan dengan FAQ.
TERM_MAP = {
    "wash": "cuci", "washing": "cuci", "machine": "mesin", "dry": "jemur", "drying": "jemur",
    "iron": "setrika", "fade": "luntur", "store": "toko", "shop": "toko", "location": "lokasi",
    "price": "harga", "prices": "harga", "same": "sama", "online": "online", "contact": "hubungi",
    "stock": "stok", "limited": "terbatas", "size": "ukuran", "sizes": "ukuran", "fabric": "kain",
    "cloth": "kain", "quality": "kualitas", "products": "produk", "product": "produk", "sell": "jual",
    "return": "retur", "refund": "retur", "cancel": "batal", "order": "pesan",
    "custom": "custom", "uniform": "seragam", "unboxing": "unboxing", "photo": "foto", "picture": "foto",
    "look": "foto", "exactly": "sama", "big": "ukuran", "batik": "batik", "material": "bahan",
    "care": "cuci",
    # bentuk percakapan Indonesia yang tidak ada di teks FAQ; "rawat" dipetakan ke "cuci" karena FAQ-018
    # (cara mencuci) adalah ringkasan kartu "Cara Perawatan Batik" dari UMKM
    "nyuci": "cuci", "nyucinya": "cuci", "cucinya": "cuci", "mencucinya": "cuci",
    "rawat": "cuci", "rawatnya": "cuci", "merawat": "cuci", "merawatnya": "cuci", "dirawat": "cuci",
    "perawatan": "cuci", "perawatannya": "cuci",
}


# "pre order", "pre-order", "preorder", dan "PO" disatukan menjadi satu token sebelum dipecah per kata,
# agar "order" tidak diterjemahkan menjadi "pesan" (yang mirip FAQ pembatalan "pesanan").
_PREORDER = re.compile(r"\bpre[\s-]?order\b|\bpo\b")


def prep(text: str) -> str:
    t = _PREORDER.sub("preorder", normalize(text))
    toks = [TERM_MAP.get(w, w) for w in t.replace("?", " ").split()]
    kept = [w for w in toks if w not in STOPWORDS]
    return " ".join(kept) or " ".join(toks)


# TODO-UPDATE-COMMENT: dicek ulang 16 Des 2026: 29 FAQ; ongkir, metode pembayaran uji coba, ambil di showroom, dan lama/DP pre-order kini ada (FAQ-026..029, asumsi tim), sehingga dihapus dari daftar ini
# ---
# Topik yang TIDAK ada di faq.json (dicek 15 Des 2026: 25 FAQ, tidak ada soal ongkir, pengiriman,
# pembayaran, diskon, cara memesan, jam operasional toko, asal pengiriman, atau lama proses pre-order). Tanpa aturan ini, pencarian TF-IDF tetap mengembalikan FAQ
# "paling mirip" dengan skor tinggi, mis. "ongkir ke surabaya" -> FAQ lokasi (jawabannya memuat "Surabaya").
# Ini ATURAN KATA KUNCI, bukan model ML. Hapus topik dari daftar ini begitu FAQ-nya ditambahkan.
# Pola dicocokkan pada teks yang sudah dinormalisasi (normalize(): "gimana" -> "bagaimana", dst.).
_COUNTRIES = (r"luar negeri|abroad|overseas|singapore|singapura|malaysia|brunei|australia|japan|jepang|korea|"
              r"china|tiongkok|hong ?kong|taiwan|thailand|philippines|filipina|vietnam|india|netherlands|holland|"
              r"belanda|germany|jerman|france|prancis|perancis|uk|united kingdom|england|inggris|usa|america|"
              r"amerika|united states|canada|kanada|saudi|arab|dubai|uae|europe|eropa")
UNCOVERED_TOPICS = {
    "lama_pengiriman": r"(?:berapa )?lama (?:pengiriman|dikirim|kirim(?:nya)?|sampai(?:nya)?)|"
                       r"estimasi (?:pengiriman|sampai|tiba)|kapan (?:sampai|tiba|dikirim)|"
                       r"how long (?:is |does |will )?(?:the )?(?:shipping|delivery)",
    "ekspedisi": r"ekspedisi|kurir|jne|jnt|j t|sicepat|anteraja|gosend|grabexpress|pos indonesia|"
                 r"nomor resi|no resi|lacak (?:paket|pesanan)|track(?:ing)? (?:my )?(?:order|package)",
    "kirim_luar_negeri": rf"(?:kirim|dikirim|pengiriman|ongkir|ship|ships|shipping|send|deliver|delivery) "
                         rf"(?:(?:ke|to) )?(?:the )?(?:{_COUNTRIES})|ship(?:ping)? internationally|"
                         rf"international (?:shipping|delivery)",
    "pembayaran_lain": r"bisa (?:cicil|dicicil|cicilan)|(?:bayar|pembayaran) (?:pakai |dengan |secara )?(?:cicil|cicilan)|"
                       r"paylater|kartu kredit|credit card|installments?|e ?wallet|qris|"
                       r"gopay|ovo|shopeepay",
    # sengaja sempit: hanya pertanyaan tentang diskon toko ini, bukan kalimat yang sekadar menyebut "diskon"
    "diskon": r"(?:ada|lagi ada|dapat|dapet|bisa dapat|kode) (?:diskon|promo|voucher)|"
              r"(?:diskon|promo|voucher)(?:nya)? (?:tidak|apa|berapa|ada)|potongan harga|"
              r"(?:any|got) (?:discount|promo|sale)",
    "cara_pesan": r"cara (?:pesan|memesan|order|beli|membeli|checkout)|"
                  r"(?:pesan|(?<!pre-)(?<!pre )order|beli|membeli|memesan) (?:bagaimana|caranya)|"
                  r"bagaimana (?:cara )?(?:pesan|memesan|order|beli|membeli)|how (?:do i|to|can i) (?:order|buy|purchase)",
    "asal_pengiriman": r"(?:kirim|dikirim|pengiriman|ngirim)(?:nya)? dari (?:mana|kota mana)|"
                       r"dari (?:mana|kota mana) (?:dikirim|kirim|pengiriman)(?:nya)?|"
                       r"ship(?:ped|s)? from (?:where|which city)|where (?:do|does|is) (?:[a-z]+ ){0,3}ship(?:ped)? from",
    # FAQ-005 hanya memuat lokasi showroom, bukan jam buka
    "jam_operasional": r"jam (?:buka|operasional|tutup)|(?:buka|bukak|tutup)(?:nya)? (?:jam|pukul) berapa|"
                       r"(?:buka|bukak|tutup)(?:nya)? (?:sampai|sampe|hingga) jam|"
                       r"jam berapa (?:[a-z]+ ){0,3}(?:buka|bukak|tutup)|"
                       r"(?:toko|showroom|store|gerai)(?:nya)? (?:buka|bukak|tutup) (?:hari|tiap|setiap|saat|pas|waktu)|"
                       r"opening hours|business hours|what time (?:[a-z]+ ){0,4}(?:open|close)|"
                       r"open (?:on )?(?:sundays?|saturdays?|weekends?|holidays?)",
    # FAQ-003 (teknik batik) masih perlu_konfirmasi sehingga tidak diindeks
    "teknik_batik": r"(?:beda|bedanya|perbedaan) (?:antara )?(?:batik )?(?:tulis|cap|print|cetak)|"
                    r"difference between (?:hand ?drawn|batik tulis|tulis|stamped|cap)",
}
_UNCOVERED_RE = {k: re.compile(rf"(?<![a-z])(?:{v})(?![a-z])") for k, v in UNCOVERED_TOPICS.items()}


_DURATION = re.compile(r"(?<![a-z])(?:berapa lama|lama(?:nya)? (?:berapa|proses|pengerjaan|jadi)|berapa hari|"
                       r"berapa minggu|kapan (?:jadi|selesai|jadinya|selesainya)|how long|how many days|dp|"
                       r"uang muka|deposit)(?![a-z])")
_SHIPPING_FEE = re.compile(r"(?<![a-z])(?:ongkir|ongkos kirim|biaya (?:kirim|pengiriman)|"
                           r"(?:shipping|delivery) (?:cost|fee|price|rate)s?|"
                           r"how much (?:is |does |for )?(?:the )?(?:shipping|delivery)|free (?:shipping|delivery))(?![a-z])")

_ALL_SIZE = re.compile(r"(?<![a-z])(?:(?:apa|arti|maksud)(?:nya)? (?:itu |dari |dengan )?all ?size|"
                       r"all ?size (?:itu )?(?:apa|artinya|maksudnya)(?! [a-z])|what (?:does|is) all ?size)(?![a-z])")


def policy_faq(text: str) -> str | None:
    t = normalize(text)
    if _PREORDER.search(t) and _DURATION.search(t):
        return "FAQ-029"
    if _SHIPPING_FEE.search(t):
        return "FAQ-026"
    if _ALL_SIZE.search(t):
        return "FAQ-023"
    return None


def uncovered_topic(text: str) -> str | None:
    """Nama topik bila pertanyaan menyangkut topik yang belum ada di FAQ; selain itu None."""
    t = normalize(text)
    for name, rx in _UNCOVERED_RE.items():
        # TODO-UPDATE-COMMENT: lama pre-order kini dijawab FAQ-029, bukan topik "lama_preorder"
        # ---
        # pertanyaan durasi yang menyebut PO sudah ditangani "lama_preorder" di atas
        if name == "lama_pengiriman" and _PREORDER.search(t):
            continue
        if rx.search(t):
            return name
    return None


@dataclass
class FaqHit:
    faq_id: str
    score: float
    question: str
    answer: str
    status: str


class FaqService:
    def __init__(self, faq: list[dict], threshold: float, top_k: int = 3,
                 include_unconfirmed: bool = False, exclude_texts: set[str] | None = None):
        self.threshold = threshold
        self.top_k = top_k
        self.items = [f for f in faq if include_unconfirmed or f["status"] == "siap"]
        self.excluded_ids = [f["faq_id"] for f in faq if f not in self.items]
        self._doc_owner: list[int] = []
        docs: list[str] = []
        exclude = exclude_texts or set()
        for idx, f in enumerate(self.items):
            # teks jawaban ikut diindeks: menambah kata topik (mis. "lerak", "mesin cuci")
            for q in [f["question"], *f["question_variants"], f["answer"]]:
                if q in exclude:  # dipakai evaluasi leave-one-out agar tidak bocor
                    continue
                docs.append(prep(q))
                self._doc_owner.append(idx)
        # word 1-2 gram + char n-gram digabung -> tahan typo ringan
        self._word = TfidfVectorizer(analyzer="word", ngram_range=(1, 2), sublinear_tf=True)
        self._char = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)
        self._wm = self._word.fit_transform(docs)
        self._cm = self._char.fit_transform(docs)

    def search(self, text: str) -> list[FaqHit]:
        q = prep(text)
        if not q.strip():
            return []
        sims = 0.5 * cosine_similarity(self._word.transform([q]), self._wm)[0] + \
            0.5 * cosine_similarity(self._char.transform([q]), self._cm)[0]
        best: dict[int, float] = {}
        for doc_idx, s in enumerate(sims):
            owner = self._doc_owner[doc_idx]
            best[owner] = max(best.get(owner, 0.0), float(s))
        ranked = sorted(best.items(), key=lambda kv: kv[1], reverse=True)[: self.top_k]
        return [FaqHit(self.items[i]["faq_id"], round(s, 4), self.items[i]["question"],
                       self.items[i]["answer"], self.items[i]["status"]) for i, s in ranked]

    def pinned(self, faq_id: str) -> FaqHit | None:
        f = next((x for x in self.items if x["faq_id"] == faq_id), None)
        return FaqHit(f["faq_id"], 1.0, f["question"], f["answer"], f["status"]) if f else None

    def answerable(self, hits: list[FaqHit]) -> bool:
        return bool(hits) and hits[0].score >= self.threshold
