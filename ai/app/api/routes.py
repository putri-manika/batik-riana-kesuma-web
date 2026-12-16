"""Endpoint HTTP. Logika bisnis ada di app/services; router hanya validasi & pemetaan error."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request

from app.models.schemas import (ChatRequest, ChatResponse, IntentRequest, IntentResponse, RecommendRequest,
                                SizeRequest)
from app.services.container import Container
from app.services.size_helper import SizeInputError

router = APIRouter()


def _c(request: Request) -> Container:
    return request.app.state.container


@router.get("/health", tags=["system"])
def health(request: Request):
    c = _c(request)
    return {
        "status": "ok",
        "intent_mode": c.intents.mode,
        "intent_model_note": c.intents.load_error,
        "llm_enabled": c.llm.enabled,
        "llm_model": getattr(c.llm, "model", None) if c.llm.enabled else None,
        "data": {"products": len(c.store.products), "faq_indexed": len(c.faq.items),
                 "faq_excluded_unconfirmed": c.faq.excluded_ids,
                 "size_charts": sorted(c.store.size_charts)},
    }


@router.post("/api/v1/predict-intent", response_model=IntentResponse, tags=["intent"])
def predict_intent(body: IntentRequest, request: Request):
    c = _c(request)
    res = c.intents.predict(body.text)
    note = None
    if res.source == "keyword_fallback":
        note = ("Model intent belum tersedia (" + (c.intents.load_error or "-") + "). "
                "Hasil ini dari router kata kunci sementara, bukan model ML.")
    elif res.source == "rule":
        note = "Label dari aturan (sapaan/hubungi_admin tidak ada di dataset intent), bukan prediksi model."
    return IntentResponse(intent=res.intent, confidence=res.confidence, intent_source=res.source,
                          model_name=res.model_name, top=res.top, is_confident=c.intents.is_confident(res),
                          note=note)


@router.post("/api/v1/chat", response_model=ChatResponse, tags=["chat"])
def chat(body: ChatRequest, request: Request):
    return _c(request).pipeline.handle(body.text, body.product_id, body.slots, body.lang)


@router.post("/api/v1/size-helper", tags=["tools"])
def size_helper(body: SizeRequest, request: Request):
    try:
        return _c(request).sizes.recommend(body.chest_cm, body.hip_cm, body.product_id, body.gender)
    except SizeInputError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.get("/api/v1/products/{product_id}/alternatives", tags=["tools"])
def alternatives(product_id: str, request: Request, size: str | None = None):
    try:
        return _c(request).alternatives.find(product_id.strip().upper(), size)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Produk {product_id} tidak ditemukan")


@router.post("/api/v1/recommend", tags=["tools"])
def recommend(body: RecommendRequest, request: Request):
    return _c(request).recommender.recommend(body.model_dump(exclude_none=True))
