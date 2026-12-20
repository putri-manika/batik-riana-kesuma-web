# Data Dictionary — Batik Riana Kesuma (v3 Final)

- **ID Tim Capstone:** A26-CS290
- **UMKM:** Batik Riana Kesuma
- **Penyusun:** Tim Data Science (Ahmad Dhani Alfawwas & Chaesar Giveson)
- **Sumber Data Katalog:**
  - `shopee_resmi_publik`: **56 produk** (`BRK-001`–`BRK-030` diambil `2026-11-30`; `BRK-075`–`BRK-100` diambil `2026-12-13`)
  - `website_resmi_publik`: **44 produk** (`BRK-031`–`BRK-074`, diambil `2026-12-14` dari WooCommerce Store API publik `batikrianakesuma.com`)
- **Dataset yang Didokumentasikan:**
  - Katalog Utama: `data/processed/catalog_clean_v3.csv` (**100 baris × 34 kolom**)
  - Size Chart Terbaru: `data/processed/size_chart_new.csv` (**15 baris × 20 kolom** — 8 Perempuan + 7 Laki-laki)
- **Menggantikan:** `data_dictionary_v1.md` (30 produk, 29 kolom, 6 kategori) dan `size_chart.csv` lama (8 baris Perempuan saja).

---

## 1. Skema Kolom `catalog_clean_v3.csv` (34 Kolom)

