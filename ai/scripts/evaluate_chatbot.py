"""Jalankan daftar pertanyaan uji chatbot dan hasilkan lembar penilaian rubrik (diisi manual).

Input : data/eval/chatbot_questions.csv  (kolom wajib: id, text; opsional: product_id, expected_intent, lang)
Output: reports/chatbot_eval_sheet.csv   (kolom 'rubrik' & 'catatan_penilai' dikosongkan untuk penilai)
Penilaian rubrik dilakukan manusia sesuai Project Plan; script ini tidak memberi nilai sendiri.
"""
from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.config.settings import settings  # noqa: E402
from app.services.container import build  # noqa: E402


def main(src: Path = ROOT / "data/eval/chatbot_questions.csv", out: Path = ROOT / "reports/chatbot_eval_sheet.csv"):
    if not src.exists():
        print(f"{src} belum ada. Siapkan 60-80 pertanyaan uji (kolom: id, text, product_id, expected_intent).")
        return None
    q = pd.read_csv(src)
    if not {"id", "text"} <= set(q.columns):
        raise SystemExit(f"Kolom wajib id,text tidak lengkap. Kolom tersedia: {list(q.columns)}")
    c = build(settings)
    rows = []
    for _, r in q.iterrows():
        pid = r.get("product_id") if isinstance(r.get("product_id"), str) and r.get("product_id") else None
        lang = r.get("lang") if r.get("lang") in ("id", "en") else "id"
        res = c.pipeline.handle(str(r["text"]), pid, {}, lang)
        exp = r.get("expected_intent") if isinstance(r.get("expected_intent"), str) else None
        rows.append({"id": r["id"], "text": r["text"], "product_id": pid, "expected_intent": exp,
                     "intent": res["intent"], "intent_ok": (res["intent"] == exp) if exp else None,
                     "intent_source": res["intent_source"], "reply": res["reply"],
                     "products": ",".join(p["product_id"] for p in res["products"]),
                     "source": res["source"], "fallback_reason": res["fallback_reason"],
                     "rubrik": "", "catatan_penilai": ""})
    df = pd.DataFrame(rows)
    out.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(out, index=False)
    known = df["intent_ok"].dropna()
    print(f"{len(df)} pertanyaan diproses -> {out}")
    if len(known):
        print(f"Kecocokan intent (yang punya expected_intent): {known.mean():.2%} dari {len(known)}")
    return df


if __name__ == "__main__":
    main()
