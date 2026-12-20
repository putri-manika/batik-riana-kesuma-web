# Rumusan Pertanyaan Bisnis, Ringkasan Analisis, & Temuan Data Science (Main Quest)

- **ID Tim Capstone:** A26-CS290
- **UMKM:** Batik Riana Kesuma
- **Tim Data Science:** Ahmad Dhani Alfawwas & Chaesar Giveson
- **Dataset Utama:** `data/processed/catalog_clean_v3.csv` (**100 produk, 34 kolom** — 56 Shopee resmi publik + 44 Website resmi publik)
- **Dataset Pendukung:** `data/processed/size_chart.csv` (8 baris standar ukuran resmi perempuan UMKM)
- **Notebook Analisis:** `notebooks/02_eda_analisis_bisnis_batik_riana_kesuma.ipynb`

---

## 1. Rumusan Pertanyaan Bisnis *(untuk tautan di Project Plan Bagian 3)*

1. **BQ1 — Kelengkapan & Kualitas Atribut Data Publik:**  
   Seberapa lengkap atribut kunci katalog (`material`, `care_instructions`, `source_url`, dan harga asli non-dummy) pada sumber **Shopee resmi** dibanding **Website resmi**, serta atribut mana yang wajib ditangani melalui **FAQ resmi / guardrail anti-halusinasi** di chatbot dan pesan fallback di website?
2. **BQ2 — Sebaran Harga & Rekomendasi Filter Budget:**  
   Bagaimana distribusi harga produk (`price_idr`) secara keseluruhan, per **kategori**, per **occasion** (`Formal`, `Semi-Formal`, `Kasual`), serta perbandingan **One Set (`is_set`) vs satuan**, agar tim Full-Stack dapat menentukan **rentang filter harga (*price brackets*)** yang seimbang?
3. **BQ3 — Komposisi Kategori, Warna, & Kesiapan Stok Produk Serupa:**  
   Bagaimana sebaran produk per **kategori**, **warna dominan (`color_primary`)**, dan proporsi **stok tersedia vs stok habis (~30%)**? Apakah seluruh 8 kategori memiliki **minimal 3 produk berstok** sebagai kandidat rekomendasi produk serupa saat stok habis?
4. **BQ4 — Kesiapan Size Helper & Ketergantungan Pre-Order (PO):**  
   Bagaimana proporsi klasifikasi ukuran (`size_helper_category`: `by_po`, `all_size`, `single_size`, `multi_size`, `fabric`) dan tingkat ketergantungan **Pre-Order (`is_preorder_available`)** di tiap sumber data? Seberapa besar cakupan fitur *Size Helper* otomatis berbasis `size_chart.csv` perempuan?
5. **BQ5 — Profil Material & Kesiapan Sistem Rekomendasi:**  
   Bagaimana distribusi **material** dan matriks **Kategori × Occasion** dalam katalog, serta bagaimana bukti konsep (*proof-of-concept*) logika rekomendasi menghasilkan **Top-3 alternatif berstok** yang relevan untuk produk stok habis?

---

## 2. Ringkasan Proses Analisis

Seluruh tahapan pengolahan dan analisis dijalankan secara *reproducible* pada notebook **`notebooks/02_eda_analisis_bisnis_batik_riana_kesuma.ipynb`**:

1. **Audit Validasi Data:** Verifikasi 100 baris, 34 kolom, 100 `product_id` unik, 100 `product_name` unik, 0 harga null/≤ 0, dan distribusi sumber (`56` Shopee / `44` Website).
2. **Analisis Kelengkapan Atribut (BQ1):** Perbandingan persentase terisi keseluruhan vs Shopee vs Website + grafik *grouped bar chart*.
3. **Analisis Sebaran Harga (BQ2):** Statistik deskriptif (`min`, `Q1`, `median`, `mean`, `Q3`, `max`), agregasi per `category`, `occasion`, dan `is_set`, penentuan 4 *price brackets*, serta *boxplot* & *bar chart*.
4. **Analisis Kategori, Warna, & Kesiapan Stok (BQ3):** *Crosstab* stok per kategori dengan batas minimal 3 alternatif berstok, distribusi `color_primary`, serta visualisasi *stacked bar chart*.
5. **Analisis Size Helper & Pre-Order (BQ4):** *Crosstab* `size_helper_category` & `is_preorder_available` per sumber data dan evaluasi cakupan `size_chart.csv` perempuan.
6. **Analisis Material & PoC Rekomendasi (BQ5):** Distribusi `material`, *heatmap* Kategori × Occasion, serta implementasi fungsi Python `recommend_similar()` yang diuji pada produk stok habis lintas kategori (`BRK-004`, `BRK-046`, `BRK-075`).

---

## 3. Hasil Data Science: Temuan Utama & Rekomendasi *(untuk Bagian 5)*

### A. Temuan Utama (Dataset `catalog_clean_v3.csv`, N=100)

