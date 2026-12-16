# Prompt untuk AI pembuat data latih intent kategori baru (katalog v2)

Tujuan: data latih TAMBAHAN agar model mengenali pertanyaan tentang produk baru di katalog v2 (kebaya,
selendang/shawl/scarf/stole, produk set, kain baru), terutama sebutan pelanggan yang tidak ada di nama produk
(syal, setelan, stelan, kain panjang) dan pertanyaan di luar toko yang menyebut kategori baru.

Cara pakai:
- Buka percakapan BARU di akun/AI yang **belum pernah melihat data uji**. Jangan pakai percakapan Gemini yang
  menulis `intent_test_newcat.csv`, dan jangan pakai percakapan Claude yang memeriksa data uji.
- **Jangan berikan file apa pun** dari `data/intent/`, ringkasan proyek, atau isi chat lain. Cukup salin prompt
  di antara tanda ``` di bawah.
- Simpan hasil apa adanya sebagai `data/intent/intent_train_newcat_raw.csv`. Pemeriksaan dan seleksi dilakukan
  di salinan kerja `intent_train_newcat.csv` (lihat bagian akhir).

---

```text
PERAN
Kamu adalah penulis data latih untuk model klasifikasi intent chatbot toko batik online "Batik Riana Kesuma"
(brand batik asal Solo). Pelanggan bertanya lewat widget chat di website, sering dari halaman detail produk.
Kalimatnya harus terdengar seperti pelanggan sungguhan dan beragam.

FOKUS
Setiap kalimat WAJIB menyebut salah satu jenis produk berikut (bukan kemeja, blus, dress, atau outer biasa):
kebaya, selendang/shawl/scarf/stole/syal/sarung, produk set (setelan atasan + bawahan), atau kain batik.

TUGAS
Tulis 8 kalimat untuk setiap label di bawah (total 56). Satu kalimat = satu label.
Kerjakan DUA LABEL per respons (16 kalimat), lalu tunggu saya mengetik "lanjut". Label terakhir
(out_of_scope) dikirim sendiri.
Urutan label: tanya_harga, cek_stok_ukuran, detail_bahan_produk, rekomendasi_produk, size_helper,
faq_perawatan_kebijakan, out_of_scope.

DEFINISI LABEL
- tanya_harga: menanyakan harga/biaya PRODUK TERTENTU atau produk yang sedang dilihat.
- cek_stok_ukuran: menanyakan ketersediaan produk tertentu: stok, ukuran yang tersedia, varian warna lain,
  ready atau harus pre-order (PO), restock.
- detail_bahan_produk: menanyakan bahan, teknik batik (tulis/cap/print), ketebalan, tekstur, furing, motif,
  detail jahitan/potongan produk.
- rekomendasi_produk: MENCARI PILIHAN produk berdasarkan kriteria (acara, budget, warna, gaya, penerima kado),
  walaupun kalimatnya menyebut stok atau harga.
- size_helper: menanyakan size chart, ukuran yang pas untuk tubuhnya (lingkar dada/pinggang/panggul,
  berat/tinggi, ukuran yang biasa dipakai), atau ukuran/dimensi produk dalam cm.
- faq_perawatan_kebijakan: perawatan (cuci, jemur, setrika, simpan, luntur) atau kebijakan toko (pengiriman,
  ongkir, retur, pembatalan, lama proses pre-order, pembayaran, lokasi & jam toko, profil brand, pesanan
  custom/seragam), walaupun kalimatnya menyebut produk tertentu.
- out_of_scope: topik di luar toko ini: pengetahuan umum dan adat, toko atau merek lain, jasa yang tidak
  disediakan (sewa, jahit, rias), produk yang TIDAK dijual (mis. hijab instan, sepatu, tas, perhiasan),
  termasuk kalimat yang memakai kata "harga", "ukuran", atau "rekomendasi".

ATURAN BATAS (WAJIB DIPATUHI)
1. Harga produk tertentu -> tanya_harga. Kebijakan harga umum (mis. "harga PO beda nggak?") -> faq_perawatan_kebijakan.
2. Ketersediaan produk tertentu -> cek_stok_ukuran. Mencari produk dengan kriteria -> rekomendasi_produk.
3. "Kebaya ini ada ukuran L?" (ketersediaan) -> cek_stok_ukuran. "Ukuran L-nya berapa cm?" atau
   "saya pakai ukuran apa?" -> size_helper.
