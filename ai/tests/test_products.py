from app.services.product_service import display_name, format_rupiah


def test_resolve_order(container):
    ps = container.products
    assert ps.resolve("berapa harganya", "BRK-021")[1] == "context"
    p, how = ps.resolve("kalau BRK-005 harganya?", "BRK-021")
    assert p["product_id"] == "BRK-005" and how == "id_in_text"
    assert ps.resolve("BRK-999 ada?", None) == (None, "unknown_id")
    assert ps.resolve("harga", "BRK-999") == (None, "unknown_id")
    assert ps.resolve("berapa harganya", None) == (None, "not_found")


def test_name_match(container):
    p, how = container.products.resolve("harga kemeja stripe encim aplikasi", None)
    assert how == "name_match" and p["product_id"] == "BRK-001"


def test_facts_never_invent(container):
    f = container.products.facts(container.store.get("BRK-001"))
    assert f["bahan"] == "TIDAK TERCATAT"  # bahan kosong di katalog
    assert f["perawatan_khusus_produk"] == "TIDAK TERCATAT"
    assert f["harga_idr"] == 1225000 and f["stok_adalah_simulasi"] is True


def test_format_and_display():
    assert format_rupiah(1225000) == "Rp1.225.000"
    assert display_name({"product_name": "Kemeja Aplikasi | Kemeja Stripe"}) == "Kemeja Aplikasi"
