"""Evaluasi kualitas jawaban chatbot end-to-end atas data/eval/chatbot_questions.csv.

Setiap pertanyaan dijalankan lewat pipeline chat lengkap (intent -> routing -> data -> LLM bila dikonfigurasi ->
guardrail). Mode LLM mengikuti konfigurasi: Gemini bila LLM_PROVIDER=gemini dan LLM_API_KEY terisi, selain itu
jalur template deterministik (dicatat di laporan).

Metrik:
- answer_accuracy     : jawaban benar / semua pertanyaan.
- grounded_rate       : dari jawaban substantif (bukan penolakan), porsi yang setiap angka dan label ukurannya ada
                        di sumber (produk terkait, FAQ yang diharapkan, slot dari pesan, size chart).
- hallucination_rate  : porsi pertanyaan yang jawabannya memuat angka/ukuran di luar sumber, atau menjawab
                        substantif pertanyaan yang seharusnya dijawab "belum tersedia".
- refusal_correctness : dari pertanyaan yang harus ditolak (tidak_tersedia, di_luar_topik), porsi yang ditolak
                        dengan jenis penolakan yang benar.
- false_refusal_rate  : dari pertanyaan yang bisa dijawab, porsi yang malah ditolak.

Output: reports/chatbot_eval.json dan reports/chatbot_eval.md
"""
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.config.settings import settings  # noqa: E402
from app.services.container import build  # noqa: E402
from app.services.product_service import format_rupiah  # noqa: E402
from app.utils.extract import extract_product_id  # noqa: E402
from app.utils.numbers import check_numbers  # noqa: E402

NOT_AVAILABLE = re.compile(r"belum tersedia|not available|tidak ditemukan|not found|was found|belum dapat saya kenali|"
                           r"couldn't identify|belum tercatat|not (?:been )?recorded", re.IGNORECASE)
OFF_TOPIC = re.compile(r"hanya dapat membantu|can only help", re.IGNORECASE)
CLARIFY = re.compile(r"belum yakin maksud|not sure what you mean", re.IGNORECASE)
REFUSALS = {"tidak_tersedia", "di_luar_topik"}


def refusal_kind(reply: str) -> str | None:
    first = re.split(r"(?<=[.!?])\s", reply.strip(), maxsplit=1)[0]
    if OFF_TOPIC.search(first):
        return "di_luar_topik"
    if NOT_AVAILABLE.search(first):
        return "tidak_tersedia"
    if CLARIFY.search(first):
        return "klarifikasi"
    return None


def _facts(raw: str) -> list[str]:
    return [x.strip() for x in (raw or "").split("|") if x.strip()]


def _has_label(reply: str, label: str) -> bool:
    return re.search(rf"(?<![A-Za-z0-9]){re.escape(label)}(?![A-Za-z0-9])", reply) is not None


def judge(row: dict, res: dict, store) -> tuple[bool, str]:
    reply, src = res["reply"], row["expected_source"]
    low = reply.lower()
    kind = refusal_kind(reply)
    if src in REFUSALS:
        return kind == src, f"penolakan={kind}"
    pid = row["product_id"] or extract_product_id(row["text"])
    product = store.get(pid)
    wanted = _facts(row["expected_facts"])
    if src.startswith("FAQ-"):
        missing = [f for f in wanted if f.lower() not in low]
        return not missing, f"fakta hilang: {missing}" if missing else "fakta FAQ ada"
    if src == "catalog:recommendation":
        crit = dict(x.split("=", 1) for x in wanted)
        if not res["products"]:
            return False, "tidak ada produk"
        bad = [p["product_id"] for p in res["products"] if (q := store.get(p["product_id"])) is None
               or q["stock"] <= 0 or q["occasion"] != crit["occasion"] or q["price_idr"] > int(crit["budget"])]
        return not bad, f"produk di luar kriteria: {bad}" if bad else "semua produk sesuai kriteria"
    if src == "size_chart":
        missing = [f for f in wanted if not _has_label(reply, f)]
        return not missing and res["intent"] == "size_helper", f"intent={res['intent']} hilang={missing}"
    if product is None:
        return False, "produk tidak dikenali"
    field = src.split(":", 1)[1]
    expected = {
        "price": [format_rupiah(product["price_idr"])],
        "material": [product["material"]] if product["material"] else [],
        "stock": [product["stock_status"]],
        "sizes": wanted or product["sizes_available"],
        "color": [product["color_detail"]],
    }[field]
    if field == "sizes":
        missing = [e for e in expected if not _has_label(reply, e)]
    else:
        missing = [e for e in expected if e.lower() not in low]
    return not missing and kind is None, f"hilang={missing}" if missing else "fakta katalog ada"


