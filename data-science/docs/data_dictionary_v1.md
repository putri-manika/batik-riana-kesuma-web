# Data Dictionary — Katalog Produk Batik Riana Kesuma (v1)

- **ID Tim Capstone:** A26-CS290
- **UMKM:** Batik Riana Kesuma
- **Penyusun:** Tim Data Science (Ahmad Dhani Alfawwas & Chaesar Giveson)
- **Sumber Data:** Halaman publik toko Shopee resmi Batik Riana Kesuma (`shopee_resmi_publik`), dikumpulkan manual pada `2026-11-30`
- **Jumlah Produk Bersih:** 30 produk (`BRK-001` s.d. `BRK-030`)
- **File Terkait:**
  - Raw: `data/raw/catalog_raw.csv`
  - Clean CSV: `data/processed/catalog_clean.csv`
  - Clean JSON (FS/AE): `data/processed/catalog_clean.json`
  - PostgreSQL Seed (FS Neon): `data/processed/catalog_seed.sql`

---

## 1. Skema Kolom Katalog (`products`)

| No | Nama Kolom | Tipe (JSON / SQL) | Wajib | Sumber / Aturan | Contoh Nilai |
| :-: | :--- | :--- | :-: | :--- | :--- |
| 1 | `product_id` | string / `VARCHAR(16)` PK | Ya | ID unik internal tim (`BRK-001`..`BRK-030`). Dipakai FS untuk route detail & konteks chatbot AE. | `BRK-001` |
| 2 | `product_name` | string / `TEXT` | Ya | Nama produk Shopee setelah hapus prefix `"Batik Riana Kesuma - "`, hapus newline nyasar, perbaiki typo `"Outer Caual"`, dan disambiguasi `BRK-011`/`BRK-012`. | `Atasan Kasual Wanita Kemeja Stripe Encim Aplikasi` |
| 3 | `category` | string / `VARCHAR(64)` | Ya | 6 kategori aktual dari Shopee resmi: `Kemeja Wanita`, `Kemeja Pria`, `Kain`, `Dress`, `Outer / Blazer`, `Blouse`. | `Kemeja Wanita` |
| 4 | `occasion` | string / `VARCHAR(32)` | Ya | Nilai baku: `Formal`, `Semi-Formal`, `Kasual`. Untuk 5 produk `Kain` yang kosong di raw, diisi anotasi tim & dicatat pada `annotated_columns`. | `Kasual` |
| 5 | `model_group` | string / `VARCHAR(64)` | Ya | Kelompok produk serumpun (anotasi tim) untuk aturan **produk serupa saat stok habis**: `kemeja_wanita_stripe`, `kemeja_pria_katun`, `kain_batik_tulis`, `dress_batik_wanita`, `outer_batik_wanita`, `blouse_batik_wanita`. | `kemeja_wanita_stripe` |
| 6 | `price_idr` | int / `INTEGER` | Ya | Harga numerik murni dalam Rupiah (tanpa `"Rp"`/titik). Rentang: `Rp675.000` – `Rp3.475.000`. | `1225000` |
| 7 | `is_price_dummy` | bool / `BOOLEAN` | Ya | `false` (seluruh 30 harga diambil dari halaman publik Shopee resmi). | `false` |
| 8 | `price_note` | string / `TEXT` | Ya | Disclaimer bahwa harga Shopee dapat berbeda dari harga gerai/showroom & harga PO menyesuaikan bahan. | `Harga publik Shopee resmi; ...` |
| 9 | `color_primary` | string / `VARCHAR(32)` | Ya | Warna utama terstandarisasi Bahasa Indonesia untuk badge/filter cepat: `Hitam`, `Cokelat`, `Merah`, `Hijau`, `Oranye`, `Putih`, `Abu-abu`, `Biru`, `Kuning`, `Multicolor`. | `Hijau` |
| 10 | `colors_standardized` | array / `TEXT[]` | Ya | Array warna baku Bahasa Indonesia (CSV dipisah `" \| "`). Direkomendasikan untuk logika filter warna FS agar produk multi-warna tetap muncul saat difilter. | `["Merah", "Biru"]` |
| 11 | `color_detail` | string / `TEXT` | Ya | Deskripsi warna & motif lengkap dalam Bahasa Indonesia untuk tampilan halaman detail & chatbot. | `Cokelat Motif Truntum Gurdo` |
| 12 | `sizes_available` | array / `TEXT[]` | Ya | Array ukuran baku untuk filter & *size helper*: `XS`, `S`, `M`, `L`, `XL`, `3L`, `All Size`, `Request by PO`, `Kain (200 x 105 cm)` (CSV dipisah `" \| "`). | `["XS", "S", "M", "L", "XL", "3L"]` |
| 13 | `size_detail` | string / `TEXT` | Ya | Informasi detail ukuran/dimensi asli dari Shopee (termasuk dimensi cm pada `BRK-011`–`015`, `016`, `020`, `025`). | `110 x 125 cm (All Size)` |
| 14 | `material` | string / `VARCHAR(64)` | Tidak (`NULL`) | Diekstrak dari judul/deskripsi Shopee (`Katun`, `Katun (Batik Tulis)`, `Katun Paris Halus`, `Sutra`, `Sutra (Batik Tulis)`, `Brokat`). `NULL` untuk 10 produk yang tidak mencantumkan bahan di sumber publik (anti-halusinasi!). | `Katun (Batik Tulis)` |
| 15 | `care_instructions` | string / `TEXT` | Tidak (`NULL`) | `NULL` untuk seluruh 30 produk karena tidak tercantum pada deskripsi produk Shopee; chatbot diarahkan merujuk FAQ perawatan resmi UMKM. | `null` |
| 16 | `stock` | int / `INTEGER` | Ya | Simulasi stok prototype: `1` (tersedia, 21 produk) atau `0` (habis, 9 produk = tepat **30,0%**). Setiap kategori memiliki minimal **3 produk berstok**. | `1` |
| 17 | `stock_status` | string / `VARCHAR(16)` | Ya | Label siap tampil di UI: `Tersedia` (`stock > 0`) atau `Habis` (`stock == 0`). | `Tersedia` |
| 18 | `is_stock_dummy` | bool / `BOOLEAN` | Ya | `true` (menandakan angka stok adalah simulasi prototype, bukan integrasi inventori aktual). | `true` |
| 19 | `raw_stock_note` | string (CSV/JSON) | Ya | Catatan stok mentah yang teramati saat pengumpulan (`out_of_stock_di_shopee` pada `BRK-007`–`010`). | `out_of_stock_di_shopee` |
| 20 | `is_preorder_available` | bool / `BOOLEAN` | Ya | `true` (8 produk) jika varian ukuran atau deskripsi Shopee secara eksplisit mencantumkan opsi Pre-Order (PO). | `true` |
| 21 | `description_clean` | string / `TEXT` | Ya | Deskripsi Shopee yang telah dibersihkan dari baris kosong berlebih dan typo (`yag` → `yang`). | `Batik Riana Kesuma merupakan...` |
| 22 | `image_url` | string / `TEXT` | Ya | Path relatif ke folder static frontend (`/images/products/BRK-XXX.webp`). Tim FS dapat mengganti sementara ke placeholder sampai izin foto via Dicoding turun. | `/images/products/BRK-001.webp` |
| 23 | `image_license_status` | string / `VARCHAR(64)` | Ya | Status hak pakai foto: `izin_diminta_via_dicoding`. | `izin_diminta_via_dicoding` |
| 24 | `source_url` | string / `TEXT` | Tidak (`NULL`) | URL kanonik Shopee tanpa parameter tracking (`?extraParams=...`). `NULL` pada 6 produk (`BRK-001`–`005`, `BRK-022`) karena raw berisi judul tab halaman. | `https://shopee.co.id/...` |
| 25 | `data_source` | string / `VARCHAR(64)` | Ya | Penanda sumber data per baris (`shopee_resmi_publik`). | `shopee_resmi_publik` |
| 26 | `collected_at` | date / `DATE` | Ya | Tanggal pengambilan data (`YYYY-MM-DD`). | `2026-11-30` |
| 27 | `collected_by` | string / `VARCHAR(32)` | Ya | Anggota DS pengumpul data (`Dhani` / `Giveson`). | `Dhani` |
| 28 | `annotated_columns` | string / `TEXT` | Ya | Daftar kolom pada baris tersebut yang berasal dari anotasi/simulasi tim DS. | `model_group, stock` |
| 29 | `notes_assumption` | string / `TEXT` | Ya | Catatan transparan mengenai keterbatasan atribut, asumsi, atau konflik raw pada baris terkait. | `Bahan tidak tercantum...` |

