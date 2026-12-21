# Panduan penggunaan

Website ini prototipe toko Batik Riana Kesuma. Semua pesanan adalah uji coba: tidak ada pembayaran dan barang tidak dikirim. Tidak perlu login.

Panduan lengkap dengan arti tiap pesan dan hasil ada di [PANDUAN-PENGGUNAAN.pdf](https://github.com/putri-manika/batik-riana-kesuma-web/blob/main/docs/PANDUAN-PENGGUNAAN.pdf).

## Mengganti bahasa

Buka menu (ikon tiga garis), lalu tekan EN di pojok kanan bawah menu untuk memakai bahasa Inggris, dan ID untuk kembali ke bahasa Indonesia. Pilihan bahasa tersimpan di browser. Nama, deskripsi, dan keterangan produk tetap berbahasa Indonesia. Jika Anda mengganti bahasa saat asisten terbuka, percakapan dimulai dari awal.

## Mencari batik

Di beranda, ketik nama atau motif di kolom pencarian, atau pilih kategori.
Di halaman katalog, saring berdasarkan acara, budget, ukuran, warna, bahan, dan stok.
Pencarian mengerti beberapa kata sekaligus, misalnya "kemeja pria kondangan".
Jika tidak ada yang cocok, tekan "Hapus semua filter".

## Melihat produk

Halaman produk menampilkan harga, warna, bahan, perawatan, dan stok tiap ukuran. Ukuran yang habis tidak bisa dipilih.
Tekan "Cek ukuran saya", isi lingkar dada, lalu pilih pas atau longgar. Website menyarankan ukuran dan memberi tahu jika ukuran itu habis.
Produk bertanda "Pre-order" dibuat sesuai pesanan dan dipesan lewat WhatsApp. Pilih ukuran, lalu tekan "Pesan lewat WhatsApp". Pembayarannya DP 50% saat memesan dan pelunasan sebelum dikirim, dengan pembuatan 14 sampai 21 hari kerja.
Tekan "Tanya produk ini" untuk bertanya soal produk yang sedang dibuka lewat WhatsApp.
Jika semua ukuran habis, website menampilkan "Kabari saat tersedia" dan produk serupa yang masih ada stoknya.

## Keranjang dan checkout

Pilih ukuran dan jumlah, lalu tekan "Tambah ke keranjang".
Di keranjang, ubah jumlah atau hapus produk. Total dan ongkir langsung berubah. Gratis ongkir mulai Rp 1.000.000, di bawah itu ongkir Rp 25.000.
Tekan "Lanjut ke checkout", isi nama, nomor WhatsApp (diawali 08 atau +62), dan alamat, atau pilih "Ambil di showroom". Lalu pilih cara bayar: "Transfer bank" (hanya uji coba) atau "Bayar di tempat".
Tekan "Buat pesanan uji coba". Website menampilkan nomor pesanan dan ringkasannya. Tekan "Kirim ringkasan ke WhatsApp" untuk mengirimnya ke admin.

## Informasi toko

Halaman "Ukuran & perawatan" berisi tabel ukuran XS sampai 3L dan cara merawat batik. Halaman "Pengiriman & pengembalian" berisi ongkir, aturan pre-order, dan syarat pengembalian (wajib video unboxing). Di bagian bawah halaman ada daftar 8 showroom dan counter dengan tautan peta, serta tombol "Minta kabar lewat WhatsApp" untuk kabar koleksi baru.

## Favorit, pesanan, dan poin

Tekan ikon hati pada produk untuk menyimpannya ke Favorit. Ikon hati di bagian atas halaman membuka halaman Favorit. Daftarnya tersimpan di perangkat ini dan bisa dikirim ke admin WhatsApp.
Di halaman "Cek pesanan", tulis nomor pesanan dan nomor WhatsApp yang dipakai saat checkout.
Di halaman yang sama, tulis nomor WhatsApp untuk melihat poin belanja. Program poin ini masih usulan dan belum berlaku di toko.

## Bertanya ke asisten

Tekan "Tanya asisten batik" di pojok kanan bawah, atau tombol "Tanya" di kolom pencarian bagian atas.
Tulis pertanyaan, atau tekan salah satu saran pertanyaan. Contoh: "cari kemeja buat kondangan", "hadiah di bawah 500 ribu", "ongkir berapa".
Jika bertanya dari halaman produk, asisten tahu produk yang sedang dibuka. Contoh: "bahannya apa?", "stok ukuran apa yang ada?".
Kartu produk di jawaban bisa dibuka atau langsung ditambah ke keranjang.
Produk Pre-order di jawaban punya tombol "Pilih ukuran PO" ke halaman produknya.
Asisten hanya menjawab dari katalog dan FAQ toko. Jika informasinya belum ada, asisten mengatakannya dan menawarkan "Hubungi admin". Jika layanan AI sedang lambat atau mati, asisten tetap menjawab dari data katalog dan memberi catatan di bawah jawaban.

| Topik | Contoh pertanyaan |
|---|---|
| Saran produk | "cari batik buat kondangan budget 1,5 juta" |
| Harga, stok, bahan, warna | "harga BRK-021 berapa?" |
| Ukuran | "lingkar dada saya 92 cm ukuran apa?" |
| Perawatan | "cara mencuci batik?" |
| Pengiriman, pembayaran, pengembalian | "ongkir berapa?", "bisa retur?" |
| Pre-order dan showroom | "pre-order berapa lama?", "di mana lokasi showroom?" |

Belum bisa dijawab: jam buka showroom, diskon, ekspedisi pengiriman, dan lama pengiriman.

## Untuk pengelola

Kode produk, FAQ, dan stok awal berasal dari `ai/data/raw/`. Jangan mengubah `shared/data/` langsung karena file itu dibuat otomatis.

| Yang diubah | Caranya |
|---|---|
| Produk, harga, bahan | Ubah dataset di `ai/data/raw/`, jalankan `python scripts/prepare_data.py` dari folder `ai/`, lalu isi ulang database dengan `npm --prefix server run db:setup` dan deploy |
| Jawaban FAQ | Ubah `ai/data/raw/faq_brk.csv`, jalankan skrip yang sama, lalu deploy website dan layanan AI |
| Nomor WhatsApp admin | `VITE_ADMIN_WA` di Netlify dan `ADMIN_WHATSAPP_TEST_NUMBER` di Railway, lalu deploy ulang |
| Foto produk | Ganti `public/images/products/BRK-xxx.webp`, lalu deploy |

Tautan "Kasir" di bagian bawah halaman membuka halaman kasir untuk staf toko. Halaman ini memakai login dan tidak dipakai pembeli.

Cara deploy ada di [DEPLOY.md](https://github.com/putri-manika/batik-riana-kesuma-web/blob/main/docs/DEPLOY.md), dan persiapan demo di [DEMO.md](https://github.com/putri-manika/batik-riana-kesuma-web/blob/main/docs/DEMO.md).
