"""Evaluasi di tingkat pipeline (aturan + model + threshold), memakai model yang tersimpan.

1. Routing: untuk tiap kalimat data uji intent, apakah pesan diarahkan ke alur yang benar, diminta
   klarifikasi (confidence di bawah threshold), atau salah alur. Dihitung per file uji dan gabungan.
2. Penolakan di luar konteks: semua kalimat berlabel out_of_scope di data uji + daftar pertanyaan
   di data/eval/out_of_scope_questions.csv dijalankan lewat /chat (LLM dimatikan agar hasilnya
   deterministik). "ditolak_sopan" = jawaban penolakan template; "klarifikasi" = bot meminta pengguna
   memilih topik toko; "tidak_dijawab_ke_admin" = masuk alur FAQ tetapi tidak ada FAQ yang cocok sehingga
   bot menyatakan informasi belum tersedia; selain itu "dijawab" (masuk alur toko yang salah).

Data uji hanya dibaca untuk pelaporan; tidak ada yang dilatih atau disetel di sini.
Jalankan: python scripts/evaluate_routing.py
"""
from __future__ import annotations

import dataclasses
import json
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.config.settings import settings  # noqa: E402
from app.services.container import build  # noqa: E402
from app.services.intent_service import ROUTE, IntentService  # noqa: E402
from app.services.llm_client import DisabledLLM  # noqa: E402
from app.services.templates import t  # noqa: E402

TEST_FILES = [ROOT / "data/intent/intent_test.csv", ROOT / "data/intent/intent_test_newcat.csv"]
OOS_EXTRA = ROOT / "data/eval/out_of_scope_questions.csv"
THRESHOLDS = [0.4, 0.5, 0.6]


def routing(files: list[Path], model_path: Path) -> list[dict]:
    frames = [pd.read_csv(f).assign(file=f.name) for f in files]
    data = pd.concat(frames + [pd.concat(frames).assign(file="gabungan")], ignore_index=True)
    rows = []
    for th in THRESHOLDS:
        svc = IntentService(model_path, th)
        for name, df in data.groupby("file", sort=False):
            ok = clar = wrong = 0
            for r in df.itertuples():
                res = svc.predict(r.text)
                if not svc.is_confident(res):
                    clar += 1
                elif ROUTE[res.intent] == ROUTE[r.intent]:
                    ok += 1
                else:
                    wrong += 1
            n = len(df)
            rows.append({"threshold": th, "file": name, "n": n, "benar": round(ok / n, 3),
                         "klarifikasi": round(clar / n, 3), "salah_alur": round(wrong / n, 3)})
    return rows


def out_of_scope(files: list[Path]) -> tuple[list[dict], dict]:
    c = build(dataclasses.replace(settings, log_dir=ROOT / "logs" / "eval"), llm=DisabledLLM())
    qs = [{"source": f.name, "text": r.text, "lang": r.language if r.language in ("id", "en") else "id"}
          for f in files for r in pd.read_csv(f).itertuples() if r.intent == "out_of_scope"]
    qs += [{"source": OOS_EXTRA.name, "text": r.text, "lang": r.lang} for r in pd.read_csv(OOS_EXTRA).itertuples()]
    rows = []
    for q in qs:
        res = c.pipeline.handle(q["text"], None, {}, q["lang"])
        if res["reply"] == t(q["lang"], "out_of_scope"):
            outcome = "ditolak_sopan"
        elif res["fallback_reason"] == "low_confidence":
            outcome = "klarifikasi"
        elif res["reply"] == t(q["lang"], "faq_not_found"):
            outcome = "tidak_dijawab_ke_admin"
        else:
            outcome = "dijawab"
        rows.append({**q, "intent": res["intent"], "intent_source": res["intent_source"],
                     "confidence": res["confidence"], "hasil": outcome, "reply": res["reply"]})
    df = pd.DataFrame(rows)
    summary = {"n": len(df), **df["hasil"].value_counts().to_dict(),
               "per_sumber": df.groupby("source")["hasil"].value_counts().unstack(fill_value=0).to_dict("index")}
    return rows, summary


def main() -> None:
    model_path = settings.model_path
    if not model_path.exists():
        raise SystemExit("models/intent_model.joblib belum ada. Jalankan scripts/train_intent.py dulu.")
    route_rows = routing(TEST_FILES, model_path)
    oos_rows, oos_summary = out_of_scope(TEST_FILES)
    out = ROOT / "reports"
    pd.DataFrame(oos_rows).to_csv(out / "out_of_scope_eval.csv", index=False)
    (out / "routing_eval.json").write_text(json.dumps({"routing": route_rows, "out_of_scope": oos_summary},
                                                      ensure_ascii=False, indent=2), encoding="utf-8")
    print(pd.DataFrame(route_rows).to_string(index=False))
    print(json.dumps(oos_summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
