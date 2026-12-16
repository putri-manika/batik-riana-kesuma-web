"""Evaluasi retrieval FAQ: Hit@1 / Hit@3 dengan skema leave-one-variant-out (PROXY).

Setiap variasi pertanyaan FAQ dikeluarkan dari indeks, lalu dipakai sebagai kueri.
Ini PROXY: variasi ditulis tim, bukan pertanyaan pelanggan asli. Hit@3 final perlu
diukur ulang dengan pertanyaan uji pelanggan (data/eval/) saat tersedia.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.config.settings import settings  # noqa: E402
from app.services.data_store import DataStore  # noqa: E402
from app.services.faq_service import FaqService  # noqa: E402


def run(out_dir: Path = ROOT / "reports") -> dict:
    store = DataStore.load(settings.data_dir)
    base = FaqService(store.faq, settings.faq_threshold, 3, settings.include_unconfirmed_faq)
    rows = []
    for f in base.items:
        for q in f["question_variants"]:
            svc = FaqService(store.faq, settings.faq_threshold, 3, settings.include_unconfirmed_faq, exclude_texts={q})
            hits = svc.search(q)
            ids = [h.faq_id for h in hits]
            rows.append({"faq_id": f["faq_id"], "query": q, "top3": ids,
                         "top_score": hits[0].score if hits else 0.0,
                         "hit1": ids[:1] == [f["faq_id"]], "hit3": f["faq_id"] in ids,
                         "answerable": svc.answerable(hits)})
    n = len(rows)
    summary = {
        "type": "PROXY leave-one-variant-out (variasi tulisan tim, bukan pertanyaan pelanggan asli)",
        "n_queries": n, "faq_indexed": len(base.items), "faq_excluded": base.excluded_ids,
        "threshold": settings.faq_threshold,
        "hit_at_1": round(sum(r["hit1"] for r in rows) / n, 4),
        "hit_at_3": round(sum(r["hit3"] for r in rows) / n, 4),
        "answered_and_correct_top1": round(sum(r["hit1"] and r["answerable"] for r in rows) / n, 4),
        "answered_but_wrong_top1": sum((not r["hit1"]) and r["answerable"] for r in rows),
        "misses_at_3": [r for r in rows if not r["hit3"]],
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "faq_retrieval_eval.json").write_text(json.dumps({"summary": summary, "rows": rows}, indent=2,
                                                                ensure_ascii=False), encoding="utf-8")
    return summary


if __name__ == "__main__":
    s = run()
    print(json.dumps({k: v for k, v in s.items() if k != "misses_at_3"}, indent=2, ensure_ascii=False))
    for m in s["misses_at_3"]:
        print("MISS", m["faq_id"], "|", m["query"], "->", m["top3"])
