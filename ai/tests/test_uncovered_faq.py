"""Topik yang belum ada di faq.json harus dijawab 'belum tersedia', bukan FAQ lain yang kebetulan mirip."""
import pytest

from app.services.faq_service import uncovered_topic

UNCOVERED = [
    "berapa lama pengiriman",
    "kapan sampai kalau pesan hari ini?", "kirim pakai jne bisa?", "bisa kirim ke luar negeri?",
    "do you ship abroad?", "do you ship to Singapore?", "ship to singapore?", "can you ship to Malaysia?",
    "international shipping?", "bisa kirim ke singapura?", "ongkir ke luar negeri berapa?",
    "bisa bayar cicilan?", "bisa pakai kartu kredit?", "Bedanya batik tulis dan cap", "ada diskon gak",
    "lagi ada promo?", "pesan gimana caranya", "cara order bagaimana?", "how do i order?",
    "jam berapa toko buka hari minggu?", "tokonya bukak jam brp kak", "showroom buka sampai jam berapa?",
    "jam operasional showroom solo?", "toko buka hari libur ga?", "what time do you close?",
    "Is the store open on Sunday?", "pengiriman dari mana?", "barangnya dikirim dari kota mana?",
    "Kirim dari mana?",
]
COVERED = [
    "bisa pre order ga?", "cara cuci batik tulis gimana", "bisa retur?", "pesanan bisa dibatalkan?",
    "pesanan yang sudah dikemas bisa dibatalkan?", "di mana lokasi showroom?", "apakah bisa bayar pakai bitcoin?",
    "harga outer indigo berapa", "ukuran L masih ada?", "bisa custom seragam?",
    "jam tangan batik ada?", "buka puasa pakai batik apa", "kemeja ini cocok dipakai jam kerja?",
    "kapan pesanan pre-order mulai diproses?", "berapa harga produk pre-order?", "bisa PO ga?",
    "dari mana asal motif sogan?", "batik ini dari mana?", "kirim ke bali bisa?",
    "Tolong hitung cicilan KPR rumah 500 juta tenor 15 tahun.",
]
POLICY = [
    ("ongkir ke surabaya berapa", "FAQ-026"), ("berapa ongkos kirim ke medan?", "FAQ-026"),
    ("ongkir berapa", "FAQ-026"), ("how much is shipping?", "FAQ-026"), ("ada gratis ongkir?", "FAQ-026"),
    ("bayar bisa cod?", "FAQ-028"), ("metode pembayaran apa saja?", "FAQ-028"), ("bisa transfer bank?", "FAQ-028"),
    ("bisa ambil di showroom?", "FAQ-027"), ("po brp lama jdi", "FAQ-029"), ("berapa DP pre-order?", "FAQ-029"),
    ("Berapa lama proses pre-order sampai barang dikirim?", "FAQ-029"),
    ("Min, kalau stelan sogan dipesan secara PO, prosesnya berapa lama sampai dikirim?", "FAQ-029"),
    ("bisa tukar ukuran?", "FAQ-016"),
]


@pytest.mark.parametrize("q", UNCOVERED)
def test_uncovered_detected(q):
    assert uncovered_topic(q) is not None


@pytest.mark.parametrize("q", COVERED)
def test_covered_not_detected(q):
    assert uncovered_topic(q) is None


@pytest.mark.parametrize("q", UNCOVERED)
def test_pipeline_says_not_available(container, q):
    r = container.pipeline.handle(q, None, {}, "id")
    assert r["fallback_reason"] == "topic_not_in_faq"
    assert r["source"] == "template"
    assert "belum tersedia" in r["reply"]


@pytest.mark.parametrize("q,faq_id", POLICY)
def test_store_policy_answered_from_faq(container, q, faq_id):
    assert uncovered_topic(q) is None
    r = container.pipeline.handle(q, None, {}, "id")
    assert r["intent"] == "faq_perawatan_kebijakan"
    assert r["reply"] == container.store.faq_by_id(faq_id)["answer"]


def test_admin_request_still_wins(container):
    r = container.pipeline.handle("minta diskon dong", None, {}, "id")
    assert r["intent"] == "hubungi_admin"


# ---------------- instruksi prompt yang bocor ke jawaban LLM ----------------
from app.utils.guardrails import validate_reply  # noqa: E402


def test_leaked_instruction_rejected():
    ok, bad = validate_reply("Cuci secara manual. Jika butuh info lain, silakan tawarkan bantuan kepada admin kami.",
                             {"facts": {}, "draft": "Cuci secara manual."}, "cara cuci batik")
    assert not ok and any("tawarkan" in b for b in bad)


def test_normal_reply_not_rejected():
    ok, bad = validate_reply("Cuci secara manual dan hindari memeras kain.",
                             {"facts": {}, "draft": "Cuci secara manual."}, "cara cuci batik")
    assert ok, bad


def test_not_caught_by_uncovered_rule():
    assert uncovered_topic("Tolong hitung cicilan KPR rumah 500 juta tenor 15 tahun.") is None


def test_english_overseas_question_is_not_available(container):
    r = container.pipeline.handle("do you ship to Singapore?", None, {}, "en")
    assert r["fallback_reason"] == "topic_not_in_faq" and "not available" in r["reply"]