| No | Nama Kolom | Tipe Data | Wajib | Sumber / Aturan & Allowed Values | Contoh Nilai |
| :-: | :--- | :--- | :-: | :--- | :--- |
| 1 | `product_id` | string (PK) | Ya | ID unik produk: `BRK-001` s.d. `BRK-100`. | `BRK-039` |
| 2 | `product_name` | string | Ya | Nama produk bersih tanpa prefix brand berulang; duplikat judul didisambiguasi (`BRK-011`/`012`, `BRK-098`, seri website). | `Navy Janggan Kebaya & Skirt Set` |
| 3 | `category` | string | Ya | **8 kategori baku:** `Dress` (24), `Outer / Blazer` (19), `Blouse` (17), `Kemeja Pria` (15), `Shawl / Selendang` (10), `Kain` (7), `Kemeja Wanita` (4), `Kebaya` (4). | `Kebaya` |
| 4 | `occasion` | string | Ya | **3 nilai baku:** `Kasual` (43), `Formal` (41), `Semi-Formal` (16). Produk Website dan 5 produk `Kain` raw kosong diberi anotasi berlabel tim DS. | `Formal` |
| 5 | `model_group` | string | Ya | Kelompok produk serumpun (anotasi tim) untuk rekomendasi produk serupa: `dress_batik_wanita`, `outer_batik_wanita`, `blouse_batik_wanita`, `kemeja_pria_katun`, `shawl_batik`, `kain_batik_tulis`, `kemeja_wanita_stripe`, `kebaya_janggan`. | `kebaya_janggan` |
| 6 | `price_idr` | integer | Ya | Harga numerik murni (IDR, `> 0`). Untuk produk multi-varian (`BRK-070`, `BRK-074`), berisi harga mulai (*starting price*). Rentang keseluruhan: `Rp135.000`–`Rp5.750.000`. | `2000000` |
| 7 | `is_price_dummy` | boolean | Ya | `TRUE` pada **22 produk Website** yang tidak menampilkan harga di halaman publik (diisi estimasi dummy tim DS); `FALSE` pada **78 produk berharga publik** (56 Shopee + 22 Website). | `FALSE` |
| 8 | `price_note` | string | Ya | Keterangan sumber harga (Shopee dapat berbeda dengan harga gerai; catatan harga dummy; rincian harga varian pada `BRK-070` & `BRK-074`). | `Harga publik website resmi batikrianakesuma.com.` |
| 9 | `color_primary` | string | Ya | **12 warna utama baku:** `Hitam` (22), `Cokelat` (21), `Biru` (17), `Merah` (11), `Hijau` (7), `Putih` (5), `Merah Muda` (4), `Multicolor` (3), `Kuning` (3), `Oranye` (3), `Emas` (2), `Abu-abu` (2). | `Biru` |
| 10 | `colors_standardized` | string (list `" \| "`) | Ya | Daftar warna baku terpisah `" \| "` untuk filter multi-warna. | `Biru \| Oranye` |
| 11 | `color_detail` | string | Ya | Deskripsi warna & motif lengkap Bahasa Indonesia. Pada `BRK-031`–`074` dianotasi dari observasi visual foto resmi (dengan koreksi v3 pada `BRK-007`, `031`, `039`, `043`, `049`). | `Biru Navy & Oranye` |
| 12 | `sizes_available` | string (list `" \| "`) | Ya | Daftar ukuran baku (`XS`, `S`, `M`, `L`, `XL`, `3L`, `All Size`, `Request by PO`, `Kain (200 x 105 cm)`). Pada v3, `BRK-001`, `026`, `027`, `100` distandarisasi menjadi `Request by PO`; `BRK-074` diverifikasi menjadi `S \| M \| L`. | `S \| M \| L` |
| 13 | `size_detail` | string | Ya | Detail ukuran/dimensi asli dari sumber (termasuk dimensi cm pada `BRK-011`–`016`, `020`, `025`, `074`, `089`, `090`, `092`, serta catatan `"All Size / Request by PO"` pada 4 produk yang diubah). | `S (130 x 30 cm) \| M (160 x 45 cm) \| L (175 x 85 cm)` |
| 14 | `material` | string | Tidak (null) | Bahan produk: `Sutra` (24), `Katun` (24), `Katun (Batik Tulis)` (9), `Sutra Crepe` (2), `Viscose` (2), `Brokat` (2), `Tenun / Handwoven` (1), `Bamboo Silk` (1), `Sutra (Batik Tulis)` (1), `Katun Paris Halus` (1). Kosong (`""`/`NULL`) pada **33 produk** (anti-halusinasi). Bug regex `place` → `lace` pada `BRK-062` & `BRK-064` sudah dibersihkan. | `Katun (Batik Tulis)` |
| 15 | `care_instructions` | string | Tidak (null) | Seluruh **100/100 kosong** karena tidak tercantum di deskripsi produk Shopee maupun Website. Chatbot wajib merujuk ke FAQ perawatan resmi UMKM. | *(kosong)* |
| 16 | `stock` | integer | Ya | Simulasi stok prototype: `1` (tersedia, **70 produk**) atau `0` (habis, **30 produk** = tepat **30,0%**). Setiap kategori memiliki minimal **3 produk berstok**. | `1` |
| 17 | `stock_status` | string | Ya | Label siap tampil di UI: `Tersedia` (`stock > 0`) atau `Habis` (`stock == 0`). | `Tersedia` |
| 18 | `is_stock_dummy` | boolean | Ya | `TRUE` pada seluruh 100 baris (simulasi stok prototype, bukan inventori real-time UMKM). | `TRUE` |
| 19 | `raw_stock_note` | string | Ya | Status stok mentah saat pengambilan: `out_of_stock_di_shopee`, `tersedia_atau_tidak_dicatat`, atau `website_in_stock_simulasi`. | `out_of_stock_di_shopee` |
| 20 | `is_preorder_available` | boolean | Ya | `TRUE` (**59 produk**) jika produk mendukung Pre-Order (`PO` / `Request by PO`). | `TRUE` |
| 21 | `description_clean` | string | Ya | Deskripsi bersih (newline dirapikan, HTML di-decode, typo `yag` → `yang`). Untuk produk Website tanpa deskripsi panjang, berisi kalimat faktual standar. | `Batik Riana Kesuma merupakan...` |
| 22 | `image_url` | string | Ya | Path relatif static frontend: `/images/products/BRK-XXX.<ext>` (ekstensi sesuai file asli `.webp`/`.jpg`/`.png`). | `/images/products/BRK-039.jpg` |
| 23 | `image_license_status` | string | Ya | Status izin foto: `izin_diminta_via_dicoding`. | `izin_diminta_via_dicoding` |
| 24 | `source_url` | string | Tidak (null) | URL kanonik publik Shopee/Website tanpa parameter tracking. Kosong pada **6 produk** Shopee awal (`BRK-001`–`005`, `BRK-022`). | `https://batikrianakesuma.com/product/...` |
| 25 | `data_source` | string | Ya | Penanda sumber per baris: `shopee_resmi_publik` (56) atau `website_resmi_publik` (44). | `website_resmi_publik` |
| 26 | `collected_at` | date | Ya | Tanggal pengumpulan data (`YYYY-MM-DD`). | `2026-12-14` |
| 27 | `collected_by` | string | Ya | Pengumpul/metode: `Dhani`, `Giveson`, atau `Automated Script (Dhani / DS)`. | `Dhani` |
| 28 | `annotated_columns` | string | Ya | Daftar kolom hasil anotasi/simulasi tim DS pada baris tersebut (`model_group`, `stock`, `occasion`, `price_idr`, `color`). | `occasion, model_group, stock, color` |
| 29 | `notes_assumption` | string | Ya | Jejak audit transparan: alasan nilai kosong, override stok simulasi, observasi visual warna, serta log revisi `[v3 2026-12-15]`. | `[v3 2026-12-15] ...` |
| 30 | `is_set` *(baru v3)* | boolean | Ya | `TRUE` untuk **14 produk One Set / Setelan** (`BRK-031`–`040`, `052`, `060`, `061`, `091`); `FALSE` untuk 86 produk satuan. | `TRUE` |
| 31 | `has_variants` *(baru v3)* | boolean | Ya | `TRUE` untuk **2 produk multi-varian harga** (`BRK-070` 3 variasi motif, `BRK-074` 3 variasi ukuran); `FALSE` untuk 98 produk lainnya. | `TRUE` |
| 32 | `price_min_idr` *(baru v3)* | integer | Ya | Batas bawah harga varian (IDR). Sama dengan `price_idr` pada 98 produk; pada `BRK-070` = `775000`, `BRK-074` = `275000`. | `775000` |
| 33 | `price_max_idr` *(baru v3)* | integer | Ya | Batas atas harga varian (IDR). Sama dengan `price_idr` pada 98 produk; pada `BRK-070` = `1175000`, `BRK-074` = `775000`. | `1175000` |
| 34 | `size_helper_category` *(baru v3)* | string | Ya | Klasifikasi baku untuk *Size Helper*: `by_po` (**57**), `all_size` (**19**), `single_size` (**15**), `fabric` (**5**), `multi_size` (**4**). | `by_po` |