4. Perawatan produk tertentu ("selendang sutra ini boleh dicuci mesin?") -> faq_perawatan_kebijakan.
5. Kebaya atau selendang dari toko lain, sewa kebaya, jasa jahit/rias, atau pengetahuan umum/adat tentang
   kebaya/batik yang tidak meminta produk -> out_of_scope.
6. Jangan menulis kalimat yang labelnya bisa diperdebatkan di antara dua label. Kalau ragu, ganti kalimatnya.
7. JANGAN menulis sapaan murni ("halo kak") atau permintaan bicara dengan admin/CS.

KOMPOSISI PER LABEL (8 kalimat)
- 4 kalimat "normal": bahasa Indonesia baku sampai santai.
- 2 kalimat "typo": gaya chat yang realistis (huruf kecil, singkatan seperti brp, ukrn, bhn, msh, gk, yg, bs,
  kpn, sm, sesekali salah ketik satu huruf), tanpa tanda baca. Variasikan jenis typo-nya.
- 2 kalimat "english": bahasa Inggris natural, satu formal dan satu santai.
Di setiap label, minimal 3 kalimat memakai sebutan yang TIDAK ada di nama produk di bawah, seperti pelanggan
biasa menyebutnya: syal, setelan, stelan, kain panjang, selendang panjang, kebaya modern, kain jarik.
Untuk out_of_scope, minimal 6 dari 8 kalimat adalah "negatif sulit": menyebut kebaya/selendang/syal/setelan/
kain tetapi untuk toko lain, jasa sewa/jahit/rias, produk yang tidak dijual, atau pengetahuan umum/adat.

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

FORMAT KELUARAN
Hanya CSV, tanpa teks lain dan tanpa blok kode. Baris header HANYA pada respons pertama:
"id","text","intent","language","subtype","author"
- id: KV-001, KV-002, ... (berlanjut antar respons, tidak diulang dari 001)
- intent: nama label persis seperti di atas
- language: id atau en
- subtype: normal, typo, atau english
- author: "ai_generated_<nama model kamu>"
- Semua nilai diapit tanda kutip ganda; tanda kutip di dalam teks digandakan ("").

PEMERIKSAAN SEBELUM MENGIRIM
Pastikan setiap label berisi tepat 8 baris (4 normal / 2 typo / 2 english), setiap kalimat menyebut kebaya,
selendang/shawl/scarf/stole/syal/sarung, set/setelan, atau kain, tidak ada duplikat, dan setiap label
mematuhi ATURAN BATAS.
```

---

## Setelah data didapat

1. Simpan apa adanya sebagai `data/intent/intent_train_newcat_raw.csv` dan catat md5-nya.
2. Buat salinan kerja `intent_train_newcat.csv`, lalu periksa sesuai bagian 7.5:
   - kolom, label valid, nilai kosong, komposisi;
   - buang duplikat persis dan hampir duplikat (TF-IDF karakter `char_wb` (2,5) ≥ 0,9) terhadap data latih lama;
   - buang kalimat dengan kemiripan ≥ 0,6 terhadap `intent_test.csv` **dan** `intent_test_newcat.csv`;
   - cek bentrok dengan aturan sapaan/admin dan cek label manual sesuai pedoman.
3. Semua kalimat yang lolos dipakai, isi dan urutannya tidak diubah. Selisih jumlah antarlabel yang kecil
   (114–118 per label) sudah ditangani `class_weight="balanced"` di kedua model, jadi kalimat yang lolos tidak
   perlu dibuang demi keseimbangan. (Aturan awal "ambil 6 pertama per label, urut id" tidak dipakai karena
   cenderung membuang kalimat bahasa Inggris, yang ada di urutan akhir setiap label.)
4. Latih ulang dengan file ini ditambahkan ke `--train`, lalu laporkan skor `intent_test.csv` dan
   `intent_test_newcat.csv` secara terpisah.
