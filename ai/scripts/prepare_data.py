# TODO-UPDATE-COMMENT: the script now also writes ../shared/data/catalog.json and size_chart.json, and adds team-derived display_name, description (description_source "tim") and a .webp image_url fix
# ---
"""Siapkan data kerja untuk layanan AI dari salinan dataset asli.

Membaca  : data/raw/  (salinan apa adanya dari folder Drive "Data Capstone"; tidak diubah)
           katalog: catalog_clean_v3.json + catalog_variants_v3.csv
Menulis  : data/processed/catalog.json, faq.json, size_chart.json, prepare_report.json,
           dan ../shared/data/faq.json (FAQ berstatus 'siap' untuk jawaban template web)

Prinsip:
- Tidak ada nilai produk yang dikarang. Kolom turunan (gender, size_mode, chart_ref)
  dihitung dengan aturan tertulis di bawah dan dicatat di README.
- Validasi gagal -> skrip berhenti dengan pesan jelas (exit code 1).

Jalankan:  python scripts/prepare_data.py
"""
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "processed"
SHARED = ROOT.parent / "shared" / "data"

STANDARD_SIZES = {"XS", "S", "M", "L", "XL", "3L", "4L", "5L"}

# Aturan turunan (asumsi tim, terdokumentasi):
# - Kategori "Kemeja Pria" memakai size chart laki-laki; "Kain" dan "Shawl / Selendang" tidak memakai
#   size chart pakaian (ukurannya dimensi kain); kategori lain adalah busana perempuan.
CATEGORY_GENDER = {"Kemeja Pria": "Laki-laki", "Kain": None, "Shawl / Selendang": None}
DEFAULT_GENDER = "Perempuan"
# size_helper_category (kolom katalog dari tim DS) -> size_mode yang dipakai layanan
HELPER_TO_MODE = {"by_po": "request_po", "all_size": "all_size", "single_size": "single",
                  "multi_size": "standard_range", "fabric": "fabric"}

DISPLAY_NAMES = {
    "BRK-031": "Set Blazer Outer dan Celana Sogan",
    "BRK-032": "Set Blazer Outer dan Celana",
    "BRK-033": "Set Blus Janggan dan Rok Batik Hibiscus (Seri 1)",
    "BRK-034": "Set Blus Janggan dan Rok Batik Hibiscus (Seri 2)",
    "BRK-036": "Set Blus Janggan dan Jeans Kasual",
    "BRK-037": "Set Jaket Outer dan Jeans Kasual",
    "BRK-038": "Set Outer dan Rok Hibiscus Hijau",
    "BRK-039": "Set Kebaya Janggan dan Rok Biru Navy",
    "BRK-040": "Set Outer Panjang dan Celana",
    "BRK-062": "Kain Batik Hokokai Buatan Tangan",
    "BRK-063": "Stola Batik",
    "BRK-064": "Kain Batik",
    "BRK-065": "Stola Batik Viskos",
    "BRK-066": "Selendang Batik Sutra Crepe",
    "BRK-067": "Syal Batik Sutra (Seri 1)",
    "BRK-068": "Syal Batik Sutra (Seri 2)",
    "BRK-069": "Kemeja Batik Katun Pria Lengan Panjang Pewarna Alami",
    "BRK-070": "Kemeja Batik Katun Pria Indigo Pewarna Alami",
    "BRK-071": "Selendang Batik Tenun Tangan",
    "BRK-072": "Selendang Batik Katun",
    "BRK-073": "Selendang Batik Sutra Bambu",
    "BRK-074": "Selendang Batik Sutra",
    "BRK-078": "Kemeja Pria Katun Lengan Pendek",
    "BRK-087": "Dress Batik Katun Kasual",
    "BRK-089": "Dress Kasual Batik Katun",
    "BRK-091": "Set Dress dan Outer Batik",
    "BRK-093": "Outer Panjang Batik Katun Wanita",
    "BRK-094": "Outer Sutra Tradisional Wanita",
    "BRK-095": "Outer Panjang Batik Muslim Wanita",
    "BRK-096": "Outer Kasual Batik Muslim Wanita",
}
MOTIFS = ["Parang", "Truntum Gurdo", "Wahyu Tumurun", "Encim", "Hibiscus", "Wayang", "Hokokai", "Stripe"]
CATEGORY_NOUN = {"Kemeja Wanita": "Kemeja wanita", "Kemeja Pria": "Kemeja pria", "Kain": "Kain batik",
                 "Dress": "Dress", "Outer / Blazer": "Outer", "Blouse": "Blus", "Kebaya": "Kebaya",
                 "Shawl / Selendang": "Selendang"}
