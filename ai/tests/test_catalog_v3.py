"""Perilaku chatbot yang bergantung pada kolom katalog: varian harga, harga contoh, kategori non-pakaian."""
import pytest

from app.services.product_service import price_label
from app.utils.extract import extract_category, extract_colors


def chat(c, text, pid=None, slots=None, lang="id"):
    return c.pipeline.handle(text, pid, slots or {}, lang)


def test_catalog_loaded_with_variants(container):
    p = container.store.get("BRK-074")
    assert p["has_variants"] and [v["value"] for v in p["variants"]] == ["S", "M", "L"]
    assert p["price_idr"] == p["price_min_idr"] == 275000 and p["price_max_idr"] == 775000


def test_variant_price_by_size_listed(container):
    r = chat(container, "harganya berapa?", "BRK-074")
    for txt in ("Rp275.000", "Rp375.000", "Rp775.000", "130 x 30 cm", "ukuran"):
        assert txt in r["reply"]
    assert r["products"][0]["price_max_idr"] == 775000


def test_variant_price_by_model_listed(container):
    r = chat(container, "berapa harga kemeja ini?", "BRK-070")
    assert "KMJBP2 Rp1.175.000" in r["reply"] and "variasi" in r["reply"]


DUMMY_PRICE_IDS = ["BRK-035"] + [f"BRK-0{i}" for i in range(41, 62)]  # 22 produk berharga contoh di data mentah


def test_dummy_price_products_excluded_from_catalog(container):
    ids = {p["product_id"] for p in container.products.store.products}
    assert len(ids) == 78 and not ids & set(DUMMY_PRICE_IDS)
    assert not any(p["is_price_dummy"] for p in container.products.store.products)


@pytest.mark.parametrize("text,pid", [("harganya berapa?", "BRK-035"), ("harga BRK-043 berapa?", None)])
def test_dummy_price_product_not_answered(container, text, pid):
    r = chat(container, text, pid)
    assert "tidak ditemukan" in r["reply"] and r["products"] == []


def test_website_price_note(container):
    r = chat(container, "harganya berapa?", "BRK-031")
    assert "website resmi" in r["reply"] and "Shopee" not in r["reply"]


def test_shopee_price_note_kept(container):
    r = chat(container, "harganya berapa?", "BRK-010")
    assert "Shopee" in r["reply"]


def test_price_label():
    assert price_label({"price_idr": 275000, "price_max_idr": 775000}) == "mulai Rp275.000"
    assert price_label({"price_idr": 2650000, "is_price_dummy": True}) == "Rp2.650.000 (harga contoh)"
    assert price_label({"price_idr": 100000, "price_max_idr": 100000}, "en") == "Rp100.000"


@pytest.mark.parametrize("pid", ["BRK-074", "BRK-063", "BRK-062"])
def test_shawl_and_fabric_not_sized_with_body_chart(container, pid):
    r = container.sizes.recommend(90, product_id=pid)
    assert r["supported"] is False and r["recommended_size"] is None


def test_chat_size_question_on_shawl_shows_dimensions(container):
    r = chat(container, "ukurannya berapa cm?", "BRK-074")
    assert "130 x 30 cm" in r["reply"] and r["slots"].get("awaiting") != "chest_cm"


def test_recommendation_with_chest_skips_non_garments(container):
    r = container.recommender.recommend({"occasion": "Formal", "budget_max": 10_000_000, "chest_cm": 90,
                                         "category": "Shawl / Selendang"})
    assert r["products"] == []


def test_recommendation_uses_only_official_prices(container):
    r = chat(container, "Sampai 3,5 juta", slots={"occasion": "Formal", "awaiting": "budget_max",
                                                   "category": "Kebaya"})
    ids = [p["product_id"] for p in r["products"]]
    assert ids and not set(ids) & set(DUMMY_PRICE_IDS)
    assert "(harga contoh)" not in r["reply"]


@pytest.mark.parametrize("text,expected", [
    ("ada kebaya buat wisuda?", "Kebaya"),
    ("cari selendang sutra", "Shawl / Selendang"),
    ("ada syal batik?", "Shawl / Selendang"),
    ("scarf batik buat kado", "Shawl / Selendang"),
])
def test_new_category_synonyms(text, expected):
    assert extract_category(text) == expected


def test_tosca_color():
    assert extract_colors("ada warna toska?") == ["Tosca"]
