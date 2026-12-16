# Audit katalog_clean_v3

Tanggal: 2026-12-15 (revisi 2: perbaikan BRK-070, BRK-043, BRK-031)
Sumber: `catalog_clean_v2 - catalog_clean_v2.csv`
Output: `catalog_clean_v3.csv`, `catalog_variants_v3.csv`, `catalog_clean_v3.json`

## 1. Ringkasan jumlah

| | Sumber (v2) | Final (v3) |
|---|---:|---:|
| Baris tabel produk | 100 | 100 |
| Product ID unik | 100 | 100 |
| Kolom tabel produk | 29 | 34 (29 lama + 5 baru) |
| Produk dengan varian | 0 tercatat | 2 (BRK-070, BRK-074) |
| Baris tabel varian | - | 6 |
| Nilai sel yang diubah (di luar `notes_assumption`) | - | 22 sel pada 11 produk |
| `notes_assumption` yang diberi catatan `[v3 2026-12-15]` | - | 11 produk |

Dataset sumber tidak memiliki Product ID ganda. Satu baris mewakili satu produk, sehingga tidak ada baris yang digabung atau dihapus.

## 2. Keputusan yang dikonfirmasi pemilik data (2026-12-15)

1. Warna BRK-039 dan BRK-007 diganti total, bukan ditambah. Untuk BRK-039, menurut pemilik data warna di website adalah biru dan oranye.
2. Warna BRK-049 ditambah sesuai deskripsi resmi.
3. Struktur yang dipakai adalah Alternatif 3 hibrida: tabel produk utama, tabel varian, dan JSON bertingkat.
4. Kode chatbot akan menyesuaikan dengan dataset. Struktur atribut ukuran diserahkan ke rekomendasi data engineer (lihat bagian 7).
5. Daftar 14 produk `is_set` disetujui, termasuk BRK-091. BRK-015 bernilai false.
6. Revisi 2: tiga temuan tambahan (BRK-070, BRK-043, BRK-031) ikut diperbaiki. Prinsipnya, data lama tidak dihapus kecuali bertentangan dengan sumber resmi.

## 3. Temuan 1: koreksi warna

| Product ID | Kolom | Sebelum | Sesudah | Dasar |
|---|---|---|---|---|
| BRK-039 | color_primary | Merah | Biru | Nama "Navy Janggan Kebaya & Skirt Set" + konfirmasi pemilik data (foto website: biru dan oranye) |
| | colors_standardized | Merah \| Hitam | Biru \| Oranye | |
| | color_detail | Merah & Hitam | Biru Navy & Oranye | |
| BRK-007 | color_primary | Hitam | Cokelat | Nama "Warna Sogan"; sogan adalah warna cokelat dari pewarna soga. Diganti total sesuai keputusan. |
| | colors_standardized | Hitam | Cokelat | |
| | color_detail | Hitam | Cokelat Sogan | |
| BRK-049 | color_primary | Hitam | Hitam (tetap) | Deskripsi resmi: "deep black, warm amber, and blue tones", "cotton perada fabric"; nama "Gold-Foil" |
| | colors_standardized | Hitam \| Cokelat | Hitam \| Emas \| Cokelat \| Biru | |
| | color_detail | Hitam Motif Cokelat | Hitam Motif Cokelat, Biru & Emas (Prada) | |

| BRK-043 | color_primary | Cokelat | Hitam | Deskripsi resmi: "striking monochrome palette of crisp white and deep black"; nama "Monochrome". Hitam dipertahankan. Cokelat Susu dihapus karena bertentangan dengan deskripsi resmi. Format mengikuti BRK-041 (Silk Monochrome). |
| | colors_standardized | Cokelat \| Hitam | Hitam \| Putih | |
| | color_detail | Cokelat Susu & Hitam | Hitam & Putih | |
| BRK-031 | color_primary | Hitam | Cokelat | Nama "Sogan Outer Blazer & Pants Set". Deskripsi website kosong, jadi anotasi visual lama (Hitam Motif Oranye) tidak dibantah sumber mana pun dan dipertahankan. Cokelat Sogan ditambahkan sebagai warna utama. |
| | colors_standardized | Hitam \| Oranye | Cokelat \| Hitam \| Oranye | |
| | color_detail | Hitam Motif Oranye | Cokelat Sogan, Hitam Motif Oranye | |