| ID | Aspek | Temuan Kuantitatif Terverifikasi |
| :-: | :--- | :--- |
| **BQ1** | Kelengkapan Atribut | **`care_instructions` kosong 100% (0/100)** di Shopee maupun Website. **`material` terisi 67%** (kosong: `20/56` Shopee, `13/44` Website). **`source_url` terisi 94%** (`6` produk Shopee awal tanpa URL). **22% harga (`22/100`)** adalah harga dummy berlabel (seluruhnya dari Website). |
| **BQ2** | Sebaran Harga | Harga berada di rentang **Rp135.000 – Rp5.750.000** (`Q1 = Rp975.000`, **median Rp1.275.000**, **mean Rp1.732.350**, `Q3 = Rp2.450.000`). Median harga **`Formal` (Rp2.550.000, N=41)** lebih dari 2× **`Kasual` (Rp1.175.000, N=43)** dan **`Semi-Formal` (Rp1.025.000, N=16)**. Produk **`One Set` (`is_set=TRUE`, N=14, median Rp3.100.000)** bernilai **2,64×** lebih tinggi dibanding non-set (**N=86, median Rp1.175.000**). |
| **BQ3** | Kategori, Warna, & Stok | **8 kategori**, tepat **70 tersedia (70,0%) / 30 habis (30,0%)**. **100% (8/8) kategori lulus batas minimal ≥ 3 produk berstok**. Tiga warna utama teratas — **`Hitam` (22)**, **`Cokelat` (21)**, **`Biru` (17)** — mencakup **60% katalog**. |
| **BQ4** | Ukuran & Pre-Order | **57% katalog (`57/100`)** berstatus **`by_po`** (`43/44` Website = 97,7%; `14/56` Shopee = 25,0%) dan **59%** mendukung Pre-Order (`is_preorder_available = TRUE`). Sisanya: `all_size` (**19%**), `single_size` (**15%**), `fabric` (**5%**), dan `multi_size` (**4%**). |
| **BQ5** | Material & Rekomendasi | **`Sutra` (24)** dan **`Katun` (24)** paling dominan, diikuti **`Katun (Batik Tulis)` (9)**. Fungsi *rule/content-based* berbasis `category`, `occasion`, `color`, `material`, `is_set`, dan selisih harga berhasil menampilkan **Top-3 alternatif berstok** yang relevan pada seluruh sampel uji stok habis. |

### B. Rekomendasi Relevan untuk Solusi Tim

- **Tim Full-Stack (Website Storefront):**
  1. Terapkan **4 rentang filter harga seimbang**: `< Rp1 Juta` (25), `Rp1 – 1,49 Juta` (34), `Rp1,5 – 2,49 Juta` (16), dan `≥ Rp2,5 Juta` (25).
  2. Tampilkan filter/badge **`One Set / Setelan`** (`is_set`, 14 produk) dan **`Pre-Order`** (`is_preorder_available`, 59 produk).
  3. Tangani field `NULL` (`material` & `care_instructions`) secara informatif di halaman detail produk dengan mengarahkan pelanggan ke **FAQ perawatan** atau tombol **hubungi admin**.
- **Tim AI Engineer (Chatbot & Size Helper):**
  1. Aktifkan *guardrail* anti-halusinasi agar chatbot tidak menebak bahan pada **33 produk `material = NULL`** maupun instruksi perawatan spesifik produk.
  2. Fokuskan pencocokan otomatis `size_chart.csv` untuk produk perempuan; untuk **Kemeja Pria (15 produk)** dan **Kain (7 produk)** nyatakan secara jujur bahwa size chart pria belum tersedia / kain berupa lembaran `200 × 105 cm`, serta arahkan produk **`by_po` (57 produk)** ke alur koordinasi admin/PO.
  3. Pada pertanyaan stok/ukuran yang habis, berikan jawaban jujur **disertai Top-3 rekomendasi alternatif berstok** sesuai logika prioritas di notebook.
- **Mitra UMKM (Batik Riana Kesuma):**
  1. Menambahkan **panduan perawatan standar per jenis bahan** dan **size chart resmi pria** pada katalog publik dapat mengurangi beban pertanyaan manual via DM/WhatsApp.
  2. Melengkapi **harga dan ukuran** secara konsisten di website resmi (50% belum mencantumkan harga, 97,7% belum mencantumkan ukuran) berpotensi mempercepat keputusan beli pelanggan digital.

### C. Keterbatasan Data
- Data berasal dari kanal **publik** (Shopee resmi & website resmi), bukan integrasi inventori/penjualan aktual UMKM.
- **22 harga website** merupakan estimasi dummy berlabel (`is_price_dummy = TRUE`) dan seluruh status **stok (70/30)** adalah simulasi prototype (`is_stock_dummy = TRUE`).
- **44 warna produk website** (`BRK-031`–`BRK-074`) dianotasi melalui observasi visual foto resmi karena tidak tersedia di teks deskripsi website.
- Size chart resmi yang tersedia **khusus perempuan**; nilai `armpit_cm` perlu dikonfirmasi ulang oleh UMKM sebelum digunakan dalam rumus otomatis.
