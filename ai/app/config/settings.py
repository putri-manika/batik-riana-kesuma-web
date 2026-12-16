"""Konfigurasi aplikasi dari environment variable (lihat .env.example).

Credential (LLM_API_KEY) hanya dibaca dari environment, tidak pernah ditulis di kode.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")


def _bool(name: str, default: bool) -> bool:
    v = os.getenv(name)
    return default if v is None else v.strip().lower() in {"1", "true", "yes", "ya"}


@dataclass(frozen=True)
class Settings:
    data_dir: Path = ROOT / "data" / "processed"
    model_path: Path = ROOT / "models" / "intent_model.joblib"
    log_dir: Path = ROOT / "logs"

    # Intent
    intent_threshold: float = float(os.getenv("INTENT_THRESHOLD", "0.5"))

    # FAQ retrieval
    faq_threshold: float = float(os.getenv("FAQ_THRESHOLD", "0.30"))
    faq_top_k: int = 3
    include_unconfirmed_faq: bool = _bool("INCLUDE_UNCONFIRMED_FAQ", False)

    # Size helper -- ASUMSI TIM, belum dikonfirmasi UMKM
    ease_chest_cm: float = float(os.getenv("EASE_CHEST_CM", "4"))
    ease_hip_cm: float = float(os.getenv("EASE_HIP_CM", "4"))

    # LLM
    llm_provider: str = os.getenv("LLM_PROVIDER", "none").strip().lower()  # none | gemini
    llm_api_key: str = os.getenv("LLM_API_KEY", "")
    llm_model: str = os.getenv("LLM_MODEL", "gemini-2.5-flash")
    llm_timeout_s: float = float(os.getenv("LLM_TIMEOUT_S", "5"))

    # Handoff admin -- nomor uji tim, BUKAN nomor resmi UMKM
    admin_whatsapp: str = os.getenv("ADMIN_WHATSAPP_TEST_NUMBER", "")
    service_token: str = os.getenv("AI_SERVICE_TOKEN", "")

    max_text_len: int = 500
    cors_origins: list[str] = field(
        default_factory=lambda: [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
    )


settings = Settings()
