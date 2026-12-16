"""Uji script training dengan FIXTURE KECIL KHUSUS TES (di tmp_path, tidak pernah disimpan sebagai model proyek).

Kalimat di bawah hanya untuk memastikan script berjalan end-to-end; BUKAN dataset intent proyek dan
angka metriknya tidak bermakna.
"""
import pandas as pd
import pytest

from app.services.intent_service import MODEL_LABELS, IntentService
from scripts.train_intent import main

SEEDS = {
    "tanya_harga": ["harga produk ini", "berapa harganya", "harga kemeja ini", "price please", "tarif dress ini"],
    "cek_stok_ukuran": ["stok masih ada", "ukuran L ada", "masih ready", "sudah habis", "ada warna lain"],
    "detail_bahan_produk": ["bahannya apa", "kain katun", "bahan sutra", "detail bahan", "teknik batik tulis"],
    "rekomendasi_produk": ["rekomendasi batik kondangan", "cari batik budget sejuta", "saran baju kantor",
                           "carikan dress pesta", "butuh batik lamaran"],
    "size_helper": ["ukuran saya apa", "lingkar dada 90 cocok", "size chart dong", "muat tidak di badan",
                    "pilih ukuran yang pas"],
    "faq_perawatan_kebijakan": ["cara mencuci batik", "bisa pre order", "lokasi toko dimana", "bisa retur",
                                "cara menjemur batik"],
    "out_of_scope": ["siapa presiden", "cuaca hari ini", "resep rendang", "ajari coding", "buat puisi"],
}


def fixture_df():
    rows = [{"text": f"{s} {suf}".strip(), "label": lab}
            for lab, ss in SEEDS.items() for s in ss for suf in ("", "ya")]
    return pd.DataFrame(rows)


def test_train_script_end_to_end(tmp_path):
    data = tmp_path / "fixture.csv"
    fixture_df().to_csv(data, index=False)
    out, rep = tmp_path / "m.joblib", tmp_path / "rep"
    summary = main(["--data", str(data), "--out", str(out), "--report-dir", str(rep)])
    assert summary["selected"] in {"A_word_tfidf_logreg", "B_char_tfidf_linearsvc_calibrated"}
    assert out.exists() and (rep / "intent_report.md").exists()
    md = (rep / "intent_report.md").read_text()
    assert "Model terpilih" in md and "Confusion matrix" in md

    svc = IntentService(out, threshold=0.5)
    assert svc.mode == "model"
    res = svc.predict("harga dress pesta ini berapa")
    assert res.source == "model" and res.intent in MODEL_LABELS and 0 <= res.confidence <= 1
    assert svc.predict("halo kak").source == "rule"  # sapaan tidak ada di dataset -> aturan


def test_low_confidence_triggers_clarification(tmp_path, make_container):
    data = tmp_path / "fixture.csv"
    fixture_df().to_csv(data, index=False)
    out = tmp_path / "m.joblib"
    main(["--data", str(data), "--out", str(out), "--report-dir", str(tmp_path / "rep")])
    c = make_container(model_path=out, intent_threshold=0.99)
    r = c.pipeline.handle("hmm entahlah", None, {}, "id")
    assert r["fallback_reason"] == "low_confidence" and r["quick_replies"] and r["intent_source"] == "model"


def test_unknown_label_rejected(tmp_path):
    df = fixture_df()
    df.loc[0, "label"] = "beli_produk"
    data = tmp_path / "bad.csv"
    df.to_csv(data, index=False)
    with pytest.raises(SystemExit, match="label tidak dikenal"):
        main(["--data", str(data), "--out", str(tmp_path / "m.joblib"), "--report-dir", str(tmp_path / "r")])


def test_missing_files_message(tmp_path):
    with pytest.raises(SystemExit, match="tidak ditemukan"):
        main(["--train", str(tmp_path / "x.csv"), "--test", str(tmp_path / "y.csv")])


def test_multiple_train_files_are_combined(tmp_path):
    df = fixture_df()
    a, b, test = tmp_path / "a.csv", tmp_path / "b.csv", tmp_path / "t.csv"
    df.iloc[::3].to_csv(test, index=False)
    rest = df.drop(df.index[::3])
    rest.iloc[::2].to_csv(a, index=False)
    rest.iloc[1::2].to_csv(b, index=False)
    out, rep = tmp_path / "m.joblib", tmp_path / "rep"
    main(["--train", str(a), str(b), "--test", str(test), "--out", str(out), "--report-dir", str(rep)])
    md = (rep / "intent_report.md").read_text()
    assert f"Data latih: {len(rest)}" in md and "a.csv" in md and "b.csv" in md


def test_multiple_test_files_reported_separately(tmp_path):
    df = fixture_df()
    train, t1, t2 = tmp_path / "train.csv", tmp_path / "t1.csv", tmp_path / "t2.csv"
    df.iloc[::4].to_csv(t1, index=False)
    df.iloc[1::4].to_csv(t2, index=False)
    df.drop(df.index[::4]).drop(df.index[1::4]).to_csv(train, index=False)
    out, rep = tmp_path / "m.joblib", tmp_path / "rep"
    summary = main(["--train", str(train), "--test", str(t1), str(t2), "--out", str(out), "--report-dir", str(rep)])
    best = summary[summary["selected"]]
    assert set(best["test_by_file"]) == {"t1.csv", "t2.csv"}
    assert sum(v["n"] for v in best["test_by_file"].values()) == len(df.iloc[::4]) + len(df.iloc[1::4])
    assert best["cv_macro_f1_default_params"] is not None and best["grid"]
    assert "Skor per file uji" in (rep / "intent_report.md").read_text()