---

## 2. Ringkasan Temuan Kualitas Data (Raw vs Clean)

Temuan berikut langsung dapat dijadikan bahan **Notebook EDA Minggu 2** dan **Dokumentasi Teknis Minggu 4**:

1. **Baris Sampah di Raw Export:** Terdapat **16 baris trailing** di bawah `BRK-030` (5 baris kosong ber-dropdown `Kemeja Wanita` + 11 baris tabel referensi) → seluruhnya berhasil dibersihkan.
2. **Kelengkapan Atribut Sumber Publik Shopee (Insight Utama EDA):**
   - `care_instructions`: **0% lengkap (30/30 kosong)** di deskripsi Shopee.
   - `material`: **66,7% lengkap (20/30)** — hanya 1 produk (`BRK-006`) yang menyebut bahan di dalam teks deskripsi; 19 lainnya diekstrak dari judul produk; **10 produk (33,3%)** tidak mencantumkan bahan sama sekali (dibiarkan `NULL` agar chatbot tidak mengarang).
   - `occasion`: **83,3% lengkap (25/30)** di raw — 5 produk `Kain` awalnya kosong, telah dilengkapi melalui anotasi berlabel tim DS.
   - `source_url`: **80,0% valid URL (24/30)** — 6 baris (`BRK-001`–`005`, `BRK-022`) berisi judul tab browser alih-alih URL (diset `NULL` agar tidak ada link rusak di backend).
