"""Pertanyaan perawatan batik ("cara merawatnya gimana?") dan teks saran ukuran untuk pelanggan.

Model intent lemah pada keluarga kata "rawat" sehingga pertanyaan perawatan bisa dinilai out_of_scope.
Aturan care_intent hanya berlaku bila model menilai out_of_scope atau ragu, dan hanya bila kata perawatan
merujuk batik/produk.
"""
import dataclasses

import pytest

from app.config.settings import settings
from app.services.intent_service import care_intent

CARE_WORDS = ("Rendam batik", "lerak")


@pytest.mark.parametrize("q,pid,expected", [
    ("Cara merawatnya gimana?", "BRK-021", "detail_bahan_produk"),
    ("Cara merawatnya gimana?", None, "faq_perawatan_kebijakan"),
    ("perawatannya gimana?", None, "faq_perawatan_kebijakan"),
    ("cara merawat batik ini?", None, "faq_perawatan_kebijakan"),
    ("cara merawat?", None, "faq_perawatan_kebijakan"),
    ("How to care for this?", "BRK-021", "detail_bahan_produk"),
])
def test_care_intent_detected(q, pid, expected):
    assert care_intent(q, has_product_context=pid is not None) == expected


@pytest.mark.parametrize("q", ["cara merawat tanaman hias", "cara merawat kucing yang benar",
                               "harga batik ini berapa?", "siapa presiden indonesia?"])
def test_care_intent_not_triggered(q):
    assert care_intent(q, has_product_context=True) is None
    assert care_intent(q) is None


def test_faq_retrieval_understands_colloquial_care_words(container):
    for q in ["cara nyucinya gimana?", "Cara merawatnya gimana?", "perawatannya gimana?", "How to care for batik?"]:
        hits = container.faq.search(q)
        assert container.faq.answerable(hits) and hits[0].faq_id == "FAQ-018", q


@pytest.fixture(scope="module")
def real(test_settings):
    if not settings.model_path.exists():
        pytest.skip("model intent belum dilatih")
    from app.services.container import build
    from app.services.llm_client import DisabledLLM
    return build(dataclasses.replace(test_settings, model_path=settings.model_path), llm=DisabledLLM())


@pytest.mark.parametrize("q,pid", [
    ("Cara merawatnya gimana?", "BRK-021"), ("Cara merawatnya gimana?", None),
    ("gimana cara rawatnya?", None), ("perawatannya gimana?", "BRK-021"),
    ("cara nyucinya gimana?", None),
])
def test_pipeline_answers_care_question(real, q, pid):
    r = real.pipeline.handle(q, pid, {}, "id")
    assert r["intent"] in {"faq_perawatan_kebijakan", "detail_bahan_produk"}
    assert all(w in r["reply"] for w in CARE_WORDS), r["reply"]


def test_material_and_care_answered_together_on_product_page(real):
    r = real.pipeline.handle("Bahannya apa dan cara merawatnya gimana?", "BRK-021", {}, "id")
    assert r["intent"] == "detail_bahan_produk"
    assert "bahan" in r["reply"] and all(w in r["reply"] for w in CARE_WORDS)


@pytest.mark.parametrize("q", ["cara merawat tanaman hias", "cara mencuci mobil yang benar",
                               "cuci piring pakai sabun apa", "how to wash my car?"])
def test_non_batik_care_refused(real, q):
    for pid in ("BRK-021", None):
        r = real.pipeline.handle(q, pid, {}, "id")
        assert r["intent"] == "out_of_scope" and r["intent_source"] == "rule", (q, pid)


@pytest.mark.parametrize("q", ["boleh dicuci mesin cuci?", "batik kena noda kopi gimana nyucinya",
                               "cara cuci tangan batik tulis", "kemeja sutra boleh masuk mesin?"])
def test_batik_washing_not_caught_by_non_batik_rule(q):
    from app.services.intent_service import rule_intent
    assert rule_intent(q) is None


def test_confident_model_prediction_not_overridden(real):
    # model yakin rekomendasi: aturan perawatan tidak ikut campur
    res = real.intents.predict("Cari batik buat kondangan budget 1,5 juta", has_product_context=True)
    assert res.source == "model"


@pytest.mark.parametrize("lang,forbidden", [("id", "belum dikonfirmasi"), ("en", "not yet confirmed")])
def test_size_answer_has_no_internal_assumption_wording(container, lang, forbidden):
    r = container.pipeline.handle("Lingkar dada saya 96 cm, cocok ukuran apa?", "BRK-021", {}, lang)
    assert "4 cm" in r["reply"] and forbidden not in r["reply"]
