# Pedoman Pelabelan Intent

Disusun dari pola label pada `intent_train.csv` tim. Dipakai untuk menulis `intent_train_extra.csv`
dan sebaiknya ditinjau tim Data Science sebelum dipakai sebagai pedoman resmi.

| Label | Gunakan bila pelanggan… | Contoh |
|---|---|---|
| `tanya_harga` | menanyakan harga/biaya **produk tertentu** atau produk yang sedang dilihat | "Outer indigo harganya berapa?", "Produk ini dijual berapa?" |
| `cek_stok_ukuran` | menanyakan ketersediaan produk tertentu: stok, ukuran yang ada, varian warna, ready/PO, restock | "Ukuran XL untuk model ini ada?", "Ada warna lain?" |
| `detail_bahan_produk` | menanyakan bahan, teknik batik, ketebalan, furing, detail jahitan/potongan produk | "Kainnya katun atau sutra?", "Ini batik tulis atau print?" |
| `rekomendasi_produk` | **mencari pilihan** berdasarkan kriteria (acara, budget, warna, penerima kado), walaupun menyebut stok | "Cari outer kantor warna gelap yang masih ada" |
| `size_helper` | menanyakan size chart, ukuran yang pas untuk tubuhnya, atau ukuran pakaian (cm) | "LD 96 cm pakai ukuran apa?", "Ukuran M lingkar dadanya berapa?" |
| `faq_perawatan_kebijakan` | menanyakan perawatan batik atau kebijakan toko: kirim, retur, batal, PO, bayar, lokasi/jam toko, profil brand, harga umum (website vs toko) | "Bisa retur?", "Cara mencuci batik?" |
| `out_of_scope` | topik di luar toko, termasuk produk yang tidak dijual dan toko lain | "Harga emas hari ini?", "Jual sepatu?" |

Aturan batas:
- Harga **produk tertentu** → `tanya_harga`; kebijakan harga umum (harga PO, website vs toko) → `faq_perawatan_kebijakan`.
- Ketersediaan **produk tertentu** → `cek_stok_ukuran`; mencari produk dengan kriteria → `rekomendasi_produk`.
- "Ukuran L ada?" (ketersediaan) → `cek_stok_ukuran`; "Ukuran L berapa cm?" / "saya pakai ukuran apa?" → `size_helper`.
- Kata "harga", "ukuran", atau "rekomendasi" untuk barang di luar katalog → `out_of_scope`.
- `sapaan` dan `hubungi_admin` TIDAK dilabeli di dataset; keduanya ditangani aturan sebelum model.
