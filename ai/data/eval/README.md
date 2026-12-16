# Data evaluasi chatbot

| File | Isi | Dipakai oleh |
|---|---|---|
| `out_of_scope_questions.csv` | 12 pertanyaan di luar konteks toko (kolom `id, text, lang`) | `scripts/evaluate_routing.py` |
| `chatbot_questions.csv` | 70 pertanyaan uji jawaban end-to-end (kolom `id, group, text, product_id, lang, expected_source, expected_facts`) | `scripts/evaluate_chatbot.py` |

`expected_source` berisi kolom katalog (`catalog:price`, `catalog:material`, `catalog:stock`, `catalog:sizes`,
`catalog:color`, `catalog:recommendation`), `size_chart`, ID FAQ (`FAQ-018`), `tidak_tersedia`, atau
`di_luar_topik`. `expected_facts` berisi fakta kunci yang wajib ada di jawaban, dipisah `|`. Untuk kolom katalog,
fakta diambil otomatis dari `data/processed/catalog.json`; untuk rekomendasi, isinya kriteria
`occasion=...|budget=...`.

`scripts/evaluate_chatbot.py` menjalankan setiap pertanyaan lewat pipeline chat lengkap dan menulis
`reports/chatbot_eval.json` (ringkasan dan jawaban per pertanyaan) serta `reports/chatbot_eval.md`.
