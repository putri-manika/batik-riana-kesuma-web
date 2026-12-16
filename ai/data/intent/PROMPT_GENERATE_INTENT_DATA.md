# Prompt untuk AI pembuat data latih intent

Cara pakai:
- Buka percakapan BARU di AI lain, lalu salin prompt di bawah.
- **Jangan berikan `intent_test.csv`** ke AI itu, termasuk potongannya, agar data uji tetap independen.
- Simpan hasilnya sebagai `data/intent/intent_train_ai2.csv`. Sebelum dipakai, cek duplikat dan kemiripannya
  terhadap data uji (lihat bagian akhir).

---

```text
PERAN
Kamu adalah penulis data latih untuk model klasifikasi intent chatbot toko batik online "Batik Riana Kesuma"
(brand batik asal Solo). Pelanggan bertanya lewat widget chat di website. Mereka sering bertanya dari halaman
detail produk, sehingga banyak pertanyaan TIDAK menyebut nama produk ("ini", "yang ini", "model ini").

TUGAS
Tulis kalimat pertanyaan/pesan pelanggan yang realistis untuk 7 label di bawah. Satu kalimat = satu label.
Kerjakan SATU LABEL per respons, 40 kalimat per label, lalu tunggu saya mengetik "lanjut".
Urutan label: tanya_harga, cek_stok_ukuran, detail_bahan_produk, rekomendasi_produk, size_helper,
faq_perawatan_kebijakan, out_of_scope.

DEFINISI LABEL
- tanya_harga: menanyakan harga/biaya PRODUK TERTENTU atau produk yang sedang dilihat.
- cek_stok_ukuran: menanyakan ketersediaan produk tertentu: stok, ukuran yang tersedia, varian warna lain,
  ready atau pre-order, restock.
- detail_bahan_produk: menanyakan bahan, teknik batik (tulis/cap/print), ketebalan, furing, kerah, kancing,
  detail jahitan/potongan produk.
- rekomendasi_produk: MENCARI PILIHAN produk berdasarkan kriteria (acara, budget, warna, gaya, penerima kado),
  walaupun kalimatnya menyebut stok atau harga.
- size_helper: menanyakan size chart, ukuran yang pas untuk tubuhnya (lingkar dada/panggul, berat/tinggi),
  atau ukuran pakaian dalam cm (panjang baju, lebar bahu, perbedaan antar ukuran).
- faq_perawatan_kebijakan: perawatan batik (cuci, jemur, setrika, simpan, luntur) atau kebijakan toko
  (pengiriman, ongkir, retur, pembatalan, proses pre-order, pembayaran/COD, lokasi & jam toko, media sosial,
  profil brand, pesanan seragam/custom, harga website vs toko secara umum).
- out_of_scope: topik di luar toko: pengetahuan umum, cuaca, resep, coding, berita, toko lain, produk yang
  TIDAK dijual (sepatu, tas, HP, emas), termasuk kalimat yang memakai kata "harga", "ukuran", atau
  "rekomendasi" untuk barang di luar batik.

ATURAN BATAS (WAJIB DIPATUHI)
1. Harga produk tertentu -> tanya_harga. Kebijakan harga umum (harga PO, website vs toko) -> faq_perawatan_kebijakan.
2. Ketersediaan produk tertentu -> cek_stok_ukuran. Mencari produk dengan kriteria -> rekomendasi_produk.
3. "Ukuran L ada?" (ketersediaan) -> cek_stok_ukuran. "Ukuran L berapa cm?" / "saya pakai ukuran apa?" -> size_helper.
4. Untuk kalimat pendek/ambigu, beri label intent yang PALING MUNGKIN bila pelanggan sedang membuka halaman
   detail sebuah produk.
5. JANGAN menulis sapaan murni ("halo kak") atau permintaan bicara dengan admin; keduanya bukan bagian dataset ini.

KOMPOSISI PER LABEL (40 kalimat)
- 14 kalimat "typo": gaya chat Indonesia yang realistis, huruf kecil semua, singkatan dan huruf vokal hilang
  (brp, ukrn, bhn, msh, udh, gk/ga, yg, sy, bs, dmn, gmn), sesekali salah ketik satu huruf, huruf berulang
  (berapaa), tanpa tanda baca. Variasikan jenis typo-nya, jangan pola yang sama terus.
- 10 kalimat "ambiguous": pendek (1-6 kata) dan bergantung pada konteks halaman produk, tanpa nama produk.
  Variasikan bentuknya: kata tanya saja, potongan frasa, pertanyaan lanjutan ("kalau yang hijau?").
- 6 kalimat "english": bahasa Inggris natural, campuran formal dan santai.
- 10 kalimat "normal": bahasa Indonesia baku sampai santai. Separuh menyebut produk dengan cara pelanggan
  menyebutnya (singkat, tidak lengkap), separuhnya tanpa nama produk.

PRODUK YANG BOLEH DISEBUT (untuk label selain out_of_scope; sebut dengan nama singkat seperti pelanggan biasa)
Kemeja wanita stripe encim aplikasi (hijau); blus kemeja kerja wanita katun (merah-biru); kemeja aplikasi
(hitam-putih); kemeja stripe aplikasi (abu-abu); kemeja pria formal katun (hitam-emas); kemeja pria lengan
pendek (biru-emas); kemeja pria batik tulis sogan (hitam); kemeja pria lengan pendek katun (merah); kemeja
pria motif parang (putih-emas); kemeja pria lengan panjang katun (hitam-biru); kain batik tulis cokelat motif
merah; kain batik tulis cokelat motif putih; kain batik tulis motif truntum gurdo; bahan batik katun paris
halus (oranye-cokelat); kain batik tulis sarimbit motif wahyu tumurun; tunik payet (abu-abu); dress sutra motif
batik (kuning-putih); kaftan brokat (banyak warna); dress batik tulis sutra (hitam-perak); tunik polos (merah);
outer batik indigo (biru); outer batik kombinasi stripe (cokelat/putih); outer brokat (hitam); outer batik
sutra (hijau); outer panjang (cokelat); blus kerja batik tulis kombinasi polos (hitam); blus kerja batik tulis
(oranye); blus encim (merah); blus aplikasi (putih); blus opnesel (hijau muda/merah muda/kuning emas).
Ukuran yang ada di toko: XS, S, M, L, XL, 3L (wanita); S sampai 5L (pria); All Size; kain 200 x 105 cm.

ATURAN KUALITAS
- Tidak boleh ada kalimat yang sama atau hampir sama (hanya beda satu-dua kata). Variasikan awal kalimat,
  panjang (1-25 kata), sapaan (kak, min, mba, sis, tanpa sapaan), dan tingkat kesopanan.
- Jangan menyebut produk di luar daftar untuk label selain out_of_scope.
- Jangan memakai nama orang asli, nomor telepon, alamat, atau data pribadi.
- Jangan menyalin contoh di prompt ini.
- Untuk out_of_scope, minimal 12 dari 40 kalimat adalah "negatif sulit": mirip topik belanja/harga/ukuran
  tetapi bukan untuk produk toko ini (contoh: harga emas, ukuran sepatu, rekomendasi laptop, toko batik lain).

FORMAT KELUARAN
Hanya CSV, tanpa teks lain dan tanpa blok kode. Baris header HANYA pada respons pertama:
"id","text","intent","language","subtype","author"
- id: AG-001, AG-002, ... (berlanjut antar respons, tidak diulang dari 001)
- intent: nama label persis seperti di atas
- language: id atau en
- subtype: normal, typo, ambiguous, atau english
- author: "ai_generated_<nama model kamu>"
- Semua nilai diapit tanda kutip ganda; tanda kutip di dalam teks digandakan ("").

PEMERIKSAAN SEBELUM MENGIRIM
Pastikan setiap respons berisi tepat 40 baris untuk satu label, dengan komposisi 14 typo / 10 ambiguous /
6 english / 10 normal, tanpa duplikat, dan setiap label mematuhi ATURAN BATAS.
```

---

## Setelah data didapat

1. Simpan sebagai `data/intent/intent_train_ai2.csv`.
2. Kirim ke Claude/tim AE untuk diperiksa: duplikat, label di luar 7 label, dan kemiripan dengan data uji.
   Kalimat yang terlalu mirip data uji dibuang.
3. Latih ulang:

```bash
python scripts/train_intent.py --train data/intent/intent_train.csv data/intent/intent_train_extra.csv data/intent/intent_train_ai2.csv --test data/intent/intent_test.csv --label-col intent --group-col subtype
```

## Catatan untuk data uji baru (opsional)

Data uji sebaiknya ditulis manusia. Jika terpaksa memakai AI, gunakan AI/percakapan BERBEDA dari pembuat data
latih, jangan tunjukkan data latih apa pun, pakai prompt yang sama dengan id `AT-` dan 10 kalimat per label,
lalu minta anggota tim lain meninjau labelnya.
