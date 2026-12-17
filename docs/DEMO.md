# Panduan demo

Untuk demo alur utama ke UMKM (24 sampai 31 Desember 2026), sekitar 10 menit. Semua pesanan adalah uji coba.

## Sehari sebelum demo

1. Perubahan terakhir sudah di-deploy dan tes lulus ([TESTING.md](TESTING.md)).
2. Nomor WhatsApp admin sudah diisi: `VITE_ADMIN_WA` di Netlify dan `ADMIN_WHATSAPP_TEST_NUMBER` di Railway. Tanpa itu, tombol WhatsApp membuka nomor palsu `6280000000000`. `VITE_ADMIN_WA` dibaca saat build, jadi deploy ulang setelah mengisinya.
3. Kredit bulanan Railway masih ada (dashboard Railway, menu Usage).
4. Stok dan katalog kembali ke awal. Perintah ini mengisi ulang produk dan stok di database yang dituju:

   ```bash
   DATABASE_URL=<Neon connection string> npm --prefix server run db:setup
   ```

5. Pesanan uji coba dan chat lama sudah dibersihkan bila perlu. Jalankan di SQL Editor Neon. Data yang dihapus tidak bisa dikembalikan, dan transaksi kasir (`status = 'paid'`) tidak ikut terhapus:

   ```sql
   DELETE FROM orders WHERE status = 'test';
   DELETE FROM chat_messages;
   ```

6. Seluruh alur di bawah sudah dicoba sekali di ponsel dan laptop yang akan dipakai.

## 10 menit sebelum demo

1. Buka https://batik-riana-ai-production.up.railway.app/health. Layanan tidur saat sepi, jadi panggilan pertama bisa lama. `llm_enabled` harus `true`.
2. Buka https://batik-riana-kesuma.netlify.app/api/v1/health. `database` dan `aiService` harus `up`.
3. Kirim satu pertanyaan ke asisten sampai jawabannya tidak memakai catatan template.
4. Pakai jendela browser baru, supaya keranjang, favorit, dan percakapan lama tidak muncul.

## Alur 10 menit

| Menit | Yang ditunjukkan | Yang disampaikan |
|-|-|-|
| 0 sampai 1 | Beranda di ponsel | Pelanggan langsung bisa mencari atau memilih kategori |
| 1 sampai 3 | Katalog: ketik "kemeja pria kondangan", lalu saring ukuran M dan budget | Angka di tiap pilihan menunjukkan sisa produk; "kondangan" dikenali sebagai acara formal |
| 3 sampai 4 | `/produk/BRK-021`: harga, stok tiap ukuran, "Cek ukuran saya" dengan lingkar dada 92 cm (hasilnya S), perawatan | Ukuran mengikuti size chart resmi. Stok adalah simulasi. Bahan produk ini "Belum tercatat" karena sumber publik tidak menyebutnya |
| 4 sampai 5 | `/produk/BRK-001`: produk PO, pilih ukuran, "Pesan lewat WhatsApp" | 35 dari 78 produk dibuat sesuai pesanan; pesannya sudah terisi |
| 5 sampai 7 | Asisten, dengan pertanyaan di bawah | Jawaban hanya dari katalog dan FAQ, dan asisten mengaku bila tidak tahu |
| 7 sampai 9 | Tambah BRK-021 ukuran S, keranjang, checkout ambil di showroom Bintaro, "Kirim ringkasan ke WhatsApp" | Checkout tanpa akun dan tanpa pembayaran; isi dengan data contoh |
| 9 sampai 10 | `/pesanan` dengan nomor pesanan dan nomor WhatsApp tadi, lalu poin belanja | Program poin adalah usulan tim untuk mengajak pelanggan toko kembali, belum berlaku |

## Pertanyaan chatbot yang sudah dicoba

Jawaban di bawah berasal dari jalur template pada 17 Desember 2026. Dengan Gemini aktif, kalimatnya bisa berbeda.

| Pertanyaan | Isi jawaban |
|-|-|
| cari batik buat kondangan budget 1,5 juta | Tiga kemeja formal di bawah Rp 1.500.000 dengan ukuran yang tersedia |
| lingkar dada saya 92 cm ukuran apa? (dari halaman BRK-021) | Ukuran S, stok masih ada |
| cara mencuci batik? | Panduan perawatan dari FAQ |
| bisa retur? | Hanya bila produk tidak sesuai deskripsi, dengan video unboxing |
| showroom buka jam berapa? | Informasi belum tersedia, hubungi admin |
| BRK-999 harganya berapa? | Kode tidak ada di katalog |
| siapa presiden indonesia? | Hanya menjawab soal toko |
| mau ngomong sama admin | Tombol "Hubungi admin" ke WhatsApp |

Daftar lengkap 70 pertanyaan ada di `ai/data/eval/chatbot_questions.csv`, hasilnya di [laporan evaluasi](../ai/reports/chatbot_eval.md).

## Bila ada gangguan

| Gejala | Yang terjadi | Tindakan |
|-|-|-|
| Jawaban chat memakai catatan template | Layanan AI tidur, lambat, atau kuota habis | Lanjutkan demo, jawaban tetap dari katalog dan FAQ. Tekan "Tanya lagi" setelah beberapa detik |
| "Server katalog belum terhubung" | API atau database mati | Katalog, chat, dan checkout tetap bisa dicoba dari data di browser |
| Internet tempat demo mati | Situs tidak bisa dibuka | Jalankan lokal sebelum berangkat: `npm run dev:api` dan `npm run dev` |
| Stok habis saat checkout | Stok simulasi hanya beberapa potong | Pilih ukuran lain, atau isi ulang dengan `db:setup` |

## Memeriksa chatbot setelah demo

```sql
SELECT source, reason, COUNT(*) FROM chat_messages GROUP BY 1, 2 ORDER BY 3 DESC;

SELECT created_at, message, reply, reason FROM chat_messages
WHERE source = 'fallback' ORDER BY created_at DESC LIMIT 20;
```

`reason` menjelaskan kenapa template dipakai: `timeout`, `unreachable`, `error`, `unverified`, atau `not_configured` (lihat [API.md](API.md)). Log fungsi API ada di dashboard Netlify, menu Logs, Functions, `api`.

## Pertanyaan untuk UMKM

- Bahan untuk 31 produk yang belum tercatat, dan perawatan per jenis bahan.
- Ongkir, ambil di showroom, cara bayar, serta lama dan DP pre-order (FAQ-026 sampai FAQ-029).
- Jam buka dan alamat lengkap showroom.
- Program poin: apakah aturan dan nama tingkatnya cocok.
- Izin memakai logo, nama brand, dan foto ([SERAH-TERIMA.md](SERAH-TERIMA.md)).
- Nomor WhatsApp yang akan menerima pesan pelanggan.