---

## 2. Skema Kolom `size_chart_new.csv` (20 Kolom, 15 Baris)

File `size_chart_new.csv` merupakan pembaruan dari `size_chart.csv` lama karena kini sudah mencakup **2 standar ukuran resmi UMKM**:
- **Perempuan (`8 baris`):** `W-XS`, `W-S`, `W-M`, `W-L`, `W-XL`, `W-3L` (`women_standard`), `W-ALL-ARMHOLE` (`women_all_size_armhole`), dan `W-ALL-ARMSLEEVES` (`women_all_size_armsleeves`).
- **Laki-laki (`7 baris`):** `M-S`, `M-M`, `M-L`, `M-XL`, `M-3L`, `M-4L`, `M-5L` (`men_standard`).

| No | Nama Kolom | Tipe Data | Wajib | Keterangan & Aturan | Contoh Nilai |
| :-: | :--- | :--- | :-: | :--- | :--- |
| 1 | `size_id` | string (PK) | Ya | ID unik baris ukuran (`W-*` untuk Perempuan, `M-*` untuk Laki-laki). | `M-XL` |
| 2 | `chart_ref` | string | Ya | Kelompok tabel referensi: `women_standard`, `women_all_size_armhole`, `women_all_size_armsleeves`, `men_standard`. | `men_standard` |
| 3 | `gender` | string | Ya | `Perempuan` (8 baris) atau `Laki-laki` (7 baris). | `Laki-laki` |
| 4 | `size_type` | string | Ya | `standard` (13 baris) atau `all_size` (2 baris). | `standard` |
| 5 | `size_label` | string | Ya | Label tampilan ukuran di UI/chatbot. | `All Size (Kerung Lengan)` |
| 6 | `catalog_size_key` | string | Ya | Kunci pencocokan ke kolom `sizes_available` di `catalog_clean_v3.csv` (`XS`, `S`, `M`, `L`, `XL`, `3L`, `4L`, `5L`, `All Size`). | `XL` |
| 7 | `size_order` | integer | Ya | Urutan ukuran dari terkecil ke terbesar (`1`–`8` untuk Perempuan, `1`–`7` untuk Laki-laki). | `4` |
| 8 | `chest_cm` | integer | Ya | Lingkar dada **pakaian jadi** (cm). Perempuan standar: `92–112` (+4 cm/ukuran); All Size: `120`/`130`. Laki-laki: `108–128` (+4 cm), kecuali `M-5L` = `130` (+2 cm, ditandai perlu konfirmasi). | `100` |
| 9 | `waist_cm` | integer | Tidak (null) | Lingkar pinggang (cm). Terisi pada `women_standard` (`90–100`); kosong pada All Size Perempuan & Laki-laki. | `94` |
| 10 | `hip_cm` | integer | Tidak (null) | Lingkar panggul (cm). Terisi pada `women_standard` (`104–114`); kosong pada All Size Perempuan & Laki-laki. | `108` |
| 11 | `shoulder_width_cm` | integer | Tidak (null) | Lebar bahu (cm). Terisi pada `women_standard` (`34–44`), `W-ALL-ARMHOLE` (`44`), dan `men_standard` (`43–55`, ditandai perlu konfirmasi). | `38` |
| 12 | `sleeve_long_cm` | integer | Tidak (null) | Panjang lengan panjang (cm). Terisi pada seluruh 15 baris (`48–58` Perempuan; `59–65` Laki-laki). | `52` |
| 13 | `sleeve_7_8_cm` | integer | Tidak (null) | Panjang lengan 7/8 (cm). Hanya terisi pada `women_standard` (`42–52`). | `46` |
| 14 | `sleeve_short_cm` | integer | Tidak (null) | Panjang lengan pendek (cm). Hanya terisi pada `men_standard` (`25–31`). | `26` |
| 15 | `armpit_cm` | integer | Tidak (null) | Lingkar ketiak (cm) pada `women_standard` (`16–26`). **Jangan dipakai di rumus otomatis** karena diduga pengukuran setengah/flat (perlu konfirmasi UMKM). | `20` |
| 16 | `length_min_cm` | integer | Ya | Panjang baju minimum (cm): `63–73` (`women_standard`), `70` (`all_size`), `65–80` (`men_standard`). | `67` |
| 17 | `length_max_cm` | integer | Ya | Panjang baju maksimum (cm): sama dengan `length_min_cm`, kecuali `all_size` = `77` (`70–77 cm`). | `77` |
| 18 | `measurement_basis` | string | Ya | Dasar pengukuran seluruh tabel: `pakaian_jadi`. | `pakaian_jadi` |
| 19 | `needs_confirmation` | string (list `"\|"`) | Tidak (null) | Daftar kolom ambigu yang **wajib dikonfirmasi ke UMKM** sebelum dipakai dalam logika otomatis: `armpit_cm` (`W-XS`–`W-3L`), `shoulder_width_cm\|sleeve_long_cm` (`M-S`–`M-5L`), dan `chest_cm` (`M-5L`). | `shoulder_width_cm\|sleeve_long_cm` |
| 20 | `notes` | string | Tidak (null) | Penjelasan spesifik mengenai anomali atau detail pengukuran. | `Lingkar dada 5L hanya naik 2 cm...` |

