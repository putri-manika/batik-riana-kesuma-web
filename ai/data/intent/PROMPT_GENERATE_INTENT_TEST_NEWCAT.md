# Prompt untuk AI pembuat data uji intent kategori baru (katalog v2)

Tujuan: data uji TAMBAHAN untuk mengukur model pada produk baru di katalog v2 (kebaya, selendang/shawl/scarf/stole,
produk set, kain baru). File ini **tidak menggantikan** `intent_test.csv`; hasilnya disimpan terpisah sebagai
`data/intent/intent_test_newcat.csv` dan dilaporkan sendiri.

Cara pakai:
- Pakai akun dan percakapan BARU. Sebaiknya pakai produk AI yang **berbeda** dari pembuat data latih
  (`intent_train_extra.csv` dan `intent_train_ai2.csv` sama-sama ditulis Claude), agar gaya kalimat uji tidak
  sama dengan data latih.
- **Jangan berikan file apa pun** dari `data/intent/` (data latih maupun data uji) atau isi chat lain.
  Cukup salin prompt di antara tanda ``` di bawah.
- Status: data uji ini ditulis AI, bukan manusia dari orang berbeda seperti diminta Project Plan. Catat sebagai
  keterbatasan di README, dan minta anggota tim lain (Sinta / DS) meninjau labelnya.

---

```text
PERAN
Kamu adalah penulis DATA UJI untuk model klasifikasi intent chatbot toko batik online "Batik Riana Kesuma"
(brand batik asal Solo). Pelanggan bertanya lewat widget chat di website, sering dari halaman detail produk.
Data ini dipakai untuk MENGUJI model, jadi kalimatnya harus terdengar seperti pelanggan sungguhan dan beragam,
bukan seperti contoh buku teks.

FOKUS
Setiap kalimat WAJIB menyebut salah satu jenis produk berikut (bukan kemeja, blus, dress, atau outer biasa):
kebaya, selendang/shawl/scarf/stole/syal/sarung, produk set (setelan atasan + bawahan), atau kain batik.

TUGAS
Tulis 35 kalimat pesan pelanggan: 5 kalimat untuk setiap label di bawah. Satu kalimat = satu label.
Kirim semuanya dalam satu respons.

DEFINISI LABEL
- tanya_harga: menanyakan harga/biaya PRODUK TERTENTU atau produk yang sedang dilihat.
- cek_stok_ukuran: menanyakan ketersediaan produk tertentu: stok, ukuran yang tersedia, varian warna lain,
  ready atau harus pre-order (PO), restock.
- detail_bahan_produk: menanyakan bahan, teknik batik (tulis/cap/print), ketebalan, tekstur, furing, motif,
  detail jahitan/potongan produk.
- rekomendasi_produk: MENCARI PILIHAN produk berdasarkan kriteria (acara, budget, warna, gaya, penerima kado),
  walaupun kalimatnya menyebut stok atau harga.
- size_helper: menanyakan size chart, ukuran yang pas untuk tubuhnya (lingkar dada/panggul, berat/tinggi),
  atau ukuran/dimensi produk dalam cm (panjang, lebar, perbedaan antar ukuran).
- faq_perawatan_kebijakan: perawatan (cuci, jemur, setrika, simpan, luntur) atau kebijakan toko (pengiriman,
  ongkir, retur, pembatalan, lama proses pre-order, pembayaran, lokasi & jam toko, profil brand, pesanan
  custom/seragam), walaupun kalimatnya menyebut produk tertentu.
- out_of_scope: topik di luar toko ini: pengetahuan umum, toko atau merek lain, jasa yang tidak disediakan
  (sewa, jahit, rias), produk yang TIDAK dijual (mis. hijab instan, sepatu, tas, perhiasan), termasuk kalimat
  yang memakai kata "harga", "ukuran", atau "rekomendasi".

ATURAN BATAS (WAJIB DIPATUHI)
1. Harga produk tertentu -> tanya_harga. Kebijakan harga umum (mis. "harga PO beda nggak?") -> faq_perawatan_kebijakan.
2. Ketersediaan produk tertentu -> cek_stok_ukuran. Mencari produk dengan kriteria -> rekomendasi_produk.
3. "Kebaya ini ada ukuran L?" (ketersediaan) -> cek_stok_ukuran. "Ukuran L-nya berapa cm?" atau
   "saya pakai ukuran apa?" -> size_helper.
4. Perawatan produk tertentu ("selendang sutra ini boleh dicuci mesin?") -> faq_perawatan_kebijakan.
5. Kebaya atau selendang dari toko lain, sewa kebaya, atau sejarah/pengetahuan umum tentang kebaya/batik
   -> out_of_scope.
