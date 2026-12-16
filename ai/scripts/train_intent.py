"""Latih & bandingkan dua model intent, simpan model terbaik.

  Model A: TF-IDF kata (1,2)       + Logistic Regression
  Model B: TF-IDF karakter (2,5)   + LinearSVC terkalibrasi (CalibratedClassifierCV)

Aturan anti-kebocoran:
  - Data uji TIDAK dipakai untuk fitting TF-IDF, training, tuning, atau memilih model.
  - Tuning (GridSearchCV) & pemilihan model memakai macro-F1 cross-validation pada data latih saja.
  - Data uji hanya dipakai sekali di akhir untuk pelaporan.

Pemakaian:
  python scripts/train_intent.py --train data/intent/train.csv --test data/intent/test.csv [test2.csv ...]
  python scripts/train_intent.py --data data/intent/intent_dataset.csv   # split stratified 80/20, seed tetap
Kolom wajib: text, label (ubah dengan --text-col / --label-col). Kolom kelompok opsional
(--group-col, mis. subtype: normal / typo / english / ambiguous) untuk akurasi per kelompok di data uji.
Label harus salah satu dari 7 label dataset (MODEL_LABELS); label lain DITOLAK (tidak dipetakan otomatis).
Beberapa file uji digabung untuk metrik keseluruhan dan juga dilaporkan per file.
Dataset tim:
  python scripts/train_intent.py --train data/intent/intent_train.csv data/intent/intent_train_extra.csv \
      data/intent/intent_train_ai2.csv data/intent/intent_train_newcat.csv \
      --test data/intent/intent_test.csv data/intent/intent_test_newcat.csv --label-col intent --group-col subtype
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.services.intent_service import MODEL_LABELS as INTENTS  # noqa: E402
from app.utils.text import ProductMasker, build_product_vocab, normalize  # noqa: E402

SEED = 42
# Parameter bawaan (setara default scikit-learn) untuk mengukur pengaruh penyetelan
_REG_DEFAULT = ({"clf__alpha": 1.0} if "alpha" in LogisticRegression().get_params() else {"clf__C": 1.0})
DEFAULTS = {"A_word_tfidf_logreg": {"tfidf__min_df": 1, **_REG_DEFAULT},
            "B_char_tfidf_linearsvc_calibrated": {"clf__estimator__C": 1.0, "tfidf__min_df": 1}}
THRESHOLDS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]


def load(path: Path, text_col: str, label_col: str) -> pd.DataFrame:
    df = pd.read_csv(path)
    missing = {text_col, label_col} - set(df.columns)
    if missing:
        raise SystemExit(f"{path}: kolom {sorted(missing)} tidak ada. Kolom tersedia: {list(df.columns)}")
    df = df.rename(columns={text_col: "text", label_col: "label"})
    df["text"] = df["text"].astype(str).str.strip()
    df["label"] = df["label"].astype(str).str.strip()
    n0 = len(df)
    df = df[(df["text"] != "") & (df["text"].str.lower() != "nan")].reset_index(drop=True)
    if len(df) < n0:
        print(f"[info] {path.name}: {n0 - len(df)} baris teks kosong diabaikan")
    bad = sorted(set(df["label"]) - set(INTENTS))
    if bad:
        raise SystemExit(f"{path}: label tidak dikenal {bad}. Label yang valid: {INTENTS}. "
                         "Perbaiki dataset atau sepakati pemetaan bersama tim; script tidak memetakan otomatis.")
    return df


def make_models(n_splits: int, prep=normalize) -> dict:
    calib_cv = max(2, min(3, n_splits))
    # scikit-learn >= 1.10 mengganti C dengan alpha (= 1/C) pada LogisticRegression
    if "alpha" in LogisticRegression().get_params():
        reg_grid = {"clf__alpha": [2.0, 1.0, 0.5, 0.2]}
    else:
        reg_grid = {"clf__C": [0.5, 1.0, 2.0, 5.0]}
    model_a = Pipeline([
        ("tfidf", TfidfVectorizer(analyzer="word", ngram_range=(1, 2), preprocessor=prep, sublinear_tf=True)),
        ("clf", LogisticRegression(max_iter=3000, class_weight="balanced", random_state=SEED)),
    ])
    model_b = Pipeline([
        ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), preprocessor=prep, sublinear_tf=True)),
        ("clf", CalibratedClassifierCV(LinearSVC(class_weight="balanced", random_state=SEED), cv=calib_cv)),
    ])
    return {
        "A_word_tfidf_logreg": (model_a, {"tfidf__min_df": [1, 2], **reg_grid}),
        "B_char_tfidf_linearsvc_calibrated": (model_b, {"tfidf__min_df": [1, 2],
                                                        "clf__estimator__C": [0.1, 0.5, 1.0, 2.0]}),
    }


def threshold_table(y_true, proba, classes) -> list[dict]:
    pred = np.asarray(classes)[proba.argmax(1)]
    conf = proba.max(1)
    rows = []
    for th in THRESHOLDS:
        keep = conf >= th
        acc = float((pred[keep] == np.asarray(y_true)[keep]).mean()) if keep.any() else None
        rows.append({"threshold": th, "coverage": round(float(keep.mean()), 4),
                     "accuracy_on_accepted": None if acc is None else round(acc, 4),
                     "to_clarification": int((~keep).sum())})
    return rows


def md_table(rows: list[dict]) -> str:
    if not rows:
        return ""
    cols = list(rows[0])
    out = ["| " + " | ".join(cols) + " |", "|" + "---|" * len(cols)]
    out += ["| " + " | ".join("" if r[c] is None else str(r[c]) for c in cols) + " |" for r in rows]
    return "\n".join(out)


def main(argv=None) -> dict:
    ap = argparse.ArgumentParser()
    ap.add_argument("--train", type=Path, nargs="+", default=[ROOT / "data/intent/train.csv"],
                    help="Satu atau lebih file latih (digabung), mis. data asli + data tambahan")
    ap.add_argument("--test", type=Path, nargs="+", default=[ROOT / "data/intent/test.csv"],
                    help="Satu atau lebih file uji; skor dilaporkan gabungan dan per file")
    ap.add_argument("--data", type=Path, help="Satu file; dibagi stratified 80/20 (seed 42)")
    ap.add_argument("--text-col", default="text")
    ap.add_argument("--label-col", default="label")
    ap.add_argument("--group-col", default="group")
    # Kosakata dari katalog mentah DS (100 produk), bukan katalog chatbot (78 produk tanpa harga contoh):
    # nama produk yang tidak ditampilkan tetap bisa disebut pelanggan dan tetap perlu disamarkan.
    ap.add_argument("--catalog", type=Path, default=ROOT / "data/raw/catalog_clean_v3.json",
                    help="Sumber kosakata nama produk yang disamarkan")
    ap.add_argument("--no-mask", action="store_true", help="Matikan penyamaran nama produk")
    ap.add_argument("--out", type=Path, default=ROOT / "models/intent_model.joblib")
    ap.add_argument("--report-dir", type=Path, default=ROOT / "reports/intent")
    args = ap.parse_args(argv)

    if args.data:
        full = load(args.data, args.text_col, args.label_col)
        train, test = train_test_split(full, test_size=0.2, stratify=full["label"], random_state=SEED)
        train, test = train.reset_index(drop=True), test.reset_index(drop=True)
        test["source_file"] = args.data.name
    else:
        for p in (*args.train, *args.test):
            if not p.exists():
                raise SystemExit(f"{p} tidak ditemukan. Lihat data/intent/README.md untuk format dataset.")
        train = pd.concat([load(p, args.text_col, args.label_col).assign(source_file=p.name) for p in args.train],
                          ignore_index=True)
        test = pd.concat([load(p, args.text_col, args.label_col).assign(source_file=p.name) for p in args.test],
                         ignore_index=True)
    if args.group_col in test.columns:
        test = test.rename(columns={args.group_col: "group"})

    args.report_dir.mkdir(parents=True, exist_ok=True)
    warnings = []
    missing_cls = sorted(set(INTENTS) - set(train["label"]))
    if missing_cls:
        warnings.append(f"Intent tanpa data latih: {missing_cls}")
    dup = int(train["text"].str.lower().duplicated().sum())
    if dup:
        warnings.append(f"{dup} teks duplikat di data latih (tidak dihapus otomatis)")
    leak = sorted(set(train["text"].str.lower()) & set(test["text"].str.lower()))
    if leak:
        warnings.append(f"{len(leak)} teks identik muncul di data latih dan uji (potensi kebocoran), contoh: {leak[:3]}")
    for w in warnings:
        print("[peringatan]", w)

    if args.no_mask:
        prep, prep_desc = normalize, "normalize (tanpa penyamaran nama produk)"
    else:
        vocab = build_product_vocab(json.loads(args.catalog.read_text(encoding="utf-8")))
        prep = ProductMasker(vocab)
        prep_desc = f"normalize + penyamaran {len(vocab)} kata nama produk dari katalog menjadi 'produk'"
    print("[preprocessing]", prep_desc)

    min_count = int(train["label"].value_counts().min())
    n_splits = max(2, min(5, min_count))
    cv = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=SEED)
    X, y = train["text"].tolist(), train["label"].tolist()

    results = {}
    for name, (pipe, grid) in make_models(n_splits, prep).items():
        t0 = time.time()
        gs = GridSearchCV(pipe, grid, scoring="f1_macro", cv=cv, n_jobs=1)
        gs.fit(X, y)  # TF-IDF di-fit di dalam tiap fold -> tidak bocor ke validasi
        oof = cross_val_predict(gs.best_estimator_, X, y, cv=cv, method="predict_proba")
        grid_rows = [{"params": json.dumps(prm), "cv_macro_f1": round(float(m), 4), "cv_std": round(float(sd), 4)}
                     for prm, m, sd in zip(gs.cv_results_["params"], gs.cv_results_["mean_test_score"],
                                           gs.cv_results_["std_test_score"])]
        default = next((r for r, prm in zip(grid_rows, gs.cv_results_["params"]) if prm == DEFAULTS[name]), None)
        classes = list(gs.best_estimator_.classes_)
        y_pred = gs.predict(test["text"].tolist())
        results[name] = {
            "estimator": gs.best_estimator_,
            "best_params": gs.best_params_,
            "cv_macro_f1": round(float(gs.best_score_), 4),
            "cv_macro_f1_std": round(float(gs.cv_results_["std_test_score"][gs.best_index_]), 4),
            "test_macro_f1": round(float(f1_score(test["label"], y_pred, average="macro", zero_division=0)), 4),
            "test_accuracy": round(float((np.asarray(y_pred) == test["label"].values).mean()), 4),
            "test_by_file": {f: {"n": int(m.sum()),
                                 "macro_f1": round(float(f1_score(test["label"][m], np.asarray(y_pred)[m.values],
                                                                  average="macro", zero_division=0)), 4),
                                 "accuracy": round(float((np.asarray(y_pred)[m.values] ==
                                                          test["label"][m].values).mean()), 4)}
                             for f in test["source_file"].unique() for m in [test["source_file"] == f]},
            "cv_macro_f1_default_params": default["cv_macro_f1"] if default else None,
            "grid": grid_rows,
            "y_pred": y_pred,
            "classes": classes,
            "oof_thresholds": threshold_table(y, oof, classes),
            "test_thresholds": threshold_table(test["label"].tolist(),
                                               gs.predict_proba(test["text"].tolist()), classes),
            "fit_seconds": round(time.time() - t0, 2),
        }
        print(f"{name}: CV macro-F1={results[name]['cv_macro_f1']} (+/-{results[name]['cv_macro_f1_std']}) "
              f"| test macro-F1={results[name]['test_macro_f1']} | {results[name]['best_params']}")

    # Pemilihan HANYA berdasarkan CV pada data latih
    best_name = max(results, key=lambda k: (results[k]["cv_macro_f1"], -results[k]["cv_macro_f1_std"]))
    best = results[best_name]
    labels = [c for c in INTENTS if c in set(train["label"]) | set(test["label"])]

    md = [f"# Laporan Model Intent\n", f"- Waktu: {time.strftime('%Y-%m-%d %H:%M:%S')}",
          f"- Data latih: {len(train)} | data uji: {len(test)} | CV: StratifiedKFold({n_splits})",
          f"- Preprocessing: {prep_desc}",
          f"- File latih: {train['source_file'].value_counts().to_dict() if 'source_file' in train else '-'}",
          f"- Distribusi latih: {train['label'].value_counts().to_dict()}",
          f"- Distribusi uji: {test['label'].value_counts().to_dict()}",
          f"- **Model terpilih (berdasarkan CV macro-F1 data latih): {best_name}**"]
    if warnings:
        md += ["\n## Peringatan data"] + [f"- {w}" for w in warnings]
    md += [f"- File uji: {test['source_file'].value_counts().to_dict()}"]
    md += ["\n## Perbandingan", md_table([{
        "model": k, "cv_macro_f1": r["cv_macro_f1"], "cv_std": r["cv_macro_f1_std"],
        "test_macro_f1": r["test_macro_f1"], "test_accuracy": r["test_accuracy"],
        "best_params": json.dumps(r["best_params"]), "fit_s": r["fit_seconds"]} for k, r in results.items()])]
    md += ["\n## Skor per file uji", md_table([{"model": k, "file": f, **v}
                                                for k, r in results.items() for f, v in r["test_by_file"].items()])]
    md += ["\n## Pengaruh penyetelan hyperparameter (CV macro-F1 data latih)", md_table([{
        "model": k, "default_params": json.dumps(DEFAULTS[k]), "cv_default": r["cv_macro_f1_default_params"],
        "best_params": json.dumps(r["best_params"]), "cv_best": r["cv_macro_f1"]} for k, r in results.items()])]
    for k, r in results.items():
        rep = classification_report(test["label"], r["y_pred"], labels=labels, zero_division=0)
        cm = confusion_matrix(test["label"], r["y_pred"], labels=labels)
        cm_df = pd.DataFrame(cm, index=[f"true:{l}" for l in labels], columns=[f"pred:{l}" for l in labels])
        cm_df.to_csv(args.report_dir / f"confusion_matrix_{k}.csv")
        md += [f"\n## {k}", "### Classification report (data uji)", "```", rep, "```",
               "### Confusion matrix (data uji)", "```", cm_df.to_string(), "```",
               "### Grid search (CV macro-F1 data latih)", md_table(r["grid"]),
               "### Threshold (probabilitas out-of-fold data latih)", md_table(r["oof_thresholds"]),
               "### Threshold (data uji, informasi saja)", md_table(r["test_thresholds"])]
        if "group" in test.columns:
            g = test.assign(ok=(np.asarray(r["y_pred"]) == test["label"].values)).groupby("group")["ok"]
            md += ["### Akurasi per kelompok uji", "```", g.agg(["count", "mean"]).to_string(), "```"]
        errs = test.assign(pred=r["y_pred"])
        errs = errs[errs["pred"] != errs["label"]][["source_file", "text", "label", "pred"]]
        errs.to_csv(args.report_dir / f"errors_{k}.csv", index=False)
    (args.report_dir / "intent_report.md").write_text("\n".join(md), encoding="utf-8")

    summary = {k: {kk: vv for kk, vv in r.items() if kk not in {"estimator", "y_pred"}} for k, r in results.items()}
    summary["selected"] = best_name
    (args.report_dir / "intent_report.json").write_text(json.dumps(summary, indent=2, default=str), encoding="utf-8")

    args.out.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"pipeline": best["estimator"], "model_name": best_name, "best_params": best["best_params"],
                 "cv_macro_f1": best["cv_macro_f1"], "test_macro_f1": best["test_macro_f1"],
                 "n_train": len(train), "trained_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
                 "sklearn_version": sklearn.__version__, "preprocessing": prep_desc}, args.out)
    print(f"Model terpilih: {best_name} -> {args.out}\nLaporan: {args.report_dir / 'intent_report.md'}")
    return summary


if __name__ == "__main__":
    main()
