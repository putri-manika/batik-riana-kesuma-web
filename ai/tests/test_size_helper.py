import pytest

from app.services.size_helper import SizeInputError


def rec(c, *a, **k):
    return c.sizes.recommend(*a, **k)


@pytest.mark.parametrize("chest,expected", [
    (88, "XS"),   # 88+4=92 -> XS (92) tepat di batas
    (88.1, "S"),  # lewat batas XS -> S
    (92, "S"), (96, "M"), (100, "L"), (104, "XL"), (108, "3L"),
])
def test_women_chart_boundaries(container, chest, expected):
    assert rec(container, chest, product_id="BRK-021")["recommended_size"] == expected


def test_too_big_suggests_admin(container):
    r = rec(container, 109, product_id="BRK-021")
    assert r["recommended_size"] is None and r["available"] is False and "admin" in r["message"]


def test_men_chart_and_unavailable_size(container):
    r = rec(container, 100, product_id="BRK-005")  # hanya XL
    assert r["chart_ref"] == "men_standard" and r["recommended_size"] == "S"
    assert r["available"] is False and "XL" in r["message"]
    assert rec(container, 116, product_id="BRK-005")["available"] is True


def test_dress_hip_checked(container):
    # BRK-018 (Dress, XS-3L). Dada 90+4=94 -> S (96). Panggul 106+4=110 -> L (110). Diambil yang memenuhi keduanya.
    assert rec(container, 90, product_id="BRK-018")["recommended_size"] == "S"
    assert rec(container, 90, hip_cm=106, product_id="BRK-018")["recommended_size"] == "L"


def test_hip_ignored_for_non_dress(container):
    r = rec(container, 90, hip_cm=130, product_id="BRK-021")
    assert r["recommended_size"] == "S" and any("panggul" in n.lower() for n in r["notes"])


def test_unsupported_products(container):
    kain = rec(container, 90, product_id="BRK-011")
    allsize = rec(container, 90, product_id="BRK-019")
    assert kain["supported"] is False and kain["recommended_size"] is None
    assert allsize["supported"] is False and allsize["all_size_reference"]


def test_request_po_and_sold_out(container):
    po = rec(container, 90, product_id="BRK-002")
    assert po["available"] is True and po.get("via_preorder") is True
    habis = rec(container, 90, product_id="BRK-018")
    assert habis["available"] is False and "habis" in habis["message"]


def test_no_product_defaults_to_women_with_note(container):
    r = rec(container, 96)
    assert r["chart_ref"] == "women_standard" and r["notes"]
    assert rec(container, 96, gender="Laki-laki")["chart_ref"] == "men_standard"


def test_assumption_always_reported(container):
    r = rec(container, 96, product_id="BRK-021")
    assert r["ease"]["label"].startswith("Asumsi tim") and r["ease"]["chest_cm"] == 4.0


@pytest.mark.parametrize("bad", [None, "", "abc", 10, 250, -5])
def test_invalid_input(container, bad):
    with pytest.raises(SizeInputError):
        rec(container, bad, product_id="BRK-021")


def test_unknown_product(container):
    with pytest.raises(SizeInputError):
        rec(container, 90, product_id="BRK-999")