OCCASION_TEXT = {"Formal": "acara formal", "Semi-Formal": "acara semi-formal", "Kasual": "suasana kasual"}
CHART_TEXT = {"women_standard": "size chart wanita", "men_standard": "size chart pria"}


def join_id(items: list[str]) -> str:
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " dan " + items[-1]


def describe(p: dict) -> str:
    noun = CATEGORY_NOUN[p["category"]]
    if p["is_set"]:
        noun = "Set " + noun.lower()
    motifs = [m for m in MOTIFS if m.lower() in p["product_name"].lower()]
    colour_text = p["color_detail"].lower()
    for m in motifs:
        colour_text = colour_text.replace(f" motif {m.lower()}", "")
    colours = list(dict.fromkeys(c.strip() for c in re.split(r",|&", colour_text) if c.strip()))
    first = f"{noun} dengan warna {join_id(colours)}"
    if motifs:
        first += f", bermotif {join_id(motifs)}"
    material = re.sub(r"\s*\(Batik Tulis\)", "", p["material"] or "").replace(" / Handwoven", "").lower()
    if material:
        first += f", dari bahan {material}"
    tulis = "batik tulis" in f"{p['product_name']} {p['material'] or ''}".lower()
    second = ("Dibuat dengan teknik batik tulis dan cocok untuk " if tulis else "Cocok untuk ") + OCCASION_TEXT[p["occasion"]]
    mode, sizes, detail, chart = p["size_mode"], p["sizes_available"], p["size_detail"], CHART_TEXT.get(p["chart_ref"])
    if mode == "request_po":
        third = (f"Dibuat sesuai pesanan (PO) dengan ukuran mengikuti {chart}" if chart
                 else "Dibuat sesuai pesanan (PO), dan ukurannya dikonfirmasi bersama tim Batik Riana Kesuma")
    elif mode == "fabric":
        third = f"Berupa lembaran kain berukuran {detail}"
    elif mode == "all_size":
        cm = re.sub(r"\s*\(All Size\)", "", detail).replace("LD ", "lingkar dada ")
        third = f"Ukurannya all size ({cm})" if "cm" in cm else "Ukurannya all size"
    elif chart:
        third = f"Tersedia ukuran {join_id(sizes)} mengikuti {chart}"
    else:
        third = f"Tersedia ukuran {detail.replace(' | ', ', ')}"
    return f"{first}. {second}. {third}."


def fail(msg: str) -> None:
    print(f"[GAGAL] {msg}", file=sys.stderr)
    sys.exit(1)


def size_mode(sizes: list[str]) -> str:
    """Kelompokkan isi sizes_available tanpa mengubah nilainya."""
    if any(s.startswith("Kain") for s in sizes):
        return "fabric"
    if sizes == ["All Size"]:
        return "all_size"
    if sizes == ["Request by PO"]:
        return "request_po"
    if all(s in STANDARD_SIZES for s in sizes):
        return "single" if len(sizes) == 1 else "standard_range"
    return "unknown"


def split_list(value) -> list[str]:
    """'Hitam | Putih' -> ['Hitam', 'Putih'] (katalog menyimpan daftar sebagai teks dipisah '|')."""
    if isinstance(value, list):
        return [str(v).strip() for v in value if str(v).strip()]
    return [v.strip() for v in str(value or "").split("|") if v.strip()]


