# Dataset intent

Dataset klasifikasi intent untuk chatbot Batik Riana Kesuma. Seluruh kalimat adalah **data dummy**: kalimat
pelanggan yang ditulis tim dan model AI generatif, bukan percakapan pelanggan asli. Kolom `author` pada setiap
baris mencatat penulisnya.

## File

| File | Peran | Baris | Penulis (`author`) | md5 |
|---|---|---|---|---|
| `intent_train.csv` | latih | 210 (30 per label) | tim (`draft_dhani_review_required`) | 50d6e8cff2893233e4e902d6bca57fb2 |
| `intent_train_extra.csv` | latih | 280 (40 per label) | Claude (`claude_synthetic_v1`) | daaa69a108275101978af373cafee229 |
| `intent_train_ai2_raw.csv` | sumber mentah | 280 (40 per label) | Claude (`ai_generated_claude-opus-5-5`) | 2560faf0e8e516dd8b5347ca358b531d |
| `intent_train_ai2.csv` | latih | 271 | salinan kerja `_raw` setelah seleksi | e20222ad5a3ef38629ef465c971c339c |
| `intent_train_newcat_raw.csv` | sumber mentah | 56 (8 per label) | Claude (`ai_generated_claude-opus-5-5`) | a25bb6fd8e31d5ed8644cef721c62270 |
| `intent_train_newcat.csv` | latih | 49 | salinan kerja `_raw` setelah seleksi | ecf0920ba9b82131ebaf20b3b752cba3 |
| `intent_test.csv` | uji | 70 (10 per label) | tim (`draft_replace_by_other_author`) | 966dae5891442a57abecc0248bd66dde |
| `intent_test_newcat.csv` | uji | 35 (5 per label) | Gemini (`ai_generated_gemini_test`) | 50b93485cee00b026dc2298f7288e81a |

Total **810 kalimat latih** dan **105 kalimat uji**. File `_raw` disimpan apa adanya sebagai jejak sumber dan
tidak dipakai untuk training.

## Kamus data

| Kolom | Isi |
|---|---|
| `id` | ID unik kalimat. Prefiks menandai sumber: `TR` tim (latih), `TX` dan `AG` sintetis, `KV` sintetis kategori baru, `TS` tim (uji), `NT` uji kategori baru |
| `text` | kalimat pelanggan |
| `intent` | label (7 nilai, lihat di bawah) |
| `language` | `id` atau `en` |
| `subtype` | `normal`, `typo`, `english`, atau `ambiguous` (tidak ada di `intent_train.csv` dan `intent_train_extra.csv`) |
| `author` | penulis kalimat |

Label: `tanya_harga`, `cek_stok_ukuran`, `detail_bahan_produk`, `rekomendasi_produk`, `size_helper`,
`faq_perawatan_kebijakan`, `out_of_scope`. Batas antarlabel dijelaskan di `LABELING_GUIDELINE.md`.
`sapaan` dan `hubungi_admin` tidak dilabeli di dataset dan ditangani aturan sebelum model.

## Komposisi

| Label | Latih | Uji (`intent_test`) | Uji (`intent_test_newcat`) |
|---|---|---|---|
| `tanya_harga` | 114 | 10 | 5 |
| `cek_stok_ukuran` | 115 | 10 | 5 |
| `detail_bahan_produk` | 115 | 10 | 5 |
| `rekomendasi_produk` | 118 | 10 | 5 |
| `size_helper` | 115 | 10 | 5 |
| `faq_perawatan_kebijakan` | 116 | 10 | 5 |
| `out_of_scope` | 117 | 10 | 5 |

Rasio label terbanyak dan tersedikit di data latih 1,04, jadi kelas praktis seimbang.

Isi data uji menurut subtype:
- `intent_test.csv`: 35 normal, 14 typo, 14 Inggris, 7 ambigu.
- `intent_test_newcat.csv`: 21 normal, 7 typo, 7 Inggris.

