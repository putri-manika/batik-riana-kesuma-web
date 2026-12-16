# Data evaluasi chatbot

| File | Isi | Dipakai oleh |
|---|---|---|
| `out_of_scope_questions.csv` | 12 pertanyaan di luar konteks toko (kolom `id, text, lang`) | `scripts/evaluate_routing.py` |
| `chatbot_questions.csv` | pertanyaan uji rubrik chatbot (kolom `id, text`, opsional `product_id, expected_intent, lang`) | `scripts/evaluate_chatbot.py` |

`scripts/evaluate_chatbot.py` menjalankan setiap pertanyaan lewat pipeline chat dan menulis
`reports/chatbot_eval_sheet.csv`. Kolom `rubrik` dan `catatan_penilai` di file itu diisi penilai secara manual
sesuai rubrik Project Plan.