BRK-043 dan BRK-031 ditangani dengan cara berbeda. Warna lama BRK-043 dihapus karena bertentangan langsung dengan teks resmi. Warna lama BRK-031 dipertahankan karena tidak ada sumber yang membantahnya; namanya hanya menunjukkan bahwa cokelat sogan belum tercatat.

Konvensi yang diikuti:
- Token di `colors_standardized` hanya memakai palet yang sudah ada (Biru, Oranye, Cokelat, Emas, Hitam).
- Nuansa seperti Navy dan Sogan ditulis di `color_detail`, sama seperti BRK-046 (Navy Long Outer, standardized Biru) dan "Cokelat Susu" pada produk lain.

Catatan untuk chatbot: pencarian "navy" atau "sogan" harus mencocokkan `color_detail` atau `product_name`, karena `colors_standardized` hanya berisi warna dasar.

## 4. Temuan 2: investigasi harga BRK-071 sampai BRK-074

Diverifikasi pada 2026-12-15 melalui halaman produk dan WooCommerce Store API publik batikrianakesuma.com.

| Product ID | wp_id | Tipe di website | Harga dataset | Harga website | Dimensi | Kesimpulan |
|---|---|---|---:|---|---|---|
| BRK-071 Handwoven Batik Shawl | 1445 | simple, tanpa varian | 325.000 | 325.000 | 175 x 55 cm | Benar, tidak diubah |
| BRK-072 Cotton Batik Shawl | 1440 | simple, tanpa varian | 135.000 | 135.000 | 190 x 55 cm | Benar, tidak diubah |
| BRK-073 Bamboo Silk Batik Shawl | 1431 | simple, tanpa varian | 225.000 | 225.000 | 175 x 45 cm | Benar, tidak diubah |
| BRK-074 Silk Batik Shawl | 1316 | variable, atribut Size | 275.000 | 275.000–775.000 | lihat di bawah | 275.000 = harga varian S, bukan harga produk |

Varian BRK-074:

| Ukuran | wp_id varian | Dimensi | Harga |
|---|---|---|---:|
| S | 1323 | 130 x 30 cm | 275.000 |
| M | 1322 | 160 x 45 cm | 375.000 |
| L | 1321 | 175 x 85 cm | 775.000 |

Dari penelusuran ini, rendahnya harga BRK-071 sampai 073 bukan kesalahan data. Ketiganya memang listing tunggal di website. Selendang lain yang lebih mahal (BRK-063, 065, 066, 067, 068) juga dicek: harganya cocok dengan website dan tidak ada varian.

### BRK-070 (revisi 2)

| Variasi | wp_id varian | Harga |
|---|---|---:|
| KMJBP1 | 1453 | 775.000 |
| KMJBP2 | 1454 | 1.175.000 |
| KMJBP3 | 1455 | 1.075.000 |

Ketiga harga dicek per varian lewat Store API (produk wp_id 1449, atribut "Variasi"). Dataset v2 hanya mencatat 775.000, yaitu harga KMJBP1.

- Variasi ini bukan ukuran, jadi kolom `size` di tabel varian dikosongkan dan `sizes_available` tetap "Request by PO" (`by_po`).
- Website mencantumkan "Dimension: 175 cm × 55 cm" untuk ketiga variasi. Angka ini tidak lazim untuk kemeja dan sama persis dengan dimensi selendang (BRK-071, BRK-066), sehingga tidak dicatat sebagai dimensi. Keterangannya disimpan di `variant_note`.
- Arti kode KMJBP1/2/3 (motif atau model apa) tidak dijelaskan di website. Perlu konfirmasi DS jika chatbot ingin menjelaskan perbedaannya ke pelanggan.

Harga BRK-074 dan BRK-070 tidak diganti dengan rata-rata atau perkiraan. Ketiga harga varian diambil langsung dari Store API.

Catatan sumber: label dimensi varian M di halaman website tertulis "S : 160 cm × 45 cm". Ini kemungkinan salah ketik di website. Pemetaan ukuran di atas memakai atribut varian dari API, bukan label tersebut.

