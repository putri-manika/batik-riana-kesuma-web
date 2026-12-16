"""Merakit seluruh komponen dari Settings (satu kali saat startup)."""
from __future__ import annotations

from dataclasses import dataclass

from app.config.settings import Settings
from app.services.alternatives import AlternativeService
from app.services.chat_pipeline import ChatPipeline
from app.services.data_store import DataStore
from app.services.faq_service import FaqService
from app.services.intent_service import IntentService
from app.services.llm_client import LLMClient, make_llm
from app.services.product_service import ProductService
from app.services.recommender import Recommender
from app.services.size_helper import SizeHelper
from app.utils.guardrails import EventLog


@dataclass
class Container:
    settings: Settings
    store: DataStore
    intents: IntentService
    products: ProductService
    faq: FaqService
    sizes: SizeHelper
    alternatives: AlternativeService
    recommender: Recommender
    llm: LLMClient
    pipeline: ChatPipeline


def build(settings: Settings, llm: LLMClient | None = None) -> Container:
    store = DataStore.load(settings.data_dir)
    intents = IntentService(settings.model_path, settings.intent_threshold)
    products = ProductService(store)
    faq = FaqService(store.faq, settings.faq_threshold, settings.faq_top_k, settings.include_unconfirmed_faq)
    sizes = SizeHelper(store, settings.ease_chest_cm, settings.ease_hip_cm)
    alternatives = AlternativeService(store)
    recommender = Recommender(store, sizes)
    llm = llm or make_llm(settings.llm_provider, settings.llm_api_key, settings.llm_model, settings.llm_timeout_s)
    pipeline = ChatPipeline(intents, products, faq, sizes, alternatives, recommender, llm,
                            EventLog(settings.log_dir), settings.admin_whatsapp, settings.max_text_len)
    return Container(settings, store, intents, products, faq, sizes, alternatives, recommender, llm, pipeline)
