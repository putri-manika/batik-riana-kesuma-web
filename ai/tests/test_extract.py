import pytest

from app.utils.extract import (extract_budget, extract_category, extract_chest_cm, extract_colors,
                               extract_hip_cm, extract_occasion, extract_product_id, extract_size_label,
                               extract_slots)
from app.utils.text import normalize


@pytest.mark.parametrize("text,expected", [
    ("budget 1,5 juta", 1_500_000), ("maksimal 1.5jt", 1_500_000), ("Rp1.225.000", 1_225_000),
    ("di bawah 750 ribu", 750_000), ("500rb aja", 500_000), ("budget 2 juta", 2_000_000),
    ("Rp 3.475.000", 3_475_000), ("ukuran 42", None), ("lingkar dada 96 cm", None),
    # budget bahasa Inggris
    ("under 1.5 million", 1_500_000), ("less than 1.5 million rupiah", 1_500_000), ("under 1.5m", 1_500_000),
    ("IDR 750k", 750_000), ("max 2 mio", 2_000_000), ("sekitar 1 jutaan", 1_000_000),
    ("kain 2 m", None), ("ukuran M", None),
])
def test_budget(text, expected):
    assert extract_budget(text) == expected


@pytest.mark.parametrize("text,expected", [
    ("kondangan", "Formal"), ("buat lamaran", "Formal"), ("acara wisuda", "Formal"),
    ("ke kantor", "Semi-Formal"), ("semi formal", "Semi-Formal"), ("jalan santai", "Kasual"),
    ("halo", None),
])
def test_occasion(text, expected):
    assert extract_occasion(text) == expected


def test_measurements():
    assert extract_chest_cm("lingkar dada 96 cm") == 96
    assert extract_chest_cm("LD 100") == 100
    assert extract_hip_cm("lingkar panggul 104 cm") == 104
    assert extract_chest_cm("harga 96 ribu") is None


def test_size_label_and_id():
    assert extract_size_label("Ukuran L masih ada?") == "L"
    assert extract_size_label("size xxl") == "3L"
    assert extract_size_label("saya mau beli") is None  # huruf tunggal di kata biasa bukan ukuran
    assert extract_product_id("cek brk-007 dong") == "BRK-007"


def test_colors_pink_not_red():
    assert extract_colors("warna merah muda") == ["Merah Muda"]
    assert set(extract_colors("merah atau hitam")) == {"Merah", "Hitam"}


def test_category_and_slots():
    assert extract_category("kemeja pria buat suami") == "Kemeja Pria"
    s = extract_slots("cari dress kondangan budget 1,5 juta warna biru")
    assert s == {"budget_max": 1_500_000, "occasion": "Formal", "category": "Dress", "colors": ["Biru"]}


def test_normalize_slang_and_typo_repeat():
    assert normalize("brp hargaaaa yg ini kak??") == "berapa hargaa yang ini kak"


def test_product_masker_keeps_intent_words():
    import json

    from app.config.settings import settings
    from app.utils.text import INTENT_KEEP_WORDS, ProductMasker, build_product_vocab
    vocab = build_product_vocab(json.loads((settings.data_dir / "catalog.json").read_text()))
    assert not (vocab & INTENT_KEEP_WORDS) and {"kemeja", "hitam", "parang"} <= vocab
    m = ProductMasker(vocab)
    assert m("Harga kemeja parang hitam brp?") == "harga produk produk produk berapa"
    assert m("bahan batik formal buat kerja") == "bahan batik formal buat kerja"


def test_product_masker_gold_silver_only_as_color():
    import json

    from app.config.settings import settings
    from app.utils.text import ProductMasker, build_product_vocab
    m = ProductMasker(build_product_vocab(json.loads((settings.data_dir / "catalog.json").read_text())))
    assert m("harga emas hari ini") == "harga emas hari ini"            # logam mulia: tidak disamarkan
    assert m("harga perak 5 gram") == "harga perak 5 gram"
    assert m("kemeja hitam emas") == "produk produk produk"           # warna produk: disamarkan
    assert m("kemeja putih-emas") == "produk produk-produk"
    assert m("dress hitam dan perak") == "produk produk dan produk"