## 5. Struktur produk dan varian yang dipilih

Alternatif 3 hibrida dipilih dengan alasan berikut:
- Tabel produk tetap satu baris per produk, sehingga rekomendasi tidak terduplikasi dan kode lama yang membaca satu baris per produk tidak rusak.
- Harga per ukuran disimpan di tabel varian, yang terhubung melalui `product_id`.
- Untuk filter harga cukup memakai `price_min_idr` dan `price_max_idr` di tabel utama, tanpa join.
- JSON memuat varian sebagai array bertingkat di setiap produk.

Alternatif 2 (satu baris per varian) ditolak karena BRK-074 akan muncul tiga kali di hasil pencarian kecuali kode melakukan deduplikasi. Alternatif 1 murni ditolak karena CSV tidak bisa menyimpan struktur bertingkat tanpa kolom teks yang harus di-parse.

### Aturan membaca harga
- `price_idr` tidak diubah untuk produk mana pun, demi kompatibilitas.
- Jika `has_variants = TRUE`, `price_idr` berarti harga mulai (varian termurah). Harga per ukuran ada di tabel varian.
- Jika `has_variants = FALSE`, berlaku `price_min_idr = price_max_idr = price_idr`.
- Filter anggaran yang disarankan: produk lolos jika `price_min_idr <= anggaran`. Kalau ingin menyebut ukuran yang masuk anggaran, ambil dari tabel varian.

### Contoh BRK-074 sebelum dan sesudah

Sebelum (v2): `price_idr=275000`, `sizes_available=All Size`, `size_detail=All Size (catatan: website resmi mencantumkan variasi S, M, L)`

Sesudah (v3, tabel utama): `price_idr=275000`, `price_min_idr=275000`, `price_max_idr=775000`, `has_variants=TRUE`, `sizes_available=S | M | L`, `size_detail=S (130 x 30 cm) | M (160 x 45 cm) | L (175 x 85 cm)`, `size_helper_category=multi_size`, `price_note` berisi rincian harga per ukuran.

Sesudah (v3, tabel varian): 3 baris, yaitu BRK-074-S, BRK-074-M, dan BRK-074-L.

BRK-070 sesudah (v3): `price_idr=775000` (tetap), `price_min_idr=775000`, `price_max_idr=1175000`, `has_variants=TRUE`, `price_note` berisi rincian harga per variasi, dan 3 baris di tabel varian (BRK-070-KMJBP1/2/3).

## 6. Temuan 3: ukuran dan By PO

| Product ID | Kolom | Sebelum | Sesudah |
|---|---|---|---|
| BRK-074 | sizes_available | All Size | S \| M \| L |
| BRK-074 | size_detail | All Size (catatan: website resmi mencantumkan variasi S, M, L) | S (130 x 30 cm) \| M (160 x 45 cm) \| L (175 x 85 cm) |
| BRK-001 | sizes_available | All Size | Request by PO |
| BRK-026 | sizes_available | All Size | Request by PO |
| BRK-027 | sizes_available | All Size | Request by PO |
| BRK-100 | sizes_available | All Size | Request by PO |

Untuk keempat produk Shopee, `size_detail` tetap "All Size / Request by PO" sebagai keterangan sumber, dan `is_preorder_available` memang sudah TRUE. Pola ini sama dengan BRK-002 dan BRK-004, yang juga produk Shopee berlabel Request by PO.

Jumlah produk All Size berubah dari 24 menjadi 19.

## 7. Struktur atribut ukuran dan pemesanan

Karena kode chatbot akan menyesuaikan, ditambahkan satu kolom eksplisit untuk size helper. Tujuannya agar size helper tidak perlu mem-parse teks bebas.

| Atribut | Fungsi | Status |
|---|---|---|
| `sizes_available` | Pilihan ukuran yang ditampilkan ke pelanggan (label kanonis) | Kolom lama, dipertahankan |
| `size_detail` | Keterangan ukuran dari sumber (dimensi, catatan) | Kolom lama, dipertahankan |
| `is_preorder_available` | Mekanisme pemesanan (bisa PO atau tidak) | Kolom lama, dipertahankan |
| `size_helper_category` | Klasifikasi yang dibaca size helper | **Baru** |

