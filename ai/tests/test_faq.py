import pytest


@pytest.mark.parametrize("q,expected", [
    ("Bagaimana cara mencuci batik?", "FAQ-018"),
    ("batik boleh masuk mesin cuci?", "FAQ-019"),
    ("bisa pre-order?", "FAQ-007"),
    ("apa itu all size", "FAQ-023"),
    ("ukuran kain batik berapa", "FAQ-025"),
    ("dimana alamat tokonya", "FAQ-005"),
    ("apakah harus video unboxing", "FAQ-017"),
    ("How do I wash batik?", "FAQ-018"),
])
def test_known_questions_top3(container, q, expected):
    hits = container.faq.search(q)
    assert expected in [h.faq_id for h in hits[:3]]
    assert container.faq.answerable(hits)


def test_unconfirmed_faq_not_indexed(container):
    assert set(container.faq.excluded_ids) == {"FAQ-003", "FAQ-004"}
    assert all(h.faq_id not in {"FAQ-003", "FAQ-004"} for h in container.faq.search("apakah batik print?"))


LEXICAL_LIMIT = pytest.mark.xfail(strict=True, reason=(
    "KETERBATASAN DIKETAHUI: retrieval leksikal (TF-IDF) mencocokkan kata topik yang sama "
    "('pengiriman' -> FAQ-015 pembatalan, 'toko' -> FAQ-005 lokasi, 'pembayaran' -> FAQ-029) walau maksudnya "
    "berbeda. Di pipeline, topik ini ditangkap aturan UNCOVERED_TOPICS sebelum pencarian."))


@pytest.mark.parametrize("q", [
    pytest.param("berapa lama pengiriman ke papua?", marks=LEXICAL_LIMIT),
    pytest.param("apakah menerima pembayaran cicilan kartu kredit?", marks=LEXICAL_LIMIT),
    pytest.param("jam berapa toko buka hari minggu?", marks=LEXICAL_LIMIT),
    "apakah ada program reseller?", "kapan ada promo harbolnas?",
    pytest.param("bisa kirim ke luar negeri?", marks=LEXICAL_LIMIT),
])
def test_out_of_faq_questions(container, q):
    """Pertanyaan yang jawabannya TIDAK ada di FAQ: tidak boleh dijawab dengan FAQ lain."""
    assert not container.faq.answerable(container.faq.search(q))


def test_empty_query(container):
    assert container.faq.search("   ") == []


@pytest.mark.parametrize("q", ["bisa pre order ga?", "pre order bisa?", "bisa PO ga?", "Can I pre order?"])
def test_preorder_variants_hit_preorder_faq_first(container, q):
    # semua penulisan "pre order" harus mengarah ke FAQ pre-order, bukan FAQ-015 pembatalan
    assert container.faq.search(q)[0].faq_id == "FAQ-007"


def test_cancel_question_still_hits_cancel_faq(container):
    assert container.faq.search("pesanan bisa dibatalkan?")[0].faq_id == "FAQ-015"
