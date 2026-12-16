def test_asks_occasion_then_budget(container):
    r = container.recommender
    assert r.recommend({})["missing"] == "occasion"
    assert r.recommend({"occasion": "Formal"})["missing"] == "budget_max"


def test_filters_are_respected(container):
    out = container.recommender.recommend({"occasion": "Formal", "budget_max": 1_500_000})
    assert out["status"] == "ok" and 1 <= len(out["products"]) <= 3
    for c in out["products"]:
        p = container.store.get(c["product_id"])
        assert p["occasion"] == "Formal" and p["price_idr"] <= 1_500_000 and p["stock"] > 0 and c["reason"]


def test_color_ranked_first(container):
    out = container.recommender.recommend({"occasion": "Kasual", "budget_max": 3_000_000, "colors": ["Biru"]})
    assert container.store.get(out["products"][0]["product_id"])["color_primary"] == "Biru"


def test_empty_reports_cheapest(container):
    out = container.recommender.recommend({"occasion": "Formal", "budget_max": 500_000})
    assert out["status"] == "empty" and out["cheapest_matching_price"] == 675_000


def test_chest_filter_excludes_fabric_and_unavailable(container):
    out = container.recommender.recommend({"occasion": "Formal", "budget_max": 3_500_000, "chest_cm": 100,
                                           "category": "Kemeja Pria"})
    # 100+4=104 -> men S; kemeja pria Formal berstok hanya M / XL -> tidak ada yang pas
    assert out["status"] == "empty"
    kain = container.recommender.recommend({"occasion": "Formal", "budget_max": 3_500_000, "chest_cm": 90,
                                            "category": "Kain"})
    assert kain["status"] == "empty"


def test_category_filter(container):
    out = container.recommender.recommend({"occasion": "Kasual", "budget_max": 3_000_000, "category": "Blouse"})
    assert all(c["category"] == "Blouse" for c in out["products"])
