# Data Science Deliverables — Batik Riana Kesuma (A26-CS290)

Folder ini berisi seluruh hasil kerja **Data Science Specialist** (Ahmad Dhani Alfawwas & Chaesar Giveson) untuk Capstone Project **Asah 2026 led by Dicoding supported by GoTo**.

## Struktur Folder

```text
data-science/
├── README.md
├── data/
│   └── processed/
│       ├── catalog_clean_v3.csv                          # Dataset final 100 produk (34 kolom)
│       └── size_chart.csv                                # Size chart resmi perempuan UMKM
├── notebooks/
│   └── 02_eda_analisis_bisnis_batik_riana_kesuma.ipynb   # Notebook EDA & jawaban 5 pertanyaan bisnis
├── dashboard/
│   ├── app.py                                            # Dasbor interaktif Streamlit + Plotly
│   ├── requirements.txt                                  # Dependencies Streamlit
│   └── README.md                                         # Panduan run & deploy dasbor
└── docs/
    ├── pertanyaan_bisnis_dan_temuan_ds.md                # Rumusan 5 BQ, temuan, & rekomendasi
    └── data_dictionary_v1.md                             # Dokumentasi skema & kualitas data
```

## 5 Pertanyaan Bisnis yang Dijawab
1. **BQ1 — Kelengkapan & Kualitas Atribut Data Publik:** Shopee vs Website resmi serta atribut yang wajib ditangani lewat FAQ / *guardrail* anti-halusinasi.
2. **BQ2 — Sebaran Harga & Rekomendasi Filter Budget:** Distribusi harga per kategori, *occasion*, `is_set`, dan rekomendasi 4 *price brackets*.
3. **BQ3 — Komposisi Kategori, Warna, & Kesiapan Stok Produk Serupa:** Rasio stok 70/30 dan verifikasi ≥ 3 produk berstok di seluruh 8 kategori.
4. **BQ4 — Kesiapan Size Helper & Ketergantungan Pre-Order (PO):** Proporsi `size_helper_category` dan cakupan `size_chart.csv` perempuan.
5. **BQ5 — Profil Material & PoC Sistem Rekomendasi:** Distribusi material, matriks Kategori × Occasion, dan bukti konsep Top-3 alternatif berstok (`recommend_similar`).

## Menjalankan Dasbor Streamlit Secara Lokal
```bash
pip install -r data-science/dashboard/requirements.txt
streamlit run data-science/dashboard/app.py
```

## Deploy ke Streamlit Community Cloud
1. Buka [share.streamlit.io](https://share.streamlit.io/) dan hubungkan ke repository GitHub ini.
2. Pilih branch `main` dan isi **Main file path**: `data-science/dashboard/app.py`.
3. Klik **Deploy**.