Nilai `size_helper_category` diturunkan secara deterministik dari `sizes_available`:

| Nilai | Aturan | Jumlah | Perlakuan yang disarankan di size helper |
|---|---|---:|---|
| `by_po` | sizes_available = "Request by PO" | 57 | Jangan rekomendasikan ukuran; arahkan ke konsultasi/PO dan size chart |
| `all_size` | sizes_available = "All Size" | 19 | Satu ukuran untuk semua; tampilkan dimensi dari size_detail bila ada |
| `single_size` | satu ukuran (S, M, L, XL, 3L) | 15 | Cocokkan ukuran pelanggan dengan ukuran tunggal itu |
| `multi_size` | daftar ukuran dipisah " \| " | 4 | Pilih ukuran dari daftar (BRK-074: pakai tabel varian untuk harga) |
| `fabric` | kain lembaran | 5 | Tidak relevan untuk size helper pakaian |

Pemisahan ini membuat ukuran (`sizes_available`, `size_helper_category`) dan mekanisme pemesanan (`is_preorder_available`) tidak saling bercampur. Ada satu catatan: produk `all_size`, `single_size`, dan `multi_size` tetap bisa memiliki `is_preorder_available = TRUE` (misalnya BRK-003 dan BRK-074). Itu wajar, karena atribut tersebut menyatakan cara memesan, bukan kategori ukuran.

## 8. Temuan 4: `is_set`

Ada tepat 14 produk unik dengan `is_set = TRUE`. Kategori tidak diubah.

| Product ID | Nama | Kategori (tetap) | Dasar klasifikasi |
|---|---|---|---|
| BRK-031 | Sogan Outer Blazer & Pants Set | Outer / Blazer | Nama: blazer + celana, "Set" |
| BRK-032 | Outer Blazer & Pants Set | Outer / Blazer | Nama: blazer + celana, "Set" |
| BRK-033 | Janggan Blouse & Hibiscus Batik Skirt Set (Seri 1) | Blouse | Nama: blus + rok, "Set" |
| BRK-034 | Janggan Blouse & Hibiscus Batik Skirt Set (Seri 2) | Blouse | Nama: blus + rok, "Set" |
| BRK-035 | Kebaya Janggan Puspa & Sarong Set | Kebaya | Nama: kebaya + sarung, "Set" |
| BRK-036 | Casual Janggan Blouse & Jeans Set | Blouse | Nama: blus + jeans, "Set" |
| BRK-037 | Casual Outer Jacket & Jeans Set | Outer / Blazer | Nama: jaket + jeans, "Set" |
| BRK-038 | Green Hibiscus Outer & Skirt Set | Outer / Blazer | Nama: outer + rok, "Set" |
| BRK-039 | Navy Janggan Kebaya & Skirt Set | Kebaya | Nama: kebaya + rok, "Set" |
| BRK-040 | One Set Long Outer & Pants | Outer / Blazer | Deskripsi: "memadukan long outer dan celana" |
| BRK-052 | Batik Silk Dress Set with Outer | Outer / Blazer | Deskripsi: "Two-piece set ... inner dress and a long black outer" |
| BRK-060 | One Set Sutra Crep | Dress | Deskripsi: "two-piece set consisting of an outer and a matching batik cloth" |
| BRK-061 | One Set Classic Sogan | Dress | Deskripsi: "two-piece set consisting of a batik blouse and matching skirt" |
| BRK-091 | Dress One Set \| Dress Formal \| Dress Batik \| Outer Batik | Dress | Hanya dari nama Shopee (dress + outer). Keyakinan paling rendah; disetujui pemilik data. |

BRK-031 sampai 039 tidak memiliki deskripsi detail di website, sehingga klasifikasinya hanya berdasarkan nama yang menyebut dua komponen pakaian.

Produk yang dipertimbangkan tetapi bernilai FALSE:
- BRK-015 Kain Batik Tulis Sarimbit. "Sarimbit" biasanya berarti kain atau busana kembar untuk pasangan, tetapi data hanya mencantumkan satu ukuran kain (200 x 105 cm) dan produknya kain, bukan set pakaian.
- Kemunculan kata "set" lain dalam pencarian teks berasal dari kata "setelah" di deskripsi Shopee, jadi tidak relevan.

