# Kesesuaian dengan brief

Dokumen ini memetakan setiap butir brief Capstone Clinic (Asah 2026, use case "Digital Storefront & Product Discovery Chatbot" Batik Riana Kesuma) ke fitur, rute atau file, dan statusnya.

Status:

- **Dibangun**: berjalan di prototipe dengan data sungguhan dari sumber publik atau FAQ.
- **Simulasi**: berjalan, tetapi datanya contoh atau uji coba (stok, pesanan, pembayaran).
- **Usulan**: berjalan sebagai usulan tim yang belum berlaku di toko dan perlu persetujuan UMKM.
- **Belum**: tidak dibangun, dengan alasannya.

## Tujuan website

| Butir brief | Fitur | Rute / file | Status |
|-|-|-|-|
| 1. Product Discovery: menemukan produk sesuai kebutuhan, selera, dan budget | Pencarian banyak kata dengan sinonim acara ("kondangan", "kantor") dan kata Inggris; saringan kategori, acara, ukuran, warna, bahan, harga, dan stok dengan jumlah hasil per pilihan; tab koleksi IFW 2026 | `/katalog`, `src/pages/catalog.tsx`, `shared/catalog.ts` (`matchesText`, `filterProducts`) | Dibangun |
| | Rekomendasi chatbot berdasarkan acara dan budget | Panel chat, `ai/app/services/recommender.py`, `shared/assistant.ts` | Dibangun |
| | Produk serupa saat stok habis, "Baru Anda lihat" di beranda, "Lengkapi gaya Anda" di produk dan keranjang | `src/pages/product.tsx`, `src/pages/home.tsx`, `src/lib/commerce.ts` | Dibangun (peta padanan kategori adalah asumsi tim) |
| 2. Purchasing Confidence: harga, ukuran, bahan, dan detail produk yang jelas | Harga, "Mulai Rp" dan harga per pilihan untuk produk bervarian, baris Kategori, Bahan, Ukuran (cm), deskripsi, perawatan | `/produk/:id`, `src/pages/product.tsx` | Dibangun; bahan kosong untuk 31 dari 78 produk dan tampil "Belum tercatat" |
| | "Cek ukuran saya" dari size chart resmi | `src/components/shop/size-check-dialog.tsx`, `shared/size.ts`, `/panduan` | Dibangun (kelonggaran 4 cm adalah asumsi tim) |
| | Produk "Request by PO" tampil sebagai "Dibuat sesuai pesanan (PO)" dengan pilihan ukuran dari size chart dan pesan lewat WhatsApp | `src/pages/product.tsx` | Dibangun |
| | Halaman pengiriman dan pengembalian dari FAQ | `/pengiriman-retur` | Dibangun (ongkir, ambil di showroom, lama dan DP pre-order adalah asumsi tim) |
| 3. Commercial Improvement: hubungan jangka panjang, rekomendasi personal, loyalty | Poin belanja per nomor WhatsApp dengan tingkat Kerabat, Sahabat, Keluarga | `/pesanan`, `/checkout` (layar sukses), `shared/loyalty.ts`, `GET /api/v1/loyalty` | Usulan, dihitung dari pesanan uji coba |
| | Favorit dengan "Kirim daftar ke admin WhatsApp" dan "Coba di showroom" | `/favorit`, `src/lib/wishlist.ts` | Dibangun, disimpan di perangkat |
| | Ringkasan pesanan ke WhatsApp dan cek status pesanan | `/checkout`, `/pesanan`, `GET /api/v1/orders/:id?phone=` | Simulasi (pesanan uji coba) |
| | Kabar koleksi baru lewat WhatsApp | Footer, `src/components/site/site-footer.tsx` | Dibangun (membuka WhatsApp, tidak ada daftar pelanggan yang disimpan) |

## Alur belanja (5 langkah)

| Langkah | Rute / file | Status |
|-|-|-|
| 1. Mengenal brand di landing page | `/`, `src/pages/home.tsx`; cerita brand dari FAQ-001 di `/tentang` | Dibangun |
| 2. Melihat katalog, mencari, atau menyaring | `/katalog` | Dibangun |
| 3. Membuka detail produk | `/produk/:id` | Dibangun |
| 4. Menambah ke keranjang | `/keranjang`, keranjang disimpan di perangkat | Dibangun |
| 5. Menyelesaikan checkout dummy | `/checkout`, `POST /api/v1/orders` | Simulasi: tidak ada pembayaran, formulir diberi tanda "Checkout uji coba" |

Alur ini diuji otomatis di browser pada lebar 390 px dan 1280 px (`e2e/flows.test.mjs`).

## Kriteria penerimaan

