import pytest
from fastapi.testclient import TestClient

from main import create_app


@pytest.fixture(scope="module")
def client(container):
    return TestClient(create_app(container, service_token=""))


def test_health(client):
    j = client.get("/health").json()
    assert j["status"] == "ok" and j["data"]["products"] == 78 and j["intent_mode"] == "keyword_fallback"


def test_predict_intent_labels_fallback(client):
    j = client.post("/api/v1/predict-intent", json={"text": "bahannya apa?"}).json()
    assert j["intent_source"] == "keyword_fallback" and j["confidence"] is None and "bukan model ML" in j["note"]
    assert client.post("/api/v1/predict-intent", json={"text": ""}).status_code == 422


def test_chat_contract(client):
    r = client.post("/api/v1/chat", json={"text": "Ukuran L masih ada?", "product_id": "BRK-021"})
    j = r.json()
    assert r.status_code == 200
    assert set(j) >= {"reply", "intent", "confidence", "products", "quick_replies", "slots", "handoff", "source"}


def test_chat_bad_payload_is_clean_422(client):
    r = client.post("/api/v1/chat", json={"product_id": "BRK-001"})
    assert r.status_code == 422 and r.json() == {"detail": "Input tidak valid", "fields": ["text"]}
    assert client.post("/api/v1/chat", json={"text": "hi", "lang": "fr"}).status_code == 422


def test_tool_endpoints(client):
    assert client.post("/api/v1/size-helper", json={"chest_cm": 92, "product_id": "BRK-021"}).json()[
        "recommended_size"] == "S"
    assert client.post("/api/v1/size-helper", json={"chest_cm": 999}).status_code == 422
    assert client.get("/api/v1/products/brk-007/alternatives").json()["found"] is True
    assert client.get("/api/v1/products/BRK-999/alternatives").status_code == 404
    assert client.post("/api/v1/recommend", json={"occasion": "Formal"}).json()["missing"] == "budget_max"


def test_swagger_available(client):
    assert client.get("/openapi.json").status_code == 200


def test_service_token_guards_api_but_not_health(container):
    c = TestClient(create_app(container, service_token="rahasia"))
    body = {"text": "halo"}
    assert c.get("/health").status_code == 200
    assert c.post("/api/v1/chat", json=body).status_code == 401
    assert c.post("/api/v1/chat", json=body, headers={"x-service-token": "salah"}).status_code == 401
    assert c.post("/api/v1/chat", json=body, headers={"x-service-token": "rahasia"}).status_code == 200
