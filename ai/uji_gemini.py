"""Uji fitur Generative AI (Gemini) chatbot Batik Riana Kesuma dengan API key asli.

Cara pakai (dari folder proyek, setelah .env diisi):
    python uji_gemini.py

Langkah:
  1. Cek koneksi langsung ke Gemini (API key dan nama model valid atau tidak).
  2. Jalankan pertanyaan contoh lewat pipeline chatbot dan tampilkan apakah jawabannya
     dirapikan LLM (source=llm) atau jatuh ke template (source=template + fallback_reason).
Hasil lengkap disimpan ke logs/uji_gemini.csv (folder logs/ tidak ikut di-commit).
API key tidak pernah dicetak.
"""
from __future__ import annotations

import csv
import sys
import time
from collections import Counter
from pathlib import Path

import httpx

ROOT = Path.cwd()
sys.path.insert(0, str(ROOT))
try:
    from app.config.settings import settings
    from app.services.container import build
except ModuleNotFoundError:
    sys.exit("Jalankan dari folder proyek (yang berisi main.py), mis.: cd batik-riana-ai && python uji_gemini.py")

BASE = "https://generativelanguage.googleapis.com/v1beta"

# (teks, product_id, lang) -- mencakup alur yang memakai LLM dan yang memang selalu template
QUESTIONS = [
    ("Harganya berapa?", "BRK-021", "id"),
    ("Ukuran L masih ada?", "BRK-021", "id"),
    ("Bahannya apa dan cara merawatnya gimana?", "BRK-021", "id"),
    ("Cari batik buat kondangan budget 1,5 juta", None, "id"),
    ("Lingkar dada saya 96 cm, cocok ukuran apa?", "BRK-021", "id"),
    ("Bisa pre order?", None, "id"),
    ("Bagaimana cara mencuci batik?", None, "id"),
    ("Di mana lokasi showroom?", None, "id"),
    ("Ongkir ke Surabaya berapa?", None, "id"),
    ("Berapa lama pengiriman?", None, "id"),
    ("Siapa presiden Indonesia?", None, "id"),
    ("Halo kak", None, "id"),
    ("Saya mau bicara dengan admin", None, "id"),
    ("How much is this shirt?", "BRK-021", "en"),
    ("How do I wash batik?", None, "en"),
]


def step1_ping() -> bool:
    print("=" * 70)
    print("LANGKAH 1 - koneksi langsung ke Gemini")
    print(f"  LLM_PROVIDER = {settings.llm_provider}")
    print(f"  LLM_MODEL    = {settings.llm_model}")
    print(f"  LLM_API_KEY  = {'terisi (' + str(len(settings.llm_api_key)) + ' karakter)' if settings.llm_api_key else 'KOSONG'}")
    if settings.llm_provider != "gemini" or not settings.llm_api_key:
        print("  -> GAGAL: isi LLM_PROVIDER=gemini dan LLM_API_KEY di file .env")
        return False
    headers = {"x-goog-api-key": settings.llm_api_key}
    body = {"contents": [{"role": "user", "parts": [{"text": "Balas satu kata: OK"}]}],
            "generationConfig": {"temperature": 0, "maxOutputTokens": 20}}
    t0 = time.time()
    try:
        r = httpx.post(f"{BASE}/models/{settings.llm_model}:generateContent", json=body, headers=headers,
                       timeout=30)
    except httpx.HTTPError as e:
        print(f"  -> GAGAL: tidak bisa menghubungi Gemini ({type(e).__name__}). Cek koneksi internet/proxy.")
        return False
    dt = time.time() - t0
    if r.status_code == 200:
        print(f"  -> OK: model menjawab dalam {dt:.1f} detik (LLM_TIMEOUT_S={settings.llm_timeout_s:g})")
        if dt > settings.llm_timeout_s:
            print("     PERINGATAN: lebih lambat dari LLM_TIMEOUT_S; jawaban pipeline bisa jatuh ke template "
                  "(llm_timeout). Naikkan LLM_TIMEOUT_S bila sering terjadi.")
        return True
    try:
        msg = r.json().get("error", {}).get("message", r.text[:300])
    except ValueError:
        msg = r.text[:300]
    print(f"  -> GAGAL: HTTP {r.status_code}: {msg}")
    if r.status_code in (400, 401, 403):
        print("     Kemungkinan API key tidak valid / belum diaktifkan untuk Gemini API.")
    if r.status_code == 404:
        print("     Nama model tidak ditemukan. Model yang tersedia untuk key ini (mengandung 'flash'):")
        try:
            lm = httpx.get(f"{BASE}/models", headers=headers, params={"pageSize": 200}, timeout=30).json()
            names = [m["name"].removeprefix("models/") for m in lm.get("models", [])
                     if "generateContent" in m.get("supportedGenerationMethods", [])]
            for n in [n for n in names if "flash" in n] or names[:20]:
                print(f"       {n}")
        except Exception:  # daftar model hanya bantuan
            print("       (daftar model tidak bisa diambil)")
    if r.status_code == 429:
        print("     Kuota/rate limit habis. Tunggu sebentar atau cek kuota di Google AI Studio.")
    return False


def step2_pipeline() -> None:
    print("=" * 70)
    print("LANGKAH 2 - pertanyaan contoh lewat pipeline chatbot")
    c = build(settings)
    rows = []
    for text, pid, lang in QUESTIONS:
        t0 = time.time()
        res = c.pipeline.handle(text, pid, {}, lang)
        rows.append({"text": text, "product_id": pid or "", "lang": lang, "intent": res["intent"],
                     "source": res["source"], "fallback_reason": res["fallback_reason"] or "",
                     "detik": round(time.time() - t0, 2), "reply": res["reply"]})
        tag = res["source"] + (f" ({res['fallback_reason']})" if res["fallback_reason"] else "")
        print(f"\n[{tag}] {text}" + (f"  [product_id={pid}]" if pid else ""))
        print(f"  intent={res['intent']}  waktu={rows[-1]['detik']} dtk")
        print("  " + res["reply"].replace("\n", "\n  "))
    out = ROOT / "logs" / "uji_gemini.csv"
    out.parent.mkdir(exist_ok=True)
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    print("=" * 70)
    print("RINGKASAN")
    for (src, reason), n in Counter((r["source"], r["fallback_reason"] or "-") for r in rows).most_common():
        print(f"  {src:9} {reason:22} {n}")
    print(f"\nHasil lengkap : {out}")
    print(f"Log kejadian  : {ROOT / 'logs' / 'guardrail_events.jsonl'} (llm_error, guardrail_reject, ...)")
    print("Cara membaca: yang menandakan masalah LLM hanya fallback_reason berawalan 'llm_' dan\n"
          "'guardrail_rejected'. source=template tanpa fallback_reason, 'topic_not_in_faq', dan 'low_confidence'\n"
          "itu normal: alur tersebut (sapaan, di luar konteks, hubungi admin, topik yang belum ada di FAQ,\n"
          "klarifikasi) memang tidak memakai LLM.")


if __name__ == "__main__":
    if step1_ping():
        step2_pipeline()
    else:
        print("\nPerbaiki langkah 1 dulu; langkah 2 dilewati agar tidak semua jawaban jatuh ke template.")