| Butir brief | Bukti | Status |
|-|-|-|
| Pelanggan bisa dari katalog sampai checkout simulasi dengan nyaman di ponsel dan desktop | `e2e/flows.test.mjs` (390 px dan 1280 px, tanpa overflow horizontal dan tanpa error konsol); kontrol 48 px pada layar sentuh (`src/brand.css`) | Dibangun |
| Website menampilkan usulan KV yang sesuai target pelanggan | [KV.md](KV.md), `src/brand.css`, file Figma | Dibangun; frame KV dan frame ponsel di Figma belum ada |
| Chatbot menjawab dari katalog dan FAQ | `ai/`, `shared/assistant.ts`, [laporan evaluasi](../ai/reports/chatbot_eval.md) | Dibangun |

## Informasi produk

Jumlah dari `shared/data/catalog.json` (78 produk).

| Kolom | Isi | Status |
|-|-|-|
| Kategori | 78 dari 78 | Dibangun |
| Bahan | 47 dari 78. Untuk 31 produk sumber publik tidak menyebut bahan (daftar ID di `ai/data/raw/catalog_clean_v3_audit.md` bagian 14.1) | Belum lengkap, perlu data UMKM |
| Warna | 78 dari 78 | Dibangun |
| Ukuran | 78 dari 78 (`sizeMode`: stok per ukuran, All size dan kain, atau PO); ukuran cm bila sumber menyebutnya | Dibangun |
| Perawatan | Satu teks untuk semua produk dari FAQ-018 sampai FAQ-020 | Dibangun; perawatan per jenis bahan perlu data UMKM |
| Rapi dan konsisten | Nama tampilan berbahasa Indonesia (30 diterjemahkan tim), foto .webp untuk setiap produk, deskripsi 3 kalimat yang ditulis tim dari kolom produk itu sendiri | Dibangun |
| Katalog dan FAQ saling konsisten | `tests/data-sync.test.ts` (salinan katalog web dan AI sama persis), `tests/assistant.test.ts` (jawaban template sama dengan FAQ) | Dibangun |

## Chatbot

| Butir brief | Fitur | Status |
|-|-|-|
| Menjawab dari katalog dan FAQ yang disiapkan tim | Model intent, lalu jawaban dari katalog, size chart, atau FAQ; Gemini hanya merapikan bahasa dan dicek guardrail angka | Dibangun |
| Mengaku bila informasi belum ada, tidak mengarang | Topik yang tidak ada di FAQ dijawab "Mohon maaf, informasi tersebut belum tersedia..." dengan tombol Hubungi admin; harga yang tidak ada di katalog diganti jawaban template (`server/src/ai.ts`) | Dibangun; evaluasi 70 pertanyaan: hallucination rate 0,0 |
| Dokumentasi dan panduan penggunaan | [PANDUAN.md](PANDUAN.md) bagian asisten, [ai/README.md](../ai/README.md) | Dibangun |
| Tetap menjawab bila layanan AI mati | Jawaban template dari `shared/assistant.ts` di API dan di browser | Dibangun |

## Data

| Butir brief | Keterangan | Status |
|-|-|-|
| Data dummy atau data publik | Katalog dari halaman publik Shopee resmi dan batikrianakesuma.com, dikumpulkan 30 November sampai 14 Desember 2026; stok, pesanan, dan poin adalah simulasi | Dibangun |
| Sumber, hak penggunaan, dan batasan data didokumentasikan | [SERAH-TERIMA.md](SERAH-TERIMA.md) bagian "Data, hak penggunaan, dan batasan" | Dibangun |
| Asumsi didokumentasikan | Bagian "Team assumptions" di [ARCHITECTURE.md](ARCHITECTURE.md); baris FAQ `source_type = asumsi_tim` | Dibangun |
| Checkout hanya simulasi | Tidak ada pembayaran, pesanan berstatus `test` | Simulasi |
| Tanpa integrasi dengan sistem internal | Tidak ada sinkronisasi stok atau pesanan dengan toko. Kasir `/pos` adalah prototipe terpisah yang memakai database yang sama, bukan integrasi | Sesuai brief |

## IP, serah terima, dan demo

| Butir brief | Dokumen | Status |
|-|-|-|
| Kode, desain, dan dokumen milik tim; data, logo, brand, dan foto milik UMKM | [SERAH-TERIMA.md](SERAH-TERIMA.md) | Dibangun; izin aset masih menunggu |
| Kesepakatan akses, serah terima, dan kelanjutan | [SERAH-TERIMA.md](SERAH-TERIMA.md) | Dibangun, perlu disepakati dengan UMKM |
| Demo alur utama ke UMKM | [DEMO.md](DEMO.md) | Dibangun |

## Yang belum dikerjakan