## 9. Kolom yang ditambahkan

Semua kolom baru diletakkan di akhir. Nama dan urutan 29 kolom lama tidak berubah.

| Kolom | Tipe | Isi |
|---|---|---|
| `is_set` | boolean | TRUE untuk 14 produk set |
| `has_variants` | boolean | TRUE bila produk punya baris di tabel varian (BRK-070, BRK-074) |
| `price_min_idr` | integer | Harga terendah produk/varian |
| `price_max_idr` | integer | Harga tertinggi produk/varian |
| `size_helper_category` | teks (enum) | by_po, all_size, single_size, multi_size, fabric |

Tabel varian `catalog_variants_v3.csv` memiliki kolom: `variant_id`, `product_id`, `variant_attribute` (Size/Variasi), `variant_value`, `size` (hanya terisi bila varian berupa ukuran), `dimension`, `price_idr`, `is_price_dummy`, `source_product_wp_id`, `source_variation_wp_id`, `source_url`, `data_source`, `verified_at`, `variant_note`.

Size helper hanya boleh membaca baris varian yang `size`-nya terisi.

## 10. Format file

- **CSV**: UTF-8, pemisah koma, akhir baris CRLF (sama dengan sumber). Boolean ditulis TRUE/FALSE mengikuti konvensi file sumber. Baris baru di dalam `description_clean` dipertahankan.
- **JSON**: array berisi 100 objek produk. Setiap objek memuat semua 34 kolom dan field `variants` (array; kosong untuk 98 produk, 3 objek masing-masing untuk BRK-070 dan BRK-074).
  - Tipe data JSON: semua kolom boolean (`is_price_dummy`, `is_stock_dummy`, `is_preorder_available`, `is_set`, `has_variants`) bertipe `true`/`false`. `price_idr`, `stock`, `price_min_idr`, dan `price_max_idr` bertipe integer. Sel kosong tetap string kosong `""`.
  - Perhatian: kode yang dulu membaca JSON dengan perbandingan string "TRUE" perlu disesuaikan.
- **Seed SQL**: tidak dibuat. Proyek ini tidak memuat skema database atau kode chatbot, sehingga tidak ada dasar untuk menulis nama tabel atau kolom.

## 11. Pemetaan sumber ke hasil

- Relasinya 1:1 berdasarkan `product_id`. Urutan baris sama dengan sumber, dan tidak ada baris yang digabung, dipecah, atau dihapus.
- Varian BRK-074-S/M/L ditelusuri ke `product_id = BRK-074` dan ke `source_variation_wp_id` 1323/1322/1321 di website.
- Varian BRK-070-KMJBP1/2/3 ditelusuri ke `product_id = BRK-070` dan ke `source_variation_wp_id` 1453/1454/1455.
- Setiap produk yang diubah mendapat kalimat `[v3 2026-12-15] ...` di akhir `notes_assumption`. Isi catatan lama tidak dihapus.

Daftar lengkap sel yang berubah (di luar `notes_assumption`):

| Product ID | Kolom | Sebelum | Sesudah |
|---|---|---|---|
| BRK-001 | sizes_available | All Size | Request by PO |
| BRK-007 | color_primary | Hitam | Cokelat |
| BRK-007 | colors_standardized | Hitam | Cokelat |
| BRK-007 | color_detail | Hitam | Cokelat Sogan |
| BRK-026 | sizes_available | All Size | Request by PO |
| BRK-027 | sizes_available | All Size | Request by PO |
| BRK-031 | color_primary | Hitam | Cokelat |
| BRK-031 | colors_standardized | Hitam \| Oranye | Cokelat \| Hitam \| Oranye |
| BRK-031 | color_detail | Hitam Motif Oranye | Cokelat Sogan, Hitam Motif Oranye |
| BRK-039 | color_primary | Merah | Biru |
| BRK-039 | colors_standardized | Merah \| Hitam | Biru \| Oranye |
| BRK-039 | color_detail | Merah & Hitam | Biru Navy & Oranye |
| BRK-043 | color_primary | Cokelat | Hitam |
| BRK-043 | colors_standardized | Cokelat \| Hitam | Hitam \| Putih |
| BRK-043 | color_detail | Cokelat Susu & Hitam | Hitam & Putih |
| BRK-049 | colors_standardized | Hitam \| Cokelat | Hitam \| Emas \| Cokelat \| Biru |
| BRK-049 | color_detail | Hitam Motif Cokelat | Hitam Motif Cokelat, Biru & Emas (Prada) |
| BRK-070 | price_note | Harga publik website resmi batikrianakesuma.com. | (rincian harga per variasi, lihat file) |
| BRK-074 | price_note | Harga publik website resmi batikrianakesuma.com. | (rincian harga per ukuran, lihat file) |
| BRK-074 | sizes_available | All Size | S \| M \| L |
| BRK-074 | size_detail | All Size (catatan: website resmi mencantumkan variasi S, M, L) | S (130 x 30 cm) \| M (160 x 45 cm) \| L (175 x 85 cm) |
| BRK-100 | sizes_available | All Size | Request by PO |