> **Catatan Ambiguitas Wajib (`size_chart_new.csv`):**
> 1. **`W-XS`–`W-3L` (`armpit_cm`):** Nilai `16–26 cm` diduga setengah lingkar/flat → jangan dimasukkan ke kalkulasi *Size Helper* sebelum dikonfirmasi UMKM.
> 2. **`M-S`–`M-5L` (`shoulder_width_cm` & `sleeve_long_cm`):** Tabel sumber asli memberi kode **`C`** ganda untuk kedua kolom → perlu konfirmasi UMKM.
> 3. **`M-5L` (`chest_cm`):** Hanya naik **+2 cm** (`128 → 130 cm`), sedangkan ukuran pria lain naik **+4 cm** → perlu konfirmasi UMKM.

---

## 3. Ringkasan Kualitas Data & Rekonsiliasi Statistik (v3)

| Metrik | Total Katalog (`N = 100`, notebook) | Produk Harga Publik (`N = 78`, website tampil) |
| :--- | :---: | :---: |
| Sumber `shopee_resmi_publik` / `website_resmi_publik` | 56 / 44 | 56 / 22 |
| `material` kosong | **33** (33,0%) | **31** (39,7%) |
| `care_instructions` kosong | **100** (100%) | **78** (100%) |
| `source_url` kosong | **6** (6,0%) | **6** (7,7%) |
| Stok Tersedia / Habis (simulasi) | **70 / 30** (30,0% habis) | **55 / 23** (29,5% habis) |
| Harga Min / Median / Maks | Rp135.000 / **Rp1.275.000** / Rp5.750.000 | Rp135.000 / **Rp1.175.000** / Rp5.750.000 |
| Median `Formal` / `Kasual` / `Semi-Formal` | Rp2.550.000 / Rp1.175.000 / Rp1.025.000 | Rp1.350.000 / Rp1.125.000 / Rp1.025.000 |
| Status `by_po` (`size_helper_category`) | **57** (57,0%) | **35** (44,9%) |
| `is_set = TRUE` / `has_variants = TRUE` | **14** / **2** | — |
| `size_chart_new.csv` | **15 baris** (8 Perempuan + 7 Laki-laki) | — |

