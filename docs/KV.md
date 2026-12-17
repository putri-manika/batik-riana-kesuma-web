# Usulan key visual (KV)

Usulan tampilan website Batik Riana Kesuma. Semua nilai di bawah diambil dari kode yang berjalan (`src/brand.css` dan token Glaze di `src/components/glaze/tokens.css`), jadi dokumen ini dan website selalu sama.

Desain layar dibuat dulu di Figma: [Batik Riana Kesuma - Asah Capstone](https://www.figma.com/design/tVhUhysNuLk4298juTd2YQ/Batik-Riana-Kesuma---Asah-Capstone). File itu belum memuat frame KV tersendiri dan frame ukuran ponsel; tim perlu menambahkannya dari dokumen ini.

## Persona

Dari brief clinic: perempuan dewasa usia 35 sampai 70 tahun, segmen menengah ke atas, mencari batik formal atau premium untuk acara seperti kondangan, wisuda, dan kantor. Sebagian besar mengenal brand dari toko dan counter mal, bukan dari internet.

Yang dibutuhkan persona ini dari tampilan:

- teks yang besar dan kontras sehingga nyaman dibaca tanpa kacamata baca;
- harga, ukuran, dan bahan yang langsung terlihat, karena ia memutuskan dengan teliti;
- suasana yang tenang dan rapi, seperti di showroom, bukan seperti marketplace yang ramai;
- sapaan sopan "Anda".

## Warna

Satu aksen (sogan, cokelat dari pewarna soga) di atas latar netral hangat seperti kain mori. Tidak ada gradien warna-warni.

### Tema terang

| Token | Nilai | Dipakai untuk |
|-|-|-|
| `--page` | `#faf7f2` | latar halaman |
| `--paper` | `#fcfaf6` | permukaan kartu dan panel |
| `--shell` | `#f3ede2` | latar bagian (misi brand) |
| `--field` | `#ebe4d7` | kolom isian |
| `--ink` | `#050505` | tombol utama |
| `--text-1` | `rgb(5 5 5 / 0.80)` | judul dan teks utama |
| `--text-2` | `rgb(5 5 5 / 0.70)` | teks pendukung |
| `--text-3` | `rgb(5 5 5 / 0.58)` | keterangan |
| `--line-control` | `rgb(44 34 22 / 0.55)` | garis kolom isian dan chip |
| `--sogan` | `#9a6516` | aksen: ikon janji toko, huruf petunjuk pencarian, motif latar |

### Tema gelap

| Token | Nilai |
|-|-|
| `--page` | `#0d0c0b` |
| `--paper` | `#1e1c19` |
| `--shell` | `#161412` |
| `--field` | `#292622` |
| `--text-1` | `#f4f4f3` |
| `--text-2` | `rgb(244 244 243 / 0.75)` |
| `--text-3` | `rgb(244 244 243 / 0.56)` |
| `--line-control` | `rgb(246 242 234 / 0.42)` |
| `--sogan` | `#d8a245` |

Bagian runway IFW 2026 di beranda selalu memakai tema gelap, dengan pita motif Parang `#d8a245` di atas `#0d0c0b`.

### Kontras terukur

Rasio kontras WCAG, dihitung dengan warna transparan dicampur ke setiap permukaan. Batas WCAG AA: 4,5 untuk teks biasa, 3 untuk teks besar dan garis kontrol.

| Tema | Token | page | paper | shell | field |
|-|-|-|-|-|-|
| Terang | text-1 | 11,40 | 11,59 | 10,76 | 10,18 |
| Terang | text-2 | 7,83 | 7,91 | 7,52 | 7,23 |
| Terang | text-3 | 5,00 | 5,04 | 4,88 | 4,76 |
| Terang | line-control | 3,56 | 3,59 | 3,47 | 3,38 |
| Terang | sogan `#9a6516` | 4,63 | 4,74 | 4,24 | 3,91 |
| Gelap | text-1 | 17,76 | 15,45 | 16,70 | 13,68 |
| Gelap | text-2 | 10,07 | 9,15 | 9,68 | 8,32 |
| Gelap | text-3 | 5,96 | 5,68 | 5,87 | 5,32 |
| Gelap | line-control | 3,77 | 3,75 | 3,79 | 3,61 |
| Gelap | sogan `#d8a245` | 8,54 | 7,43 | 8,03 | 6,58 |

Teks putih di tombol utama (`#ffffff` di atas `#050505`): 20,38. Pita Parang (`#d8a245` di atas `#0d0c0b`): 8,54.

Semua teks dan garis kontrol lolos AA di semua permukaan. Sogan terang lolos untuk teks di `page` dan `paper` saja, jadi dipakai untuk ikon dan aksen, tidak untuk teks kecil di atas `shell` atau `field`.

## Tipografi

| Peran | Huruf | Sumber |
|-|-|-|
| Judul (`--font-display`) | Gambarino 400, serif | Fontshare (`index.html`) |
| Teks dan antarmuka (`--font-sans`) | Gantari Variable | `@fontsource-variable/gantari` (`src/brand.css`) |

Ukuran (`src/brand.css`):

| Token | Ukuran |
|-|-|
| `type-display` (judul beranda) | 44 sampai 68 px, mengikuti lebar layar |
| `--type-title` | 36 sampai 52 px |
| `--type-heading` | 28 sampai 40 px |
| `--type-body`, `--type-body-sm` | 16 px / 24 px |
| `--type-label`, `--type-label-sm` | 14 px / 18 px, tebal 600 |
| `--type-caption` | 14 px / 20 px |

Teks terkecil di website adalah 14 px. Untuk persona usia 35 sampai 70 tahun, teks isi tidak pernah di bawah 16 px. Serif Gambarino membawa kesan butik dan warisan; Gantari dipilih karena huruf yang terbuka tetap jelas pada ukuran kecil seperti harga dan label ukuran.

## Fotografi

- **Foto produk** (`public/images/products/BRK-xxx.webp`): satu foto per produk, dari foto toko. Ditampilkan utuh tanpa filter agar warna kain jujur.
- **Foto kampanye** (`public/images/campaign/`): runway Indonesia Fashion Week 2026 di bagian gelap, dan dua foto model di bagian misi brand. Fokus di wajah dan bahu (`object-position: 50% 25%`).
- **Ikon kategori** (`public/images/categories/`): potongan busana tanpa latar di atas lingkaran, seperti etalase.
- Arah untuk foto baru: perempuan dewasa memakai busana formal Batik Riana Kesuma di suasana acara atau showroom, cahaya alami, latar polos hangat. Tidak memakai foto stok atau gambar buatan AI.
- Semua foto adalah milik UMKM dan izinnya masih menunggu (lihat [SERAH-TERIMA.md](SERAH-TERIMA.md), bagian "Aset dan izin").

Foto di samping judul beranda pernah dicoba dan dilepas lagi oleh tim. Keputusan menampilkan foto di bagian paling atas masih terbuka.

## Tata letak

- Beranda: judul pertanyaan ("Mau cari batik apa hari ini?"), kolom pencarian, dan kategori langsung di layar pertama, karena persona datang dengan acara yang jelas. Setelah itu janji toko, produk formal, runway IFW, produk sehari-hari, lalu cerita brand.
- Ruang kerja utama dibuat lebar. Bagian dipisah dengan jarak dan garis tipis, tanpa kartu di dalam kartu.
- Harga, ukuran, dan tombol tambah ke keranjang ada di layar pertama halaman produk. Detail produk (kategori, bahan, ukuran cm, perawatan) ada di bawahnya.
- Tombol dan kolom isian setinggi 40 px dengan mouse dan 48 px di layar sentuh.
- Semua komponen dari design system Glaze (`src/components/glaze`), diperiksa dengan `npm run lint:glaze`.
- Tema gelap tersedia dan tersimpan di perangkat.

## Gerak

- Gerak hanya untuk menunjukkan perubahan: kartu kategori sedikit terangkat saat disentuh, angka keranjang berubah saat barang ditambah, panel keranjang dan chat muncul dari bawah.
- Durasi pendek, 100 sampai 560 ms, dengan kurva pegas yang tidak memantul berlebihan.
- Semua gerak dimatikan bila perangkat meminta `prefers-reduced-motion`.

## Hubungan dengan persona

| Pilihan | Alasan untuk persona |
|-|-|
| Latar krem hangat dan satu aksen sogan | Terasa seperti kain mori dan batik sogan khas Solo; tenang dan premium |
| Serif Gambarino untuk judul | Kesan butik dan warisan, sesuai segmen menengah ke atas |
| Teks isi 16 px, teks terkecil 14 px, kontras AA | Mudah dibaca pengguna 35 sampai 70 tahun |
| Garis kolom isian kontras 3:1 atau lebih | Kolom checkout terlihat jelas sebagai tempat mengisi |
| Kontrol 48 px di layar sentuh | Mudah ditekan di ponsel |
| Pencarian dan kategori di layar pertama | Persona datang dengan kebutuhan acara yang jelas |
| Sapaan "Anda" | Sopan untuk pelanggan dewasa |
