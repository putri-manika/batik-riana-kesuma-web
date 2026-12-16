"""Skema request/response API (Pydantic) dengan contoh untuk Swagger."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ChatRequest(BaseModel):
    text: str = Field(..., description="Pesan pelanggan. Validasi panjang dilakukan pipeline (pesan ramah, bukan error).")
    product_id: str | None = Field(None, description="ID produk dari halaman detail (opsional), mis. BRK-021.")
    slots: dict = Field(default_factory=dict,
                        description="State dialog dari respons sebelumnya (kirim balik apa adanya).")
    lang: Literal["id", "en"] = "id"

    model_config = ConfigDict(json_schema_extra={"examples": [
        {"text": "Ukuran L masih ada?", "product_id": "BRK-021", "slots": {}, "lang": "id"},
        {"text": "Cari batik buat kondangan budget 1,5 juta", "slots": {}, "lang": "id"},
        {"text": "Sampai 1,5 juta", "slots": {"occasion": "Formal", "awaiting": "budget_max"}, "lang": "id"},
    ]})


class ProductCard(BaseModel):
    product_id: str
    name: str
    category: str
    price_idr: int = Field(..., description="Harga (untuk produk bervarian: harga mulai/termurah).")
    price_max_idr: int | None = Field(None, description="Harga tertinggi; lebih besar dari price_idr bila produk bervarian.")
    is_price_dummy: bool = Field(False, description="true = harga contoh dari tim, bukan harga resmi.")
    stock_status: str
    sizes_available: list[str]
    image_url: str | None = None
    reason: str | None = None


class Handoff(BaseModel):
    requested: bool
    channel: str
    contact: str | None = Field(None, description="Nomor uji tim dari env ADMIN_WHATSAPP_TEST_NUMBER, bukan nomor resmi UMKM.")
    url: str | None = None
    text: str | None = None
    is_test_number: bool
    product_id: str | None = None


class ChatResponse(BaseModel):
    reply: str
    intent: str | None
    confidence: float | None = Field(None, description="Skor model; null bila intent dari aturan, quick reply, "
                                                       "state dialog, atau router kata kunci cadangan.")
    intent_source: str | None = Field(None, description="model | rule (sapaan/hubungi_admin) | quick_reply | "
                                                        "dialog_state | keyword_fallback (model tidak tersedia)")
    products: list[ProductCard]
    quick_replies: list[str]
    slots: dict
    handoff: Handoff | None
    source: Literal["llm", "template"] = Field(..., description="llm = dirapikan LLM dan lolos guardrail; "
                                                             "template = jawaban deterministik dari data.")
    fallback_reason: str | None = None
    product_id: str | None = None


class IntentRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)
    model_config = ConfigDict(json_schema_extra={"examples": [{"text": "kemeja ini bahannya apa ya kak?"}]})


class IntentResponse(BaseModel):
    intent: str
    confidence: float | None
    intent_source: str
    model_name: str | None
    top: list[dict]
    is_confident: bool
    note: str | None = None


class SizeRequest(BaseModel):
    chest_cm: float = Field(..., description="Lingkar dada tubuh (cm).")
    hip_cm: float | None = Field(None, description="Lingkar panggul tubuh (cm), hanya dipakai untuk Dress.")
    product_id: str | None = None
    gender: Literal["Perempuan", "Laki-laki"] | None = None
    model_config = ConfigDict(json_schema_extra={"examples": [{"chest_cm": 92, "product_id": "BRK-021"}]})


class RecommendRequest(BaseModel):
    occasion: Literal["Formal", "Semi-Formal", "Kasual"] | None = None
    budget_max: int | None = Field(None, gt=0)
    category: str | None = None
    colors: list[str] | None = None
    size: str | None = None
    chest_cm: float | None = None
    model_config = ConfigDict(json_schema_extra={"examples": [{"occasion": "Formal", "budget_max": 1500000}]})
