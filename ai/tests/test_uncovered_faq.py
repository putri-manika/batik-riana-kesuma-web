"""Topik yang belum ada di faq.json harus dijawab 'belum tersedia', bukan FAQ lain yang kebetulan mirip."""
import pytest

from app.services.faq_service import uncovered_topic

UNCOVERED = [
    "ongkir ke surabaya berapa", "berapa ongkos kirim ke medan?", "berapa lama pengiriman",
    "kapan sampai kalau pesan hari ini?", "kirim pakai jne bisa?", "bisa kirim ke luar negeri?",
    "do you ship abroad?", "bayar bisa cod?", "metode pembayaran apa saja?", "ada diskon gak",
    "lagi ada promo?", "pesan gimana caranya", "cara order bagaimana?", "how do i order?",
    "jam berapa toko buka hari minggu?", "tokonya bukak jam brp kak", "showroom buka sampai jam berapa?",
    "jam operasional showroom solo?", "toko buka hari libur ga?", "what time do you close?",
    "Is the store open on Sunday?", "pengiriman dari mana?", "barangnya dikirim dari kota mana?",
    "Kirim dari mana?", "po brp lama jdi", "Berapa lama proses pre-order sampai barang dikirim?",
    "Min, kalau stelan sogan dipesan secara PO, prosesnya berapa lama sampai dikirim?",
]
COVERED = [
    "bisa pre order ga?", "cara cuci batik tulis gimana", "bisa retur?", "pesanan bisa dibatalkan?",
    "pesanan yang sudah dikemas bisa dibatalkan?", "di mana lokasi showroom?", "apakah bisa bayar pakai bitcoin?",
    "harga outer indigo berapa", "ukuran L masih ada?", "bisa custom seragam?",
    "jam tangan batik ada?", "buka puasa pakai batik apa", "kemeja ini cocok dipakai jam kerja?",
    "kapan pesanan pre-order mulai diproses?", "berapa harga produk pre-order?", "bisa PO ga?",
    "dari mana asal motif sogan?", "batik ini dari mana?",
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


@pytest.mark.parametrize("q", ["po brp lama jdi",
                               "Min, kalau stelan sogan dipesan secara PO, prosesnya berapa lama sampai dikirim?"])
def test_preorder_duration_is_its_own_topic(q):
    # FAQ pre-order tidak memuat lama pengerjaan; FAQ-009 hanya menyebut kapan PO mulai diproses
    assert uncovered_topic(q) == "lama_preorder"