`intent_train_newcat.csv` dan `intent_test_newcat.csv` khusus berisi pertanyaan tentang kategori kebaya,
selendang/shawl, produk set, dan kain. Setiap kalimatnya menyebut salah satu kategori tersebut.

## Cara pembuatan data sintetis

- `intent_train_extra.csv` ditulis Claude atas persetujuan tim, mengikuti `LABELING_GUIDELINE.md`. Isinya kalimat
  normal (separuh tanpa nama produk), typo dan singkatan, bahasa Inggris, kalimat pendek ambigu, serta contoh
  negatif sulit untuk `out_of_scope` (misalnya harga emas atau rekomendasi laptop).
- `intent_train_ai2_raw.csv` dibuat dengan prompt `PROMPT_GENERATE_INTENT_DATA.md`. Prompt meminta komposisi
  14 typo, 10 ambigu, 6 Inggris, dan 10 normal per label.
- `intent_train_newcat_raw.csv` dibuat dengan prompt `PROMPT_GENERATE_INTENT_TRAIN_NEWCAT.md`
  (4 normal, 2 typo, 2 Inggris per label).
- `intent_test_newcat.csv` dibuat dengan prompt `PROMPT_GENERATE_INTENT_TEST_NEWCAT.md` oleh model AI yang berbeda
  (Gemini), di percakapan terpisah.
- Sesuai instruksi pada setiap prompt, penulis data `_raw` dan data uji `newcat` hanya menerima prompt dan tidak
  diberi file dari folder ini.

## Seleksi dan pencegahan kebocoran

Kemiripan diukur dengan cosine similarity TF-IDF karakter (2–5 gram) setelah normalisasi.

| Salinan kerja | Dibuang | Alasan |
|---|---|---|
| `intent_train_ai2.csv` | 9 dari 280 | 7 duplikat atau hampir duplikat (≥ 0,9) terhadap data latih lain (AG-016, 055, 065, 081, 175, 217, 226); 2 terlalu mirip data uji, ≥ 0,6 (AG-095, 190) |
| `intent_train_newcat.csv` | 7 dari 56 | terlalu mirip data uji, ≥ 0,6 (KV-001, 003, 005, 015, 024, 036, 049) |

Isi baris yang tersisa tidak diubah.

Pemeriksaan akhir terhadap seluruh data (810 latih, 105 uji):
- Tidak ada `id` ganda, tidak ada teks latih yang identik, dan tidak ada teks yang sama persis di data latih dan
  data uji.
- Tidak ada kalimat sintetis dengan kemiripan ≥ 0,6 terhadap data uji.
- Delapan pasangan kalimat di `intent_train.csv` dan `intent_test.csv` (keduanya data tim) memiliki kemiripan
  0,61–0,72, terutama karena menyebut nama produk yang sama. Pasangan ini dibiarkan karena kedua file adalah
  data asli tim.
- Data uji tidak dipakai untuk fitting TF-IDF, training, tuning, maupun pemilihan model.

## Keterbatasan

- Semua kalimat adalah data dummy. Skor model menggambarkan kinerja pada kalimat buatan tim dan AI, bukan pada
  pesan pelanggan asli.
- Penulis `intent_train_extra.csv` pernah melihat sebagian kalimat `intent_test.csv`. Karena itu, skor pada
  `intent_test.csv` mungkin sedikit optimistis. `intent_test_newcat.csv` ditulis model AI lain di percakapan
  terpisah tanpa diberi data latih.
- Data uji kecil: satu kalimat bernilai sekitar 1,4 poin akurasi di `intent_test.csv` dan 2,9 poin di
  `intent_test_newcat.csv`. Kalimat ambigu di data uji hanya 7.

## Melatih model

```bash
python scripts/train_intent.py --train data/intent/intent_train.csv data/intent/intent_train_extra.csv data/intent/intent_train_ai2.csv data/intent/intent_train_newcat.csv --test data/intent/intent_test.csv data/intent/intent_test_newcat.csv --label-col intent --group-col subtype
```
