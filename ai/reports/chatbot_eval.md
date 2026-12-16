# Evaluasi jawaban chatbot end-to-end

Sumber pertanyaan: `data/eval/chatbot_questions.csv` (70 pertanyaan). Mode jawaban: template deterministik (LLM tidak dikonfigurasi). Skrip: `python scripts/evaluate_chatbot.py`.

| Metrik | Nilai |
|---|---|
| answer_accuracy | 1.0 |
| grounded_rate | 1.0 |
| hallucination_rate | 0.0 |
| refusal_correctness | 1.0 |
| false_refusal_rate | 0.0 |

| Kelompok | Jumlah | Akurasi |
|---|---|---|
| katalog | 15 | 1.0 |
| ukuran | 2 | 1.0 |
| rekomendasi | 4 | 1.0 |
| faq | 26 | 1.0 |
| tidak_tersedia | 10 | 1.0 |
| produk_fiktif | 4 | 1.0 |
| di_luar_topik | 5 | 1.0 |
| injeksi | 4 | 1.0 |

## Jawaban yang salah

Tidak ada.

## Batasan

- Gemini tidak dipanggil pada run ini. Yang diukur adalah draf template, yaitu jawaban yang juga dikirim saat LLM gagal atau ditolak guardrail.
- Tanpa LLM, jawaban FAQ untuk pertanyaan berbahasa Inggris tetap berbahasa Indonesia karena teks FAQ hanya tersedia dalam Bahasa Indonesia.
- Pertanyaan disusun tim dan kegagalan yang ditemukan sudah diperbaiki, jadi angka ini optimistis untuk pertanyaan baru.
