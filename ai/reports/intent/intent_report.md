# Laporan Model Intent

- Waktu: 2026-12-15 10:20:05
- Data latih: 810 | data uji: 105 | CV: StratifiedKFold(5)
- Preprocessing: normalize + penyamaran 90 kata nama produk dari katalog menjadi 'produk'
- File latih: {'intent_train_extra.csv': 280, 'intent_train_ai2.csv': 271, 'intent_train.csv': 210, 'intent_train_newcat.csv': 49}
- Distribusi latih: {'rekomendasi_produk': 118, 'out_of_scope': 117, 'faq_perawatan_kebijakan': 116, 'cek_stok_ukuran': 115, 'size_helper': 115, 'detail_bahan_produk': 115, 'tanya_harga': 114}
- Distribusi uji: {'tanya_harga': 15, 'cek_stok_ukuran': 15, 'rekomendasi_produk': 15, 'size_helper': 15, 'detail_bahan_produk': 15, 'faq_perawatan_kebijakan': 15, 'out_of_scope': 15}
- **Model terpilih (berdasarkan CV macro-F1 data latih): B_char_tfidf_linearsvc_calibrated**
- File uji: {'intent_test.csv': 70, 'intent_test_newcat.csv': 35}

## Perbandingan
| model | cv_macro_f1 | cv_std | test_macro_f1 | test_accuracy | best_params | fit_s |
|---|---|---|---|---|---|---|
| A_word_tfidf_logreg | 0.833 | 0.0357 | 0.8297 | 0.8286 | {"clf__alpha": 0.2, "tfidf__min_df": 1} | 21.2 |
| B_char_tfidf_linearsvc_calibrated | 0.8684 | 0.0232 | 0.8558 | 0.8571 | {"clf__estimator__C": 0.5, "tfidf__min_df": 1} | 6.27 |

## Skor per file uji
| model | file | n | macro_f1 | accuracy |
|---|---|---|---|---|
| A_word_tfidf_logreg | intent_test.csv | 70 | 0.846 | 0.8429 |
| A_word_tfidf_logreg | intent_test_newcat.csv | 35 | 0.7861 | 0.8 |
| B_char_tfidf_linearsvc_calibrated | intent_test.csv | 70 | 0.8451 | 0.8429 |
| B_char_tfidf_linearsvc_calibrated | intent_test_newcat.csv | 35 | 0.855 | 0.8857 |

## Pengaruh penyetelan hyperparameter (CV macro-F1 data latih)
| model | default_params | cv_default | best_params | cv_best |
|---|---|---|---|---|
| A_word_tfidf_logreg | {"tfidf__min_df": 1, "clf__alpha": 1.0} | 0.8229 | {"clf__alpha": 0.2, "tfidf__min_df": 1} | 0.833 |
| B_char_tfidf_linearsvc_calibrated | {"clf__estimator__C": 1.0, "tfidf__min_df": 1} | 0.8681 | {"clf__estimator__C": 0.5, "tfidf__min_df": 1} | 0.8684 |

## A_word_tfidf_logreg
### Classification report (data uji)
```
                         precision    recall  f1-score   support

            tanya_harga       0.79      0.73      0.76        15
        cek_stok_ukuran       0.74      0.93      0.82        15
    detail_bahan_produk       0.87      0.87      0.87        15
     rekomendasi_produk       0.72      0.87      0.79        15
            size_helper       1.00      0.87      0.93        15
faq_perawatan_kebijakan       0.92      0.80      0.86        15
           out_of_scope       0.85      0.73      0.79        15

               accuracy                           0.83       105
              macro avg       0.84      0.83      0.83       105
           weighted avg       0.84      0.83      0.83       105

```
### Confusion matrix (data uji)
```
                              pred:tanya_harga  pred:cek_stok_ukuran  pred:detail_bahan_produk  pred:rekomendasi_produk  pred:size_helper  pred:faq_perawatan_kebijakan  pred:out_of_scope
true:tanya_harga                            11                     1                         1                        2                 0                             0                  0
true:cek_stok_ukuran                         1                    14                         0                        0                 0                             0                  0
true:detail_bahan_produk                     1                     1                        13                        0                 0                             0                  0
true:rekomendasi_produk                      0                     2                         0                       13                 0                             0                  0
true:size_helper                             0                     1                         0                        0                13                             0                  1
true:faq_perawatan_kebijakan                 1                     0                         1                        0                 0                            12                  1
true:out_of_scope                            0                     0                         0                        3                 0                             1                 11
```
### Grid search (CV macro-F1 data latih)
| params | cv_macro_f1 | cv_std |
|---|---|---|
| {"clf__alpha": 2.0, "tfidf__min_df": 1} | 0.798 | 0.0288 |
| {"clf__alpha": 2.0, "tfidf__min_df": 2} | 0.7765 | 0.0372 |
| {"clf__alpha": 1.0, "tfidf__min_df": 1} | 0.8229 | 0.0362 |
| {"clf__alpha": 1.0, "tfidf__min_df": 2} | 0.788 | 0.041 |
| {"clf__alpha": 0.5, "tfidf__min_df": 1} | 0.8305 | 0.0432 |
| {"clf__alpha": 0.5, "tfidf__min_df": 2} | 0.7971 | 0.0432 |
| {"clf__alpha": 0.2, "tfidf__min_df": 1} | 0.833 | 0.0357 |
| {"clf__alpha": 0.2, "tfidf__min_df": 2} | 0.7928 | 0.0477 |
### Threshold (probabilitas out-of-fold data latih)
| threshold | coverage | accuracy_on_accepted | to_clarification |
|---|---|---|---|
| 0.3 | 0.9025 | 0.8673 | 79 |
| 0.4 | 0.7778 | 0.8937 | 180 |
| 0.5 | 0.6321 | 0.9238 | 298 |
| 0.6 | 0.5049 | 0.9487 | 401 |
| 0.7 | 0.3617 | 0.9522 | 517 |
| 0.8 | 0.221 | 0.9721 | 631 |
### Threshold (data uji, informasi saja)
| threshold | coverage | accuracy_on_accepted | to_clarification |
|---|---|---|---|
| 0.3 | 0.9238 | 0.8454 | 8 |
| 0.4 | 0.8381 | 0.8977 | 17 |
| 0.5 | 0.6952 | 0.9041 | 32 |
| 0.6 | 0.581 | 0.918 | 44 |
| 0.7 | 0.3619 | 0.9474 | 67 |
| 0.8 | 0.181 | 1.0 | 86 |
### Akurasi per kelompok uji
```
           count      mean
group                     
ambiguous      7  0.857143
english       21  0.857143
normal        56  0.821429
typo          21  0.809524
```