3. **Inkonsistensi Format & Konflik Raw yang Diselesaikan:**
   - **Harga:** Campuran integer polos (`1225000`), berformat `Rp1.075.000`, dan mengandung newline (`Rp2.375.000\n`) → seluruhnya distandarisasi menjadi `INTEGER`.
   - **Warna:** Campuran bahasa Inggris–Indonesia, spasi berlebih, dan typo tanda baca titik (`.`) di `BRK-030` → distandarisasi ke Bahasa Indonesia dalam `color_primary`, `colors_standardized`, dan `color_detail`.
   - **Duplikasi Judul Produk:** `BRK-011` dan `BRK-012` memiliki judul identik (`Kain Batik Tulis Katun`) → didisambiguasi dengan menambahkan motif warnanya agar tidak membingungkan pelanggan & chatbot.
   - **Konflik Ukuran Varian vs Deskripsi Template:** Pada `BRK-018`, `BRK-021`, `BRK-022`, `BRK-028`, `BRK-030`, variasi Shopee mencantumkan ukuran spesifik (`XS–3L` / `Request by PO`), sedangkan teks deskripsi boilerplate masih menulis `"Size : All Size"`. Data bersih mengacu pada variasi ukuran dan mencatat konflik ini di `notes_assumption`.
4. **Distribusi Stok Simulasi (30,0% Stok Habis):**
   - Total **9 produk `stock = 0`** (`BRK-004`, `BRK-007`, `BRK-008`, `BRK-009`, `BRK-013`, `BRK-017`, `BRK-018`, `BRK-024`, `BRK-027`) dan **21 produk `stock = 1`**.
   - Setiap kategori memiliki **minimal 3 produk berstok** (`Kemeja Wanita`: 3, `Kemeja Pria`: 3, `Kain`: 4, `Dress`: 3, `Outer / Blazer`: 4, `Blouse`: 4), menjamin fitur rekomendasi maksimal 3 produk alternatif berjalan 100% di seluruh kategori.
   - *Catatan khusus `BRK-010`*: Di raw Shopee tercatat `Out of Stock`, namun disimulasikan `stock = 1` (`is_stock_dummy = true`) agar kategori `Kemeja Pria` tetap memiliki 3 alternatif berstok.

---

## 3. Catatan Penting untuk Tim FS (Yafik & Putri) sebelum Import

1. **Ekstensi File Foto di Google Drive:** Kolom `image_url` saat ini menggunakan format `/images/products/BRK-001.webp`. Jika file foto di Drive ada yang berformat `.jpg`/`.png`, samakan ekstensinya (konversi ke `.webp` atau kabari tim DS untuk update satu baris di script `scripts/clean_catalog.ps1`).
2. **Perubahan Kategori vs Ringkasan Project Plan:** Karena data diambil 100% dari toko Shopee resmi Batik Riana Kesuma, kategori aktual yang tersedia adalah 6 kategori (`Kemeja Wanita`, `Kemeja Pria`, `Kain`, `Dress`, `Outer / Blazer`, `Blouse`), bukan `Kebaya` & `Vest`. Pastikan UI filter kategori di frontend mengikuti 6 kategori ini.
3. **Rentang Filter Harga yang Disarankan (berdasarkan sebaran data):**
   - `< Rp1.000.000` (10 produk)
   - `Rp1.000.000 – Rp1.500.000` (15 produk)
   - `> Rp1.500.000` (5 produk, maks `Rp3.475.000`)
4. **Handling Field `NULL`:** Kolom `material`, `care_instructions`, dan `source_url` sengaja bisa bernilai `NULL` pada sebagian produk — pastikan UI halaman detail menampilkan pesan rapi seperti `"Informasi bahan/perawatan belum tersedia — silakan cek FAQ atau hubungi admin"` (jangan tampilkan tulisan `"null"` atau error).
