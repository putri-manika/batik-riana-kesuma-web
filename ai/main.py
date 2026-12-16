"""Entry point FastAPI. Jalankan: uvicorn main:app --reload"""
from __future__ import annotations

import hmac
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router
from app.config.settings import settings
from app.services.container import build

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("batik-riana-ai")


def create_app(container=None, service_token: str | None = None) -> FastAPI:
    app = FastAPI(title="Batik Riana Kesuma AI Chatbot API", version="0.1.0",
                  description="Backend chatbot product discovery (Capstone A26-CS290). Dokumentasi: /docs")
    app.state.container = container or build(settings)
    if settings.cors_origins:
        app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                           allow_methods=["GET", "POST"], allow_headers=["*"])
    token = (settings.service_token if service_token is None else service_token).encode()
    if token:
        @app.middleware("http")
        async def _require_token(request: Request, call_next):
            given = request.headers.get("x-service-token", "").encode()
            if request.url.path.startswith("/api/") and not hmac.compare_digest(given, token):
                return JSONResponse(status_code=401, content={"detail": "Token layanan tidak valid"})
            return await call_next(request)

    @app.exception_handler(RequestValidationError)
    async def _validation(request: Request, exc: RequestValidationError):
        fields = [".".join(str(x) for x in e["loc"][1:]) or "body" for e in exc.errors()]
        return JSONResponse(status_code=422, content={"detail": "Input tidak valid", "fields": fields})

    @app.exception_handler(Exception)
    async def _unhandled(request: Request, exc: Exception):
        log.exception("Unhandled error")
        return JSONResponse(status_code=500, content={"detail": "Terjadi kendala pada layanan. Silakan coba lagi."})

    app.include_router(router)
    c = app.state.container
    log.info("Intent mode: %s | LLM enabled: %s | produk: %d", c.intents.mode, c.llm.enabled, len(c.store.products))
    return app


app = create_app()