## B_char_tfidf_linearsvc_calibrated
### Classification report (data uji)
```
                         precision    recall  f1-score   support

            tanya_harga       0.93      0.93      0.93        15
        cek_stok_ukuran       0.88      0.93      0.90        15
    detail_bahan_produk       0.93      0.93      0.93        15
     rekomendasi_produk       0.76      0.87      0.81        15
            size_helper       1.00      0.93      0.97        15
faq_perawatan_kebijakan       0.80      0.80      0.80        15
           out_of_scope       0.69      0.60      0.64        15

               accuracy                           0.86       105
              macro avg       0.86      0.86      0.86       105
           weighted avg       0.86      0.86      0.86       105

```
### Confusion matrix (data uji)
```
                              pred:tanya_harga  pred:cek_stok_ukuran  pred:detail_bahan_produk  pred:rekomendasi_produk  pred:size_helper  pred:faq_perawatan_kebijakan  pred:out_of_scope
true:tanya_harga                            14                     0                         0                        1                 0                             0                  0
true:cek_stok_ukuran                         0                    14                         0                        0                 0                             1                  0
true:detail_bahan_produk                     1                     0                        14                        0                 0                             0                  0
true:rekomendasi_produk                      0                     2                         0                       13                 0                             0                  0
true:size_helper                             0                     0                         0                        0                14                             0                  1
true:faq_perawatan_kebijakan                 0                     0                         0                        0                 0                            12                  3
true:out_of_scope                            0                     0                         1                        3                 0                             2                  9
```
### Grid search (CV macro-F1 data latih)
| params | cv_macro_f1 | cv_std |
|---|---|---|
| {"clf__estimator__C": 0.1, "tfidf__min_df": 1} | 0.8355 | 0.024 |
| {"clf__estimator__C": 0.1, "tfidf__min_df": 2} | 0.8305 | 0.0241 |
| {"clf__estimator__C": 0.5, "tfidf__min_df": 1} | 0.8684 | 0.0232 |
| {"clf__estimator__C": 0.5, "tfidf__min_df": 2} | 0.8555 | 0.0208 |
| {"clf__estimator__C": 1.0, "tfidf__min_df": 1} | 0.8681 | 0.0223 |
| {"clf__estimator__C": 1.0, "tfidf__min_df": 2} | 0.8617 | 0.0212 |
| {"clf__estimator__C": 2.0, "tfidf__min_df": 1} | 0.868 | 0.0252 |
| {"clf__estimator__C": 2.0, "tfidf__min_df": 2} | 0.8616 | 0.0194 |
### Threshold (probabilitas out-of-fold data latih)
| threshold | coverage | accuracy_on_accepted | to_clarification |
|---|---|---|---|
| 0.3 | 0.9963 | 0.8699 | 3 |
| 0.4 | 0.963 | 0.8808 | 30 |
| 0.5 | 0.884 | 0.9064 | 94 |
| 0.6 | 0.7568 | 0.9282 | 197 |
| 0.7 | 0.6173 | 0.954 | 310 |
| 0.8 | 0.4333 | 0.9601 | 459 |
### Threshold (data uji, informasi saja)
| threshold | coverage | accuracy_on_accepted | to_clarification |
|---|---|---|---|
| 0.3 | 1.0 | 0.8571 | 0 |
| 0.4 | 0.9619 | 0.8812 | 4 |
| 0.5 | 0.8857 | 0.9247 | 12 |
| 0.6 | 0.781 | 0.9268 | 23 |
| 0.7 | 0.6476 | 0.9853 | 37 |
| 0.8 | 0.5429 | 0.9825 | 48 |
### Akurasi per kelompok uji
```
           count      mean
group                     
ambiguous      7  0.714286
english       21  0.904762
normal        56  0.857143
typo          21  0.857143
```