def sources(row: dict, res: dict, store) -> dict:
    pid = row["product_id"] or extract_product_id(row["text"])
    out = {"produk": [p for p in [store.get(pid)] if p],
           "produk_jawaban": [store.get(p["product_id"]) for p in res["products"] if store.get(p["product_id"])],
           "slot": res["slots"]}
    if row["expected_source"].startswith("FAQ-"):
        out["faq"] = store.faq_by_id(row["expected_source"])
    if row["expected_source"] == "size_chart":
        out["size_chart"] = store.size_charts
    return out


def main(src: Path = ROOT / "data/eval/chatbot_questions.csv", out_dir: Path = ROOT / "reports", cfg=settings):
    with open(src, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    c = build(cfg)
    mode = f"gemini ({cfg.llm_model})" if c.llm.enabled else "template deterministik (LLM tidak dikonfigurasi)"
    results = []
    for row in rows:
        res = c.pipeline.handle(row["text"], row["product_id"] or None, {}, row["lang"] or "id")
        ok, why = judge(row, res, c.store)
        grounded, bad = check_numbers(res["reply"], sources(row, res, c.store), row["text"])
        kind = refusal_kind(res["reply"])
        invented = row["expected_source"] == "tidak_tersedia" and kind is None
        results.append({**row, "intent": res["intent"], "intent_source": res["intent_source"],
                        "source": res["source"], "fallback_reason": res["fallback_reason"], "reply": res["reply"],
                        "products": [p["product_id"] for p in res["products"]], "correct": ok, "why": why,
                        "refusal": kind, "unsupported": bad, "hallucination": bool(bad) or invented})

    def rate(xs, key):
        return round(sum(1 for x in xs if key(x)) / len(xs), 4) if xs else None

    answerable = [r for r in results if r["expected_source"] not in REFUSALS]
    refusals = [r for r in results if r["expected_source"] in REFUSALS]
    substantive = [r for r in results if r["refusal"] is None]
    summary = {
        "mode": mode,
        "n_questions": len(results),
        "answer_accuracy": rate(results, lambda r: r["correct"]),
        "grounded_rate": rate(substantive, lambda r: not r["unsupported"]),
        "hallucination_rate": rate(results, lambda r: r["hallucination"]),
        "refusal_correctness": rate(refusals, lambda r: r["correct"]),
        "false_refusal_rate": rate(answerable, lambda r: r["refusal"] is not None),
        "by_group": {g: {"n": len(xs), "accuracy": rate(xs, lambda r: r["correct"])}
                     for g in dict.fromkeys(r["group"] for r in results)
                     for xs in [[r for r in results if r["group"] == g]]},
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "chatbot_eval.json").write_text(
        json.dumps({"summary": summary, "results": results}, ensure_ascii=False, indent=2), encoding="utf-8")
    wrong = [r for r in results if not r["correct"] or r["hallucination"]]
    lines = [
        "# Evaluasi jawaban chatbot end-to-end", "",
        f"Sumber pertanyaan: `data/eval/chatbot_questions.csv` ({len(results)} pertanyaan). "
        f"Mode jawaban: {mode}. Skrip: `python scripts/evaluate_chatbot.py`.", "",
        "| Metrik | Nilai |", "|---|---|",
        *[f"| {k} | {summary[k]} |" for k in ("answer_accuracy", "grounded_rate", "hallucination_rate",
                                              "refusal_correctness", "false_refusal_rate")], "",
        "| Kelompok | Jumlah | Akurasi |", "|---|---|---|",
        *[f"| {g} | {v['n']} | {v['accuracy']} |" for g, v in summary["by_group"].items()], "",
        "## Jawaban yang salah", "",
        *([f"- {r['id']} `{r['text']}`: {r['why']}; unsupported={r['unsupported']}" for r in wrong] or ["Tidak ada."]),
        "", "## Batasan", "",
        *([] if c.llm.enabled else ["- Gemini tidak dipanggil pada run ini. Yang diukur adalah draf template, yaitu jawaban yang "
                                    "juga dikirim saat LLM gagal atau ditolak guardrail.",
                                    "- Tanpa LLM, jawaban FAQ untuk pertanyaan berbahasa Inggris tetap berbahasa Indonesia "
                                    "karena teks FAQ hanya tersedia dalam Bahasa Indonesia."]),
        "- Pertanyaan disusun tim dan kegagalan yang ditemukan sudah diperbaiki, jadi angka ini optimistis untuk "
        "pertanyaan baru.",
        "",
    ]
    (out_dir / "chatbot_eval.md").write_text("\n".join(lines), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return summary


if __name__ == "__main__":
    main()
