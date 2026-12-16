"""Guardrail jawaban LLM: angka/ukuran harus sesuai fakta, tanpa janji/klaim terlarang."""
from __future__ import annotations

import json
import re
import time
from pathlib import Path

from app.utils.numbers import check_numbers

# Janji/klaim yang tidak didukung data (lihat FAQ-010 dan FAQ-021)
BANNED_PATTERNS = [
    r"\bidentik\b", r"\bsama persis\b", r"\bpersis sama\b", r"\bdijamin\b", r"\bgaransi\b",
    r"\btidak (akan )?luntur\b", r"\banti[- ]?luntur\b", r"\bpaling nyaman\b", r"\bterbaik\b",
    r"\bguaranteed\b", r"\bidentical\b", r"\bwon'?t fade\b",
    # instruksi prompt yang bocor ke jawaban (pernah terjadi: "silakan tawarkan bantuan kepada admin kami")
    r"\btawarkan bantuan\b", r"\bFAKTA\b", r"\bDRAF\b",
]


# Salam/sambutan di awal jawaban LLM. Sapaan pelanggan dijawab template (bukan LLM), jadi jawaban LLM
# selalu berada di tengah percakapan dan tidak perlu dibuka dengan salam.
_OPENING_SENTENCE = re.compile(
    r"^\s*(selamat datang|welcome|terima kasih (telah|sudah|atas) (menghubungi|bertanya|kunjungan)|"
    r"thank you for (contacting|reaching out|visiting|your question)|thanks for (contacting|reaching out|asking))"
    r"[^.!?\n]*[.!?]+\s*", re.IGNORECASE)
_OPENING_WORD = re.compile(
    r"^\s*(halo|hallo|hai|hi|hello|hey|selamat (pagi|siang|sore|malam))\b"
    r"(\s+(kak|kakak|ka|sis|gan|bapak|ibu|there))?\s*[,.!]*\s*", re.IGNORECASE)


def strip_opening_greeting(reply: str) -> str:
    """Buang salam/sambutan di awal jawaban. Bila sisanya kosong, kembalikan teks asli."""
    out = reply
    for _ in range(3):
        new = _OPENING_WORD.sub("", _OPENING_SENTENCE.sub("", out, count=1), count=1)
        if new == out:
            break
        out = new
    out = out.strip()
    if not out:
        return reply
    return out[0].upper() + out[1:]


def validate_reply(reply: str, facts: dict, user_text: str) -> tuple[bool, list[str]]:
    ok, bad = check_numbers(reply, facts, user_text)
    for pat in BANNED_PATTERNS:
        if re.search(pat, reply, re.IGNORECASE) and not re.search(pat, json.dumps(facts, ensure_ascii=False),
                                                                     re.IGNORECASE):
            bad.append(f"frasa:{pat}")
    return (not bad), bad


class EventLog:
    """Catat kejadian guardrail/fallback ke JSONL untuk evaluasi."""

    def __init__(self, log_dir: Path):
        self.path = log_dir / "guardrail_events.jsonl"

    def write(self, event: str, **data) -> None:
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            rec = {"ts": time.strftime("%Y-%m-%dT%H:%M:%S"), "event": event, **data}
            with self.path.open("a", encoding="utf-8") as f:
                f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        except OSError:
            pass  # logging tidak boleh menggagalkan respons