### Ringkasan Perubahan Utama dari `v1` → `v3`
- **Cakupan data:** berkembang dari **30 produk (Shopee saja, 6 kategori)** menjadi **100 produk (56 Shopee + 44 Website, 8 kategori)** dengan minimal 3 produk berstok di setiap kategori.
- **Skema katalog:** bertambah dari **29 kolom → 34 kolom** (`is_set`, `has_variants`, `price_min_idr`, `price_max_idr`, `size_helper_category`).
- **Kualitas warna & ukuran:** 44 warna Website dianotasi visual, 5 koreksi warna diselaraskan dengan nama/deskripsi resmi (`BRK-007`, `031`, `039`, `043`, `049`), 4 produk distandarisasi ke `Request by PO` (`BRK-001`, `026`, `027`, `100`), dan varian harga/ukuran `BRK-070` & `BRK-074` diverifikasi ke WooCommerce Store API.
- **Perbaikan bug material:** regex `place` → `lace` di `BRK-062` & `BRK-064` sudah dibersihkan menjadi kosong (`NULL`).
- **Cakupan size chart:** bertambah dari 8 baris Perempuan (`size_chart.csv`) menjadi **15 baris Perempuan + Laki-laki** (`size_chart_new.csv`) lengkap dengan kolom `needs_confirmation`.