## 12. Hasil validasi

Ada 38 pemeriksaan otomatis yang dijalankan dengan membaca ulang file output. Hasilnya: 38 lulus, 0 gagal.

- **Integritas**:
  - Ada 100 ID di sumber, CSV v3, dan JSON, dengan himpunan ID dan urutan yang identik.
  - Tidak ada sel yang berubah di luar daftar pada bagian 11.
  - `price_idr` tidak berubah untuk semua produk.
  - `description_clean`, termasuk baris barunya, identik di sumber, CSV, dan JSON.
- **Warna**:
  - BRK-039 tidak lagi memuat Merah/Hitam, BRK-007 tidak lagi memuat Hitam, dan BRK-049 memuat Emas.
  - BRK-043 menjadi Hitam | Putih tanpa Cokelat. BRK-031 memuat Cokelat, sementara Hitam dan Oranye tetap.
  - Semua token warna baru ada di palet dataset.
  - `color_primary` sama dengan token pertama `colors_standardized`.
- **Harga dan varian**:
  - BRK-071 sampai 073: min = max = price_idr, tanpa varian.
  - BRK-074: S/M/L = 275.000/375.000/775.000, dengan min/max yang sesuai.
  - BRK-070: KMJBP1/2/3 = 775.000/1.175.000/1.075.000, kolom size kosong, min/max 775.000–1.175.000, price_idr dan sizes_available tidak berubah.
  - `has_variants` hanya TRUE untuk produk yang punya baris varian.
- **Ukuran**:
  - BRK-074 bernilai `multi_size`, dan ukuran di tabel varian sama dengan `sizes_available`.
  - Keempat produk Shopee bernilai `by_po` dengan `size_detail` sumber yang tetap.
  - Tidak ada produk `by_po` yang `is_preorder_available`-nya FALSE.
  - `size_helper_category` konsisten dengan `sizes_available` di semua baris.
- **is_set**: tepat 14 TRUE dan 86 FALSE, tanpa nilai lain. Kategori tidak berubah.
- **Format**:
  - CSV terbaca oleh `csv` dan `pandas` (100 x 34; varian 6 x 15).
  - JSON valid, dengan boolean bertipe bool dan angka bertipe int.
  - Setiap nilai CSV sama dengan nilai JSON, dan varian di JSON sama dengan varian di CSV.

Kompatibilitas dengan kode chatbot **belum diperiksa** karena kodenya belum tersedia.

## 13. Hal yang belum terverifikasi dan temuan tambahan (tidak diubah)

1. **Warna BRK-039 (biru dan oranye)** berasal dari konfirmasi pemilik data, bukan dari teks website (deskripsinya kosong). Warna BRK-007 tidak bisa diverifikasi ke Shopee karena halaman Shopee tidak dapat diakses tanpa JavaScript.
2. **Warna BRK-031**: Cokelat Sogan ditambahkan hanya berdasarkan nama produk. Deskripsi website kosong dan foto tidak dapat diperiksa dari sini.
3. **Kode BRK-070 (KMJBP1/2/3)**: arti kodenya tidak dijelaskan di website, dan dimensi "175 cm × 55 cm" di website tidak dicatat sebagai dimensi kemeja (lihat bagian 4).
4. **BRK-003** tercatat All Size dengan `is_preorder_available = TRUE`, dan `size_detail`-nya hanya "All Size". Polanya mirip keempat produk Shopee, tetapi produk ini tidak termasuk temuan, sehingga tetap `all_size`.
5. **Stok BRK-074 dan BRK-070** di dataset adalah simulasi, sedangkan Store API menyatakan semua varian in stock. Stok seluruh dataset memang dummy (`is_stock_dummy = TRUE`), jadi tidak diubah.
6. **Kolom kosong**: `care_instructions` kosong di 100 produk dan `material` kosong di 33 produk. Ini di luar ruang lingkup.

