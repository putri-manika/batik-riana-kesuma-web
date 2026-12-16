from app.utils.guardrails import validate_reply
from app.utils.numbers import check_numbers, numbers_in, sizes_in

FACTS = {"harga_idr": 1275000, "ukuran_tersedia": ["XS", "S", "M", "L", "XL", "3L"], "stok": 1}


def test_number_parsing():
    assert numbers_in("Harganya Rp1.275.000") == {1275000}
    assert numbers_in("sekitar 1,5 juta") == {1500000}
    assert numbers_in("BRK-021 ukuran 3L") == set()  # ID produk & label ukuran bukan angka
    assert sizes_in("ukuran M dan XL") == {"M", "XL"}
    assert sizes_in("Saya Suka") == set()


def test_correct_reply_passes():
    ok, bad = check_numbers("Harga produk ini Rp1.275.000, tersedia ukuran M.", FACTS)
    assert ok and bad == []


def test_wrong_price_rejected():
    ok, bad = check_numbers("Harga produk ini Rp1.175.000.", FACTS)
    assert not ok and "angka:1175000" in bad


def test_unknown_size_rejected():
    ok, bad = check_numbers("Tersedia juga ukuran 5L.", FACTS)
    assert not ok and "ukuran:5L" in bad


def test_number_from_user_text_allowed():
    ok, _ = check_numbers("Untuk lingkar dada 96 cm, ukuran M.", FACTS, user_text="lingkar dada 96")
    assert ok


def test_banned_phrases():
    ok, bad = validate_reply("Motifnya dijamin identik dengan foto.", FACTS, "")
    assert not ok and any("identik" in b for b in bad) and any("dijamin" in b for b in bad)
    ok, _ = validate_reply("Warnanya tidak akan luntur.", FACTS, "")
    assert not ok


def test_customer_price_guess_not_treated_as_fact():
    facts = {"harga_idr": 1225000}
    ok, bad = validate_reply("Benar kak, harganya Rp500.000 saja.", facts, "harganya 500 ribu kan?")
    assert not ok and "angka:500000" in bad
    ok, _ = check_numbers("Untuk panggul 104 cm, ukuran L.", {"u": ["L"]}, user_text="lingkar panggul 104 cm")
    assert ok