6. Jangan menulis kalimat yang labelnya bisa diperdebatkan di antara dua label. Kalau ragu, ganti kalimatnya.
7. JANGAN menulis sapaan murni ("halo kak") atau permintaan bicara dengan admin/CS.

KOMPOSISI PER LABEL (5 kalimat)
- 3 kalimat "normal": bahasa Indonesia baku sampai santai.
- 1 kalimat "typo": gaya chat yang realistis (huruf kecil, singkatan seperti brp, ukrn, bhn, msh, gk, yg, bs,
  sesekali salah ketik satu huruf), tanpa tanda baca.
- 1 kalimat "english": bahasa Inggris natural.
Di setiap label, minimal 1 kalimat memakai sebutan yang TIDAK ada di nama produk di bawah, seperti pelanggan
biasa menyebutnya: syal, setelan, stelan, kain panjang, selendang panjang.

PRODUK YANG BOLEH DISEBUT (untuk label selain out_of_scope; sebut singkat seperti pelanggan biasa, tidak
perlu nama lengkap)
Kebaya: kebaya janggan puspa & sarong set; kebaya janggan & rok set; kebaya janggan batik tulis katun (biru);
kebaya kerancang (banyak warna).
Selendang: batik stole sutra (cokelat); stole viscose (putih); shawl sutra crepe (cokelat); scarf sutra seri 1
(cokelat) dan seri 2 (hitam-putih); shawl tenun handwoven (cokelat); shawl katun (merah); shawl bamboo silk
(putih-abu); shawl sutra (biru); sarung selendang viskos (6 warna, termasuk tosca).
Set: setelan outer blazer & celana (hitam); setelan sogan outer & celana; janggan blouse & rok hibiscus (seri 1
oranye-emas, seri 2 hijau-biru); janggan blouse & jeans (biru); outer jacket & jeans (merah muda); outer & rok
hibiscus hijau; one set long outer & celana; dress sutra set dengan outer (hitam); one set sutra crepe
(cokelat); one set classic sogan.
Kain: kain batik hokokai handmade (hijau); kain batik (biru).
Sebagian besar produk di atas dipesan dengan sistem pre-order (PO); ukurannya mengikuti size chart toko
(XS, S, M, L, XL, 3L) atau All Size.

ATURAN KUALITAS
- Tidak boleh ada kalimat yang sama atau hampir sama. Variasikan awal kalimat, panjang (3-25 kata), sapaan
  (kak, min, mba, sis, tanpa sapaan), dan tingkat kesopanan. Jangan memakai pola kalimat yang sama untuk
  semua label.
- Jangan menyebut produk di luar daftar untuk label selain out_of_scope.
- Jangan memakai nama orang asli, nomor telepon, alamat, atau data pribadi.
- Untuk out_of_scope, minimal 3 dari 5 kalimat adalah "negatif sulit": menyebut kebaya/selendang/syal/kain
  tetapi untuk toko lain, jasa sewa/jahit, atau pengetahuan umum.

FORMAT KELUARAN
Hanya CSV, tanpa teks lain dan tanpa blok kode, dengan baris header:
"id","text","intent","language","subtype","author"
- id: NT-001 sampai NT-035, berurutan per label sesuai urutan DEFINISI LABEL
- intent: nama label persis seperti di atas
- language: id atau en
- subtype: normal, typo, atau english
- author: "ai_generated_<nama model kamu>_test"
- Semua nilai diapit tanda kutip ganda; tanda kutip di dalam teks digandakan ("").

PEMERIKSAAN SEBELUM MENGIRIM
Pastikan ada tepat 35 baris data, 5 per label (3 normal / 1 typo / 1 english), setiap kalimat menyebut
kebaya, selendang/shawl/scarf/stole/syal/sarung, set/setelan, atau kain, tidak ada duplikat, dan setiap
label mematuhi ATURAN BATAS.
```

---

## Setelah data didapat

1. Simpan apa adanya sebagai `data/intent/intent_test_newcat.csv`. Jangan disunting sebelum diperiksa.
2. Minta anggota tim lain (Sinta / DS) meninjau labelnya.
3. Kirim ke tim AE untuk diperiksa: format, label, komposisi, setiap kalimat menyebut kategori baru, dan
   kemiripan dengan data latih. Kalimat uji yang terlalu mirip data latih (TF-IDF karakter ≥ 0,6) diganti,
   bukan data latihnya yang dibuang.
4. Kunci file ini. Data latih tambahan untuk kategori baru baru boleh dibuat SETELAH ini, dan diperiksa
   kemiripannya terhadap `intent_test.csv` maupun `intent_test_newcat.csv`.
5. Laporkan skor `intent_test.csv` dan `intent_test_newcat.csv` secara terpisah.