## 14. Revisi 3 (2026-12-16): data turunan untuk website dan chatbot

File mentah di `data/raw/` tidak diubah. Semua perubahan di bawah dibuat oleh `scripts/prepare_data.py` saat menulis `data/processed/catalog.json`, dan skrip yang sama menyalin hasilnya ke `shared/data/catalog.json` dan `shared/data/size_chart.json`. Tes `tests/data-sync.test.ts` memastikan salinan web dan salinan AI sama persis.

### 14.1 Bahan (material)

Bahan dicari ulang pada 2026-12-16 untuk 31 produk katalog yang kolom `material`-nya kosong. Hanya nilai yang tertulis di sumber yang boleh diisi.

| Product ID | Sumber yang diperiksa | Hasil |
|---|---|---|
| BRK-031 | https://batikrianakesuma.com/product/sogan-outer-blazer-pants-set/ | Deskripsi kosong, bahan tidak tercantum |
| BRK-032 | https://batikrianakesuma.com/product/outer-blazer-pants-set-with-obi-belt/ | Deskripsi kosong, bahan tidak tercantum |
| BRK-033 | https://batikrianakesuma.com/product/janggan-blouse-hibiscus-batik-sarong-set-2/ | Deskripsi kosong, bahan tidak tercantum |
| BRK-034 | https://batikrianakesuma.com/product/janggan-blouse-hibiscus-batik-sarong-set/ | Deskripsi kosong, bahan tidak tercantum |
| BRK-036 | https://batikrianakesuma.com/product/casual-janggan-blouse-jeans-set/ | Deskripsi kosong, bahan tidak tercantum |
| BRK-037 | https://batikrianakesuma.com/product/casual-outer-jacket-jeans-set/ | Deskripsi kosong, bahan tidak tercantum |
| BRK-038 | https://batikrianakesuma.com/product/green-hibiscus-outer-skirt-set/ | Deskripsi kosong, bahan tidak tercantum |
| BRK-039 | https://batikrianakesuma.com/product/navy-janggan-kebaya-skirt-set/ | Deskripsi kosong, bahan tidak tercantum |
| BRK-040 | https://batikrianakesuma.com/product/one-set-long-outer-pants/ | Deskripsi menyebut motif Tumpal Monas, bahan tidak tercantum |
| BRK-062 | https://batikrianakesuma.com/product/handmade-hokokai-batik-fabric/ | Deskripsi umum, bahan tidak tercantum |
| BRK-064 | https://batikrianakesuma.com/product/batik-fabric/ | Deskripsi umum ("light and airy texture"), jenis bahan tidak tercantum |
| BRK-016, BRK-020, BRK-021, BRK-028, BRK-029, BRK-030, BRK-076, BRK-077, BRK-079, BRK-086, BRK-088, BRK-091, BRK-092, BRK-095, BRK-096, BRK-100 | `source_url` Shopee masing-masing produk, dan `description_clean` di file mentah | Halaman Shopee tidak dapat dibaca tanpa JavaScript (pengambilan kosong). `description_clean` hasil salinan Shopee tidak menyebut bahan |
| BRK-001, BRK-003, BRK-004, BRK-022 | `source_url` kosong; `description_clean` di file mentah | `description_clean` tidak menyebut bahan |

Halaman website diperiksa lewat WooCommerce Store API publik (`/wp-json/wc/store/v1/products`), yang memuat teks deskripsi lengkap tiap produk.