def load_variants() -> dict[str, list[dict]]:
    with open(RAW / "catalog_variants_v3.csv", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    out: dict[str, list[dict]] = {}
    for r in rows:
        out.setdefault(r["product_id"], []).append({
            "variant_id": r["variant_id"],
            "attribute": r["variant_attribute"],
            "value": r["variant_value"],
            "size": r["size"] or None,
            "dimension": r["dimension"] or None,
            "price_idr": int(r["price_idr"]),
            "is_price_dummy": r["is_price_dummy"].strip().upper() == "TRUE",
        })
    return out


def load_catalog() -> tuple[list[dict], dict]:
    items = json.loads((RAW / "catalog_clean_v3.json").read_text(encoding="utf-8"))
    variants_csv = load_variants()

    report = {"source_url_missing": [], "unknown_size_mode": [], "size_mode_mismatch": []}
    out = []
    for it in items:
        pid = it["product_id"]
        url = (it.get("source_url") or "").strip() or None
        if not url:
            report["source_url_missing"].append(pid)

        sizes = split_list(it["sizes_available"])
        mode = HELPER_TO_MODE.get(it["size_helper_category"], "unknown")
        if mode == "unknown":
            report["unknown_size_mode"].append(pid)
        if size_mode(sizes) != mode:
            report["size_mode_mismatch"].append(pid)
        gender = CATEGORY_GENDER.get(it["category"], DEFAULT_GENDER)
        chart_ref = None
        if mode in {"standard_range", "single", "request_po"} and gender:
            chart_ref = "men_standard" if gender == "Laki-laki" else "women_standard"

        variants = [{"variant_id": v["variant_id"], "attribute": v["variant_attribute"],
                     "value": v["variant_value"], "size": v["size"] or None, "dimension": v["dimension"] or None,
                     "price_idr": int(v["price_idr"]), "is_price_dummy": bool(v["is_price_dummy"])}
                    for v in it.get("variants") or []]
        if variants != variants_csv.get(pid, []):
            fail(f"{pid}: varian di JSON berbeda dengan catalog_variants_v3.csv")

        out.append({
            "product_id": pid,
            "product_name": it["product_name"],
            "display_name": DISPLAY_NAMES.get(pid) or it["product_name"].split("|")[0].strip(),
            "category": it["category"],
            "occasion": it["occasion"],
            "model_group": it["model_group"],
            "price_idr": int(it["price_idr"]),
            "price_min_idr": int(it["price_min_idr"]),
            "price_max_idr": int(it["price_max_idr"]),
            "has_variants": bool(it["has_variants"]),
            "variants": variants,
            "is_price_dummy": bool(it["is_price_dummy"]),
            "price_note": it["price_note"],
            "color_primary": it["color_primary"],
            "colors_standardized": split_list(it["colors_standardized"]),
            "color_detail": it["color_detail"],
            "sizes_available": sizes,
            "size_detail": it["size_detail"],
            "size_mode": mode,
            "gender": gender,
            "chart_ref": chart_ref,
            "is_set": bool(it["is_set"]),
            "material": it["material"] or None,  # None = tidak tercatat; jangan diisi
            "care_instructions": it["care_instructions"] or None,
            "stock": int(it["stock"]),
            "stock_status": it["stock_status"],
            "is_stock_dummy": bool(it["is_stock_dummy"]),
            "is_preorder_available": bool(it["is_preorder_available"]),
            "image_url": it["image_url"] if it["image_url"].endswith(".webp") else f"/images/products/{pid}.webp",
            "image_license_status": it["image_license_status"],
            "source_url": url,
            "data_source": it["data_source"],
            "collected_at": it["collected_at"],
            "notes_assumption": it["notes_assumption"],
            # description_clean sengaja TIDAK disalin: isinya boilerplate toko Shopee dan
            # memuat klaim "berdiri sejak 1994" yang bertentangan dengan materi Clinic (1997).
        })
    for p in out:
        p["description"] = describe(p)
        p["description_source"] = "tim"
    return out, report


def validate_catalog(items: list[dict]) -> None:
    ids = [i["product_id"] for i in items]
    if len(ids) != len(set(ids)):
        fail("product_id duplikat")
    for i in items:
        pid = i["product_id"]
        if not re.fullmatch(r"BRK-\d{3}", pid):
            fail(f"format product_id tidak dikenal: {pid}")
        if i["price_idr"] <= 0:
            fail(f"{pid}: harga tidak valid")
        if not (i["price_min_idr"] <= i["price_idr"] <= i["price_max_idr"]):
            fail(f"{pid}: price_idr di luar rentang price_min_idr..price_max_idr")
        if i["has_variants"] != bool(i["variants"]):
            fail(f"{pid}: has_variants tidak sesuai jumlah varian")
        if i["variants"] and (min(v["price_idr"] for v in i["variants"]) != i["price_min_idr"]
                              or max(v["price_idr"] for v in i["variants"]) != i["price_max_idr"]):
            fail(f"{pid}: rentang harga tidak sesuai harga varian")
        if not i["sizes_available"] or not i["colors_standardized"]:
            fail(f"{pid}: sizes_available / colors_standardized kosong")
        if i["stock"] < 0:
            fail(f"{pid}: stok negatif")
        expected = "Tersedia" if i["stock"] > 0 else "Habis"
        if i["stock_status"] != expected:
            fail(f"{pid}: stock_status '{i['stock_status']}' tidak sesuai stock={i['stock']}")


def load_faq() -> list[dict]:
    with open(RAW / "faq_brk.csv", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    out = []
    for r in rows:
        variants = [v.strip() for v in (r["question_variants"] or "").split("|") if v.strip()]
        out.append({
            "faq_id": r["faq_id"],
            "topic": r["topic"],
            "question": r["question"].strip(),
            "question_variants": variants,
            "answer": r["answer"].strip(),
            "source_type": r["source_type"],
            "source_detail": r["source_detail"],
            "status": r["status"],
            "notes": r["notes"] or None,
        })
    ids = [x["faq_id"] for x in out]
    if len(ids) != len(set(ids)):
        fail("faq_id duplikat")
    return out


def write_faq(faq: list[dict]) -> None:
    (OUT / "faq.json").write_text(json.dumps(faq, ensure_ascii=False, indent=2), encoding="utf-8")
    if SHARED.is_dir():
        ready = [f for f in faq if f["status"] == "siap"]
        (SHARED / "faq.json").write_text(json.dumps(ready, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _num(v: str):
    v = (v or "").strip()
    return float(v) if v else None


def load_size_chart() -> dict:
    with open(RAW / "size_chart_new.csv", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    charts: dict[str, list[dict]] = {}
    for r in rows:
        charts.setdefault(r["chart_ref"], []).append({
            "size_id": r["size_id"],
            "gender": r["gender"],
            "size_type": r["size_type"],
            "size_label": r["size_label"],
            "catalog_size_key": r["catalog_size_key"],
            "size_order": int(r["size_order"]),
            "chest_cm": _num(r["chest_cm"]),
            "waist_cm": _num(r["waist_cm"]),
            "hip_cm": _num(r["hip_cm"]),
            "length_min_cm": _num(r["length_min_cm"]),
            "length_max_cm": _num(r["length_max_cm"]),
            "measurement_basis": r["measurement_basis"],
            "needs_confirmation": [x for x in (r["needs_confirmation"] or "").split("|") if x],
            "notes": r["notes"] or None,
        })
    for ref, rows_ in charts.items():
        rows_.sort(key=lambda x: x["size_order"])
        if ref.endswith("_standard"):
            chest = [x["chest_cm"] for x in rows_]
            if any(c is None for c in chest) or chest != sorted(chest):
                fail(f"lingkar dada {ref} tidak naik berurutan: {chest}")
    return charts


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    catalog, cat_report = load_catalog()
    validate_catalog(catalog)  # validasi tetap atas seluruh data mentah
    # Produk berharga dummy (harga contoh tim DS, bukan harga resmi) tidak dimasukkan ke katalog chatbot,
    # mengikuti katalog web. Data mentah di data/raw tidak diubah.
    n_raw = len(catalog)
    excluded = [p["product_id"] for p in catalog if p["is_price_dummy"]]
    catalog = [p for p in catalog if not p["is_price_dummy"]]
    kept = {p["product_id"] for p in catalog}
    cat_report = {k: [pid for pid in v if pid in kept] for k, v in cat_report.items()}
    faq = load_faq()
    charts = load_size_chart()

    for name, obj in [("catalog.json", catalog), ("size_chart.json", charts)]:
        (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")
        if SHARED.is_dir():
            (SHARED / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")
    write_faq(faq)

    report = {
        "n_products_raw": n_raw,
        "excluded_price_dummy": excluded,
        "n_products": len(catalog),
        "n_in_stock": sum(1 for p in catalog if p["stock"] > 0),
        "n_faq": len(faq),
        "n_faq_unconfirmed": sum(1 for x in faq if x["status"] != "siap"),
        "n_with_variants": sum(1 for p in catalog if p["has_variants"]),
        "n_price_dummy": sum(1 for p in catalog if p["is_price_dummy"]),
        "n_set": sum(1 for p in catalog if p["is_set"]),
        "size_mode_counts": {m: sum(1 for p in catalog if p["size_mode"] == m)
                             for m in sorted({p["size_mode"] for p in catalog})},
        "material_missing": [p["product_id"] for p in catalog if not p["material"]],
        "care_instructions_missing": sum(1 for p in catalog if not p["care_instructions"]),
        **cat_report,
    }
    (OUT / "prepare_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
