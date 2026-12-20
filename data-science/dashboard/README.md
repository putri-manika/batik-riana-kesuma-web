# Dasbor Interaktif Streamlit — Batik Riana Kesuma (A26-CS290)

Dasbor analitik interaktif untuk memenuhi deliverable **Data Science** (Asah 2026 led by Dicoding supported by GoTo), menggunakan dataset terbaru `data/processed/catalog_clean_v3.csv` (100 produk, 34 kolom) dan `data/processed/size_chart.csv`.

## Fitur Utama
1. **Ringkasan & Stok (BQ3):** KPI utama, grafik stok tersedia vs habis per kategori (batas min. 3 berstok), sebaran warna utama, dan *heatmap* Kategori × Occasion.
2. **Analisis Harga (BQ2):** *Boxplot* harga per kategori, distribusi 4 *price brackets* yang disarankan, dan perbandingan median harga `Occasion` serta `One Set` vs satuan.
3. **Kualitas Data & Size Helper (BQ1 & BQ4):** Perbandingan kelengkapan atribut (Shopee vs Website), distribusi `size_helper_category`, dan kalkulator interaktif **"Cek Ukuran Saya"** berbasis `size_chart.csv` perempuan.
4. **Demo Produk Serupa (BQ5):** Simulasi rekomendasi **Top-3 alternatif berstok** deterministik lengkap dengan skor kemiripan, alasan kecocokan, dan selisih harga.
5. **Eksplorasi Data & Rekomendasi:** Tabel katalog yang bisa difilter/dicari, tombol unduh CSV terfilter, serta ringkasan rekomendasi untuk Tim FS, AE, dan UMKM.

## Menjalankan di Laptop (Lokal)
Dari root folder proyek (`CAPSTONE`):

```bash
pip install -r dashboard/requirements.txt
streamlit run dashboard/app.py
```

Aplikasi akan terbuka otomatis di browser pada `http://localhost:8501`.

## Deploy Gratis ke Streamlit Community Cloud (Publik)
1. Push folder `dashboard/` dan `data/processed/` (`catalog_clean_v3.csv`, `size_chart.csv`) ke repository GitHub tim.
2. Buka [share.streamlit.io](https://share.streamlit.io/) dan login dengan akun GitHub.
3. Klik **Create app** → pilih repository, branch `main`, dan isi **Main file path**: `dashboard/app.py`.
4. Klik **Deploy!** — Streamlit otomatis memasang dependencies dari `dashboard/requirements.txt` dan menghasilkan link publik yang bisa ditautkan di laporan Capstone.
