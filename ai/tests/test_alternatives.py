"""10-15 skenario alternatif produk."""
import pytest

SOLD_OUT = ["BRK-004", "BRK-007", "BRK-008", "BRK-009", "BRK-013", "BRK-017", "BRK-018", "BRK-024", "BRK-027"]


@pytest.mark.parametrize("pid", SOLD_OUT)
def test_rules_for_every_sold_out_product(container, pid):
    r = container.alternatives.find(pid)
    origin = container.store.get(pid)
    alts = r["alternatives"]
    assert r["found"] and 1 <= len(alts) <= 3
    ids = [a["product_id"] for a in alts]
    assert pid not in ids and len(set(ids)) == len(ids)
    for a in alts:
        p = container.store.get(a["product_id"])
        assert p["stock"] > 0 and a["reason"]
        assert p["category"] == origin["category"]  # semua prioritas memakai kategori/model yang sama


def test_priority_same_model_other_color_first(container):
    r = container.alternatives.find("BRK-007")  # Kemeja Pria Cokelat Sogan (habis)
    origin = container.store.get("BRK-007")
    first = container.store.get(r["alternatives"][0]["product_id"])
    assert first["color_primary"] != origin["color_primary"] and "warna berbeda" in r["alternatives"][0]["reason"]


def test_size_filter_excludes_incompatible(container):
    r = container.alternatives.find("BRK-007", size="M")
    for a in r["alternatives"]:
        assert "M" in a["sizes_available"]


def test_size_filter_none_found_is_honest(container):
    r = container.alternatives.find("BRK-008", size="4L")  # tidak ada kemeja pria 4L berstok
    assert r["found"] is False and r["alternatives"] == []


def test_all_size_flagged_when_size_given(container):
    r = container.alternatives.find("BRK-017", size="M")
    assert any("tidak dapat dipastikan" in a["reason"] for a in r["alternatives"]
               if container.store.get(a["product_id"])["size_mode"] == "all_size")


def test_in_stock_product_also_works_and_unknown_raises(container):
    assert container.alternatives.find("BRK-021")["origin_stock_status"] == "Tersedia"
    with pytest.raises(KeyError):
        container.alternatives.find("BRK-999")