| Butir | Alasan |
|-|-|
| Website Batik Tjah Ayoe | Use case yang diambil tim adalah Batik Riana Kesuma. Lihat bagian Scope di [README](../README.md) |
| Bahan untuk 31 produk dan perawatan per jenis bahan | Sumber publik tidak menyebutnya; perlu data dari UMKM |
| Pembayaran, ongkir kurir, dan stok sungguhan | Di luar batas brief (checkout simulasi, tanpa integrasi sistem internal) |
| Uji dengan pengguna usia 35 sampai 70 tahun | Belum dijalankan |
| Waktu muat di ponsel lambat | Skor performa Lighthouse 73 sampai 82 karena halaman dirender di browser; hasilnya di [TESTING.md](TESTING.md) |
| Frame KV dan frame ponsel di Figma | Belum dibuat |

## Project Brief

Ringkasan ini menjadi dasar Project Brief yang dikumpulkan 20 Desember 2026.

### Masalah

Batik Riana Kesuma sudah punya website dengan katalog dan belanja dasar, tetapi alur dari memilih produk sampai checkout belum nyaman di ponsel, dan informasi produk (harga, ukuran, bahan, perawatan) belum cukup jelas untuk memutuskan beli. Pertanyaan dasar dijawab manual lewat WhatsApp dan Instagram. Dari transkrip otomatis clinic, sekitar 85 sampai 90% pendapatan datang dari toko offline; angka ini perlu dikonfirmasi ke UMKM.

### Target pengguna

Perempuan dewasa usia 35 sampai 70 tahun, segmen menengah ke atas, yang mencari batik formal atau premium (dari brief clinic).

### Solusi

1. Website responsif dengan alur landing, katalog, detail produk, keranjang, dan checkout simulasi, dibangun dengan design system Glaze dan usulan KV di [KV.md](KV.md).
2. Informasi produk yang seragam: kategori, bahan bila ada sumbernya, warna, ukuran dengan size chart resmi, perawatan dari FAQ, dan deskripsi yang ditulis tim.
3. Chatbot yang menjawab dari katalog dan FAQ, mengaku bila informasi belum ada, dan mengarahkan ke admin WhatsApp.
4. Fitur hubungan pelanggan sebagai usulan: poin belanja, favorit, cek pesanan, dan ringkasan pesanan ke WhatsApp.

### Ruang lingkup

Hanya Batik Riana Kesuma. Checkout tanpa pembayaran, stok simulasi, tanpa integrasi dengan sistem toko. Bahasa Indonesia sebagai bahasa utama, dengan tombol bahasa Inggris untuk antarmuka.

### Asumsi tim

Daftar lengkap ada di bagian "Team assumptions" di [ARCHITECTURE.md](ARCHITECTURE.md). Yang paling penting dikonfirmasi ke UMKM: ongkir Rp 25.000 dengan gratis ongkir mulai Rp 1.000.000 (FAQ-026), ambil di showroom Bintaro atau Solo (FAQ-027), pembayaran uji coba transfer dan COD (FAQ-028), pre-order 14 sampai 21 hari kerja dengan DP 50% (FAQ-029), aturan poin, dan stok simulasi.

### Hasil

| Ukuran | Hasil | Sumber |
|-|-|-|
| Produk di katalog | 78, semuanya punya foto, kategori, warna, ukuran, dan perawatan; 47 punya bahan | `shared/data/catalog.json` |
| FAQ | 29 entri, 27 siap jawab, 6 di antaranya asumsi tim (FAQ-013, 014, 026 sampai 029) | `ai/data/raw/faq_brk.csv` |
| Evaluasi jawaban chatbot (70 pertanyaan, jalur template tanpa Gemini) | akurasi 1,0; grounded 1,0; hallucination 0,0; ketepatan penolakan 1,0; penolakan keliru 0,0. Angka ini optimistis karena kegagalan dari set yang sama sudah diperbaiki | [ai/reports/chatbot_eval.md](../ai/reports/chatbot_eval.md) |
| Model intent (105 kalimat uji) | macro-F1 0,856, akurasi 0,857 | [ai/README.md](../ai/README.md) bagian 5 |
| Routing pipeline (105 kalimat uji, ambang 0,5) | 82,9% ke alur yang benar, 10,5% diminta klarifikasi, 6,7% salah alur | [ai/README.md](../ai/README.md) bagian 6.2 |
| Retrieval FAQ (105 kueri) | Hit@1 0,638, Hit@3 0,838 | [ai/README.md](../ai/README.md) bagian 6.4 |
| Tes layanan AI | 372 lulus, 4 xfail (batas pencarian FAQ yang terdokumentasi) | [ai/reports/test_results.txt](../ai/reports/test_results.txt) |
| Tes web, API, dan browser | Lihat bagian "Hasil terakhir" | [TESTING.md](TESTING.md) |
