"""Tes terhadap model intent ASLI (models/intent_model.joblib hasil dataset tim).

Dilewati bila model belum dilatih. Ambang perilaku di sini longgar: tes ini memastikan
integrasi (label, aturan, routing), bukan mengukur akurasi (lihat reports/intent/).
"""
import dataclasses

import pytest

from app.config.settings import settings
from app.services.intent_service import MODEL_LABELS, ROUTE

pytestmark = pytest.mark.skipif(not settings.model_path.exists(), reason="model intent belum dilatih")


@pytest.fixture(scope="module")
def real(test_settings):
    from app.services.container import build
    from app.services.llm_client import DisabledLLM
    return build(dataclasses.replace(test_settings, model_path=settings.model_path), llm=DisabledLLM())


def test_model_loaded_with_dataset_labels(real):
    assert real.intents.mode == "model"
    assert set(real.intents.model.labels) == set(MODEL_LABELS)


def test_rules_run_before_model(real):
    assert real.intents.predict("halo kak").source == "rule"
    assert real.intents.predict("saya mau bicara dengan admin").intent == "hubungi_admin"
    assert real.intents.predict("Bagaimana cara menghubungi admin?").source == "model"


def test_every_label_routes_to_a_handler(real):
    r = real.pipeline.handle("Berapa harga outer batik indigo?", None, {}, "id")
    assert r["intent_source"] == "model" and (r["fallback_reason"] == "low_confidence" or r["intent"] in ROUTE)


def test_quick_reply_bypasses_model(real):
    r = real.pipeline.handle("Cek ukuran saya", None, {}, "id")
    assert r["intent"] == "size_helper" and r["intent_source"] == "quick_reply"


def test_low_confidence_gives_clarification_choices(real):
    r = real.pipeline.handle("yang itu gimana ya", None, {}, "id")
    if r["fallback_reason"] == "low_confidence":
        assert r["quick_replies"] and "Lainnya" not in r["quick_replies"]


@pytest.mark.parametrize("q", ["harga emas hari ini", "harga emas hari ini berapa", "harga perak per gram"])
def test_precious_metal_price_is_out_of_scope(real, q):
    # "emas"/"perak" tanpa warna lain di depannya bukan nama warna produk
    assert real.intents.predict(q).intent == "out_of_scope"


def test_gold_colored_product_price_still_tanya_harga(real):
    assert real.intents.predict("berapa harga kemeja hitam emas?").intent == "tanya_harga"


@pytest.mark.parametrize("q", ["warna emas hari ini masih ready?", "kain prada emas ini berapa harganya hari ini"])
def test_gold_as_product_word_not_caught_by_metal_rule(real, q):
    assert real.intents.predict(q).source == "model"