**Hasil: tidak ada bahan yang bisa diisi.** Bahan masih kosong untuk 31 produk: BRK-001, BRK-003, BRK-004, BRK-016, BRK-020, BRK-021, BRK-022, BRK-028, BRK-029, BRK-030, BRK-031, BRK-032, BRK-033, BRK-034, BRK-036, BRK-037, BRK-038, BRK-039, BRK-040, BRK-062, BRK-064, BRK-076, BRK-077, BRK-079, BRK-086, BRK-088, BRK-091, BRK-092, BRK-095, BRK-096, BRK-100. Bahan untuk produk ini perlu ditanyakan ke UMKM.

### 14.2 Koleksi Indonesia Fashion Week 2026

Kategori "Indonesia Fashion Week 2026" di website resmi (Store API, diperiksa 2026-12-16) berisi 10 produk. Sembilan ada di katalog: BRK-031, BRK-032, BRK-033, BRK-034, BRK-036, BRK-037, BRK-038, BRK-039, BRK-040. Produk kesepuluh, "Kebaya Janggan Puspa & Sarong Set", tidak termasuk katalog web. Daftar `ifwProductIds` di `shared/catalog.ts` sekarang mengikuti kategori ini, menggantikan daftar pilihan tim sebelumnya yang tidak punya sumber.

### 14.3 Kolom turunan baru

| Kolom | Isi | Sumber |
|---|---|---|
| `display_name` | Nama tampilan berbahasa Indonesia. Untuk 30 produk nama sumbernya berbahasa Inggris atau berupa tumpukan judul Shopee, jadi tim menerjemahkan atau memilih segmen judulnya sendiri (daftar `DISPLAY_NAMES` di `prepare_data.py`). Produk lain memakai segmen pertama `product_name`. `product_name` tetap disimpan apa adanya | Asumsi tim (terjemahan nama sumber, tanpa menambah fakta) |
| `description` | Deskripsi 3 kalimat yang dirangkai oleh aturan tetap dari kolom produk itu sendiri: kategori, `is_set`, `color_detail`, motif yang tertulis di `product_name`, `material`, teknik batik tulis bila tertulis di nama atau bahan, `occasion`, `size_mode`, `size_detail`, `chart_ref` | Ditulis tim, `description_source = "tim"` |
| `image_url` | Sembilan nilai lama menunjuk ke file .jpg atau .png yang tidak ada (BRK-031, 032, 033, 034, 036, 037, 038, 039, 040). Nilainya diganti ke `/images/products/{id}.webp`, file yang memang ada di `public/images/products` | Perbaikan tim |

`description_clean` dari file mentah tetap tidak dipakai karena isinya boilerplate toko (lihat komentar di `prepare_data.py`).

### 14.4 Stok

Stok di seluruh dataset adalah simulasi (`is_stock_dummy = TRUE`), sehingga hampir semua produk tampil "tinggal 1 potong". Tim memilih **menandai** stok sebagai simulasi, bukan mengisi angka stok baru. Website menerima tanda ini sebagai `Product.stockSimulated`. Alasannya: tes API dan POS memakai stok 1 untuk memeriksa bahwa pesanan mengurangi stok sampai habis dan pembatalan mengembalikannya, dan angka stok buatan baru tidak lebih benar daripada angka 1.

### 14.5 Ukuran dan pre-order

`size_mode = request_po` (35 produk) dibawa ke website sebagai `Product.sizeMode = 'request_po'` bersama `sizeChart` dari `chart_ref`, sehingga produk ini tidak lagi tampil sebagai barang "All size" biasa. Sesuai FAQ-024, produk ini dibuat sesuai pesanan dengan ukuran mengikuti size chart. `size_detail` yang memuat ukuran dalam cm dibawa sebagai `Product.sizeDetail`, dan harga varian (BRK-070, BRK-074) sebagai `Product.variants` dan `Product.priceFrom`.

### 14.6 Perawatan

`care_instructions` tetap kosong karena tidak ada sumber perawatan per produk. Website memakai satu teks perawatan untuk semua produk (`careGuide` di `shared/catalog.ts`), dirangkum dari FAQ-018, FAQ-019, dan FAQ-020 (kartu "Cara Perawatan Batik", Capstone Clinic). Sumber itu tidak membedakan perawatan katun, sutra, brokat, atau tenun, jadi tim tidak membuat teks per jenis bahan.
