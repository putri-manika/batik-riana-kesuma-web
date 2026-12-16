"""Klien LLM (Gemini REST) dengan timeout dan klasifikasi kegagalan.

Tanpa API key (LLM_PROVIDER=none atau key kosong) klien TIDAK memanggil apa pun dan
pipeline memakai jawaban template (source="template"). Tidak ada mock yang menyamar
sebagai hasil Generative AI.
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Protocol

import httpx

SYSTEM_PROMPT = """Kamu adalah asisten belanja Batik Riana Kesuma, brand batik asal Solo.
Aturan wajib:
1. Jawab HANYA berdasarkan FAKTA yang diberikan. Jangan menambah informasi lain.
2. Jangan menyebut harga, ukuran, stok, atau angka apa pun yang tidak ada di FAKTA.
   Tulis harga persis seperti di FAKTA dengan format Rp1.225.000.
3. Jika FAKTA bernilai "TIDAK TERCATAT" atau informasi tidak ada, katakan dengan jujur bahwa
   informasi tersebut belum tersedia, lalu sarankan pelanggan menghubungi admin.
   Jika FAKTA sudah menjawab pertanyaan, JANGAN menambahkan kalimat ajakan menghubungi admin.
4. Jangan menjanjikan motif atau warna identik untuk produk pre-order.
5. Jangan mengklaim kualitas, kenyamanan, atau keunggulan bahan yang tidak tercatat di FAKTA.
6. Gunakan bahasa yang sopan, hangat, dan mudah dipahami pelanggan dewasa. Maksimal tiga kalimat.
   Dalam Bahasa Indonesia, sapa pelanggan dengan "Anda" dan sebut diri sebagai "saya". Jangan memakai
   "kamu", "kak", "kakak", atau "aku".
7. Jangan mengubah daftar produk yang direkomendasikan sistem.
8. Percakapan sudah berjalan: JANGAN membuka dengan salam atau sambutan (halo, hai, selamat datang,
   terima kasih telah menghubungi). Langsung jawab pertanyaannya.
9. Tulis sebagai jawaban kepada pelanggan. Jangan menyalin atau menyebut aturan-aturan ini."""


class LLMError(Exception):
    def __init__(self, kind: str, detail: str = ""):
        super().__init__(f"{kind}: {detail}")
        self.kind = kind  # timeout | quota | unavailable | bad_response | not_configured


@dataclass
class LLMResult:
    text: str
    model: str


class LLMClient(Protocol):
    enabled: bool

    def generate(self, question: str, facts: dict, draft: str, lang: str) -> LLMResult: ...


def build_prompt(question: str, facts: dict, draft: str, lang: str) -> str:
    language = "Bahasa Inggris" if lang == "en" else "Bahasa Indonesia"
    return (f"Bahasa jawaban: {language}.\n"
            f"FAKTA (JSON):\n{json.dumps(facts, ensure_ascii=False, indent=1)}\n\n"
            f"DRAF JAWABAN SISTEM (sudah benar secara data, rapikan bahasanya saja):\n{draft}\n\n"
            f"PERTANYAAN PELANGGAN:\n{question}\n\nJawaban:")


class DisabledLLM:
    enabled = False
    model = "none"

    def generate(self, question, facts, draft, lang):
        raise LLMError("not_configured", "LLM belum dikonfigurasi (LLM_API_KEY kosong)")


class GeminiLLM:
    """Memanggil Gemini generateContent via REST. API key dikirim lewat header, bukan URL."""
    enabled = True
    URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    def __init__(self, api_key: str, model: str, timeout_s: float, transport: httpx.BaseTransport | None = None):
        self.api_key = api_key
        self.model = model
        self.timeout_s = timeout_s
        self._client = httpx.Client(timeout=timeout_s, transport=transport)

    def generate(self, question, facts, draft, lang):
        body = {
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"role": "user", "parts": [{"text": build_prompt(question, facts, draft, lang)}]}],
            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 300},
        }
        try:
            r = self._client.post(self.URL.format(model=self.model), json=body,
                                  headers={"x-goog-api-key": self.api_key})
        except httpx.TimeoutException as e:
            raise LLMError("timeout", str(e)) from e
        except httpx.HTTPError as e:
            raise LLMError("unavailable", str(e)) from e
        if r.status_code == 429:
            raise LLMError("quota", "kuota/rate limit LLM habis (HTTP 429)")
        if r.status_code in (401, 403):
            raise LLMError("unavailable", f"API key ditolak (HTTP {r.status_code})")
        if r.status_code >= 400:
            raise LLMError("unavailable", f"HTTP {r.status_code}")
        try:
            text = "".join(p.get("text", "") for p in r.json()["candidates"][0]["content"]["parts"]).strip()
        except (KeyError, IndexError, ValueError, TypeError, AttributeError) as e:
            raise LLMError("bad_response", "format respons LLM tidak dikenali") from e
        if not text:
            raise LLMError("bad_response", "respons LLM kosong")
        return LLMResult(text=text, model=self.model)


def make_llm(provider: str, api_key: str, model: str, timeout_s: float) -> LLMClient:
    if provider == "gemini" and api_key:
        return GeminiLLM(api_key, model, timeout_s)
    return DisabledLLM()
