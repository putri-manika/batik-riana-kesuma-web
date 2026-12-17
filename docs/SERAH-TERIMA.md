# Rencana serah terima

Dokumen ini untuk tim capstone dan UMKM Batik Riana Kesuma. Isinya: aset apa saja yang ada, siapa yang memegangnya sekarang, apa yang diserahkan, siapa boleh mengakses dan mengubah, dan apa yang terjadi setelah capstone selesai. Bagian yang ditandai **usulan** perlu disepakati dengan UMKM saat demo.

## Aset

| Aset | Alamat | Pemegang sekarang | Diserahkan | Cara memindahkan | Variabel yang perlu diisi |
|-|-|-|-|-|-|
| Repositori kode | github.com/putri-manika/batik-riana-kesuma-web | akun tim (GitHub) | Seluruh kode, data olahan, dan dokumen | Transfer repositori ke akun UMKM, atau UMKM diberi salinan (fork atau unduhan ZIP) | Tidak ada; rahasia tidak disimpan di repositori |
| Website dan API | batik-riana-kesuma.netlify.app (Netlify) | akun tim (Netlify) | Konfigurasi deploy (`netlify.toml`) | Buat situs baru di akun Netlify UMKM dari repositori, isi variabel, lalu deploy ([DEPLOY.md](DEPLOY.md)) | `DATABASE_URL`, `AI_SERVICE_URL`, `AI_SERVICE_TOKEN`, `AI_TIMEOUT_MS` (opsional), `VITE_ADMIN_WA`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `POS_DEMO_MODE` |
| Database | Neon, proyek `batik-riana-kesuma`, database `batik` | akun tim (Neon) | Skema dan data katalog | Buat database PostgreSQL di akun UMKM, lalu jalankan `npm --prefix server run db:setup` dengan `DATABASE_URL` baru. Pesanan dan chat uji coba tidak ikut dipindah | `DATABASE_URL` |
| Layanan chatbot | Railway, proyek `steadfast-alignment`, layanan `batik-riana-ai` | akun tim (Railway) | Kode `ai/` dan `ai/Dockerfile` | Deploy ulang `ai/` di akun Railway atau hosting Docker lain milik UMKM | `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`, `LLM_TIMEOUT_S`, `ADMIN_WHATSAPP_TEST_NUMBER`, `AI_SERVICE_TOKEN` |
| API key Gemini | Hanya tersimpan sebagai variabel di Railway | akun tim (Google) | Tidak diserahkan | UMKM membuat API key sendiri di Google AI Studio dan mengisinya ke `LLM_API_KEY`. Key milik tim dicabut setelah serah terima | `LLM_API_KEY` |
| Desain | [Figma: Batik Riana Kesuma - Asah Capstone](https://www.figma.com/design/tVhUhysNuLk4298juTd2YQ/Batik-Riana-Kesuma---Asah-Capstone) | akun tim (Figma) | File desain | Bagikan sebagai editor ke akun UMKM, atau salin file ke akun UMKM | - |
| Data mentah katalog dan FAQ | Folder Drive "Data Capstone", salinannya di `ai/data/raw/` | akun tim (Google Drive) | Salinan di repositori | Sudah ikut di repositori | - |
| Foto produk dan kampanye | `public/images/`, sumber dari Drive tim | milik UMKM | Dikembalikan, bukan diserahkan | Lihat "Aset dan izin" | - |

`AI_SERVICE_TOKEN` harus bernilai sama di Netlify dan Railway. `VITE_ADMIN_WA` dibaca saat build, jadi situs harus di-deploy ulang setelah nomornya diganti. Tanpa `VITE_ADMIN_WA` dan `ADMIN_WHATSAPP_TEST_NUMBER`, tombol WhatsApp memakai nomor palsu `6280000000000`.

## Akses dan izin (usulan)

| Siapa | Boleh mengakses | Boleh memakai | Boleh mengubah |
|-|-|-|-|
| Tim capstone | Semua aset sampai serah terima selesai | Kode, desain, dan dokumen untuk portofolio dan penilaian capstone | Kode, desain, dan dokumen |
| UMKM Batik Riana Kesuma | Website, repositori (baca), Figma, dan dokumen | Prototipe untuk menilai kebutuhan bisnis dan sebagai dasar website resmi | Data produk, FAQ, nomor WhatsApp, dan foto; perubahan kode lewat kesepakatan dengan tim atau pengembang pilihan UMKM |
| Dicoding (penilai) | Website, repositori, dokumen | Untuk penilaian capstone | Tidak |
| Pengunjung umum | Website | Mencoba prototipe | Tidak |

Sesuai brief clinic, kode, desain, dan dokumen dibuat dan dimiliki tim. Data UMKM, logo, nama brand, dan foto tetap milik UMKM dan hanya dipakai dengan izin.

Rahasia (`DATABASE_URL`, `LLM_API_KEY`, `AI_SERVICE_TOKEN`, `BETTER_AUTH_SECRET`) hanya dipegang pemilik akun layanan dan tidak pernah ditulis di repositori atau chat.

## Setelah capstone

Semua layanan memakai paket gratis. Batas pastinya dapat berubah, jadi periksa di dashboard masing-masing:

- **Railway**: kredit pemakaian bulanan kecil; layanan tidur saat sepi. Bila kredit habis, chatbot berhenti dan website menjawab dari template.
- **Neon**: database berhenti saat sepi dan bangun lagi saat dipanggil, dengan jeda di permintaan pertama.
- **Netlify**: batas bulanan untuk build dan pemanggilan fungsi.
- **Gemini**: batas permintaan per menit dan per hari. Bila habis, chatbot menjawab dari template.

Pilihan setelah capstone (**usulan**, diputuskan bersama UMKM):

1. **Dibiarkan berjalan** sampai tanggal yang disepakati, dengan stok dan pesanan tetap simulasi.
2. **Diserahkan** ke akun UMKM sesuai tabel aset di atas.
3. **Dimatikan**: hapus situs Netlify, proyek Neon (termasuk pesanan dan chat uji coba), dan layanan Railway; cabut API key Gemini; repositori dijadikan arsip.

Apa pun pilihannya, pesanan uji coba dan pertanyaan chat di database dihapus setelah demo, seperti tertulis di halaman Privasi.

## Aset dan izin

Status izin semua aset UMKM masih **menunggu**. Dataset menandai setiap foto produk `izin_diminta_via_dicoding`, artinya izin diminta lewat Dicoding dan belum ada konfirmasi tertulis di repositori.

| Aset | File | Sumber | Status izin |
|-|-|-|-|
| Logo dan logo wordmark | `src/assets/logo.webp`, `src/assets/logo-wordmark.webp` | Logo Batik Riana Kesuma; asal file belum tercatat di repositori | Menunggu |
| Nama brand | Seluruh website | Batik Riana Kesuma | Menunggu |
| Foto produk (78) | `public/images/products/BRK-xxx.webp` | Foto toko dari Drive tim, asalnya Shopee resmi dan batikrianakesuma.com | Menunggu (`izin_diminta_via_dicoding`) |
| Foto runway IFW 2026 | `public/images/campaign/runway-1.webp`, `runway-2.webp` | Drive tim; asal foto belum tercatat | Menunggu |
| Foto model | `public/images/campaign/spotlight-1.webp`, `spotlight-2.webp` | Drive tim; asal foto belum tercatat | Menunggu |
| Ikon kategori | `public/images/categories/*.webp` | Potongan dari foto busana; asal belum tercatat | Menunggu |
| Gambar `cap-brass.webp` | `public/images/campaign/cap-brass.webp` | Asal belum tercatat; tidak dipakai di halaman mana pun | Belum diminta |
| Gambar pratinjau tautan | `public/og-image.jpg` | Dibuat tim dari logo dan dua foto runway | Menunggu |
| Ikon situs | `public/favicon.svg`, `public/icon-*.png` | Dibuat tim | Milik tim |

Tim perlu mengisi asal setiap foto yang belum tercatat, tanggal permintaan izin, dan siapa yang menyetujui, lalu memperbarui tabel ini.

Bila izin tidak diberikan:

1. Ganti foto produk dengan gambar motif (website sudah menampilkan gambar motif bila file foto tidak ada), dan hapus foto kampanye beserta bagiannya dari beranda.
2. Ganti logo dengan nama brand dalam huruf biasa, atau dengan nama netral bila nama brand juga tidak diizinkan.
3. Pasang `noindex` dan batasi akses situs untuk penilaian saja.

## Data, hak penggunaan, dan batasan

### Sumber

| Data | Sumber | Tanggal dikumpulkan |
|-|-|-|
| Katalog (78 produk di website dari 100 baris dataset) | Halaman publik toko Shopee resmi Batik Riana Kesuma (56 produk) dan batikrianakesuma.com (22 produk), dikumpulkan tim Data Science | 30 November sampai 14 Desember 2026 |
| Harga varian (BRK-070, BRK-074) | WooCommerce Store API publik batikrianakesuma.com | Diverifikasi 15 Desember 2026 |
| Pemeriksaan bahan dan koleksi IFW 2026 | batikrianakesuma.com (Store API) | 16 Desember 2026 |
| Size chart dan panduan perawatan | Materi Capstone Clinic | 4 November 2026 |
| FAQ (29 entri) | Deskripsi Shopee resmi, materi clinic, catatan pertemuan dengan UMKM, size chart, dan asumsi tim; sumber tiap entri di kolom `source_type` dan `source_detail` | 5 dan 16 Desember 2026 |

Rincian keputusan data ada di `ai/data/raw/catalog_clean_v3_audit.md` dan [ai/README.md](../ai/README.md) bagian 12.

### Hak penggunaan

- Data dipakai hanya untuk prototipe dan demo capstone Asah 2026.
- Data, nama, logo, dan foto tetap milik UMKM. Tim tidak menjual, membagikan, atau memakai data ini di luar capstone.
- Tidak ada data pelanggan, transaksi, atau stok asli dari UMKM.
- Harga diambil dari Shopee resmi dan dapat berbeda dengan harga di toko (FAQ-013).

### Kekurangan data

- Bahan kosong untuk 31 dari 78 produk karena sumber publik tidak menyebutnya. Daftar ID ada di `ai/data/raw/catalog_clean_v3_audit.md` bagian 14.1.
- Perawatan hanya satu teks umum (FAQ-018 sampai FAQ-020) untuk semua produk; belum ada perawatan per jenis bahan.
- FAQ-003 (istilah teknik batik) dan FAQ-004 (pameran luar negeri) masih `perlu_konfirmasi` dan tidak dipakai chatbot.
- Jam buka dan alamat lengkap showroom belum ada (FAQ-005).
- 22 produk dengan harga contoh tidak ditampilkan.

### Bagian sintetis

| Bagian | Keterangan |
|-|-|
| Stok | Semua 78 produk memakai stok simulasi (`is_stock_dummy`) |
| Pesanan | Pesanan dari checkout berstatus `test`, tanpa pembayaran |
| Poin belanja | Aturan poin dan nama tingkat adalah usulan tim (`shared/loyalty.ts`) |
| Kebijakan toko | Ongkir, ambil di showroom, pembayaran uji coba, lama dan DP pre-order: FAQ-026 sampai FAQ-029, `source_type = asumsi_tim` |
| Deskripsi produk | Ditulis tim dari kolom produk itu sendiri (`description_source = "tim"`) |
| Nama tampilan | 30 nama diterjemahkan atau dipilih tim (`display_name`) |
| Data latih chatbot | Kalimat ditulis tim dan model AI (Claude, Gemini), bukan pesan pelanggan asli |
| Transaksi kasir `/pos` | Data demo bila `POS_DEMO_MODE=1` |

Daftar lengkap asumsi ada di [ARCHITECTURE.md](ARCHITECTURE.md), bagian "Team assumptions".
