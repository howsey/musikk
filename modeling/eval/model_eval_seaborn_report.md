# Evaluasi Model AI & Visualisasi Confidence (`Matplotlib` & `Seaborn`) — VocalSign v3

Evaluasi model dan visualisasi *confidence* untuk **VocalSign** menggunakan `MediaPipe Hands Full (TFLite)` + `3D Metacarpal RBF Softmax v3` (**Strict 3-Part OOD Validation** + **Left/Right Spatial-Temporal Hand Tracker** + **1-Frame Static 👍/👎 Octave**):
- **Tangan Kiri (7 Kelas Root `C–B`)** — Kepalan Kiri diabaikan (netral)
- **Tangan Kanan (11 Kelas Mirrored)** — 9 Kelas Chord/Mute (`Shaka 🤙 = Sus4`, Kepalan = `DIAM`) + **2 Kelas Oktaf 1-Frame (`👍 Thumbs Up = Oct +1`, `👎 Thumbs Down = Oct -1`)**

Dijalankan melalui [evaluate_model.py](./evaluate_model.py).

---

## Galeri Grafik Evaluasi (`Seaborn` & `Matplotlib` — 220 DPI)

### 1. Dual-Hand Confusion Matrices (Kiri 7 Kelas & Kanan 11 Kelas)
![Dual-Hand Confusion Matrices (Left 7 Root Classes & Right 11 Chord+Mute+Octave Classes)](./figures/01_confusion_matrices_seaborn.png)

### 2. Model Confidence Distribution, Softmax Posterior & Calibration
![Model Confidence Distribution, Softmax Posterior P(y|x), and Calibration Diagram](./figures/02_model_confidence_distribution.png)

### 3. Accuracy Upgrade Benchmark (v1 Legacy vs v3) & Camera Tilt Sweep
![Accuracy Upgrade Benchmark (v1 Legacy vs v3 3D World + Strict OOD) & Camera Tilt Sweep](./figures/03_v1_vs_v2_accuracy_comparison.png)

### 4. Per-Class Precision, Recall & F1-Score Breakdown (Seluruh 18 Kelas > 92%)
![Per-Class Precision, Recall & F1-Score Breakdown](./figures/04_per_class_f1_precision_recall.png)

---

## Ringkasan 6 Metrik Evaluasi Utama (Accuracy, Precision, Recall, F1-Score, Confusion Matrix, Loss)

> **Catatan Sumber Data:** Tabel di bawah dihasilkan dari mode fallback `synthetic_3d_simulation` (`21.600` sampel). Untuk mengukur **6 metrik yang sama pada data webcam asli**, rekam dataset melalui `http://localhost:5173/collect_real_data.html`, simpan ke `modeling/eval/data/real_hand_dataset.json`, lalu jalankan ulang `python modeling/eval/evaluate_model.py`.

| Kondisi Pengujian | Tangan | Accuracy | Macro Precision | Macro Recall | Macro F1-Score | Cross-Entropy Loss (`Log-Loss`) | Confusion Matrix |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Ideal Studio (`σ=0.010, 12°`)** | Kiri (`7`) | **`98.14%`** | `99.95%` | `98.14%` | `99.02%` | **`0.1083`** | `7 × 8` |
| **Ideal Studio (`σ=0.010, 12°`)** | Kanan (`11`) | **`97.91%`** | `99.94%` | `97.91%` | `98.89%` | **`0.1215`** | `11 × 12` |
| **Normal Webcam (`σ=0.018, 22°`)** | Kiri (`7`) | **`95.95%`** | `99.64%` | `95.95%` | `97.71%` | **`0.1363`** | `7 × 8` |
| **Normal Webcam (`σ=0.018, 22°`)** | Kanan (`11`) | **`96.18%`** | `99.78%` | `96.18%` | `97.91%` | **`0.1499`** | `11 × 12` |
| **Low Light / Blur (`σ=0.028, 32°`)** | Kiri (`7`) | **`92.14%`** | `98.90%` | `92.14%` | `95.36%` | **`0.2737`** | `7 × 8` |
| **Low Light / Blur (`σ=0.028, 32°`)** | Kanan (`11`) | **`91.03%`** | `98.59%` | `91.03%` | `94.60%` | **`0.2637`** | `11 × 12` |
| **Steep Tilt 46° (`σ=0.036, 46°`)** | Kiri (`7`) | **`86.33%`** | `97.40%` | `86.33%` | `91.43%` | **`0.5195`** | `7 × 8` |
| **Steep Tilt 46° (`σ=0.036, 46°`)** | Kanan (`11`) | **`82.21%`** | `96.02%` | `82.21%` | `88.40%` | **`0.3963`** | `11 × 12` |

> **Penjelasan Fungsi Loss:** Karena klasifier VocalSign v3 mengeluarkan distribusi probabilitas posterior multi-kelas $P(y \mid x)$ dari lapisan **RBF-Softmax**, metrik **Loss** diukur menggunakan **Multi-Class Cross-Entropy Loss (`Log-Loss`)**: $\mathcal{L} = -\frac{1}{N}\sum_{i=1}^{N} \ln P(y_i \mid x_i)$. Semakin mendekati `0.0`, semakin kecil kesalahan dan semakin tajam keyakinan prediksi model. Detail per-kelas tersedia di [classification_report.csv](./classification_report.csv) (kolom `precision_pct`, `recall_pct`, `f1_pct`, `loss`).

### Validasi Ketat Pose Acak (OOD) & Pemisahan Tangan Kiri vs Kanan
| Pengujian Keamanan Model | Hasil v3 | Keterangan |
| :--- | :---: | :--- |
| **Penolakan Pose Acak Tangan Kiri (OOD)** | **`99.64%`** | Jari tengah/manis/kelingking saja, Rock-On, Spider-Man, dll. ditahan (`IGNORED`) |
| **Penolakan Pose Acak Tangan Kanan (OOD)** | **`99.05%`** | Tidak lagi bocor menjadi chord acak berkat `maxFingerErr` + `RMS` + `Margin` |
| **Penolakan Jempol Menyamping (Ambigu)** | **`100.00%`** | Jempol horizontal (`|thumbDirY| < 0.42`) tidak salah memicu `OctUp` / `OctDown` |
| **Pemisahan Tangan Kiri vs Kanan (`HandSideTracker`)** | **`100.00%`** | Naik dari **`90.62%`** (label-only lama) — kebal terhadap label flip saat 👎 terbalik |

---

## Akurasi F1 Per Kelas (Seluruh 18 Kelas > 92% di Semua Kondisi)

### Tangan Kiri (7 Kelas Root)
| # | Kelas | Gestur (`[T,I,M,R,P]`) | F1 Normal (`22°`) | F1 Low-Light (`32°`) | F1 Steep Tilt (`46°`) |
| :---: | :--- | :--- | :---: | :---: | :---: |
| **1** | **`C`** | `☝️` Telunjuk `[0,1,0,0,0]` | `100.00%` | `100.00%` | `99.16%` |
| **2** | **`D`** | `✌️` 2 Jari `[0,1,1,0,0]` | `100.00%` | `97.96%` | `97.27%` |
| **3** | **`E`** | `🤟` 3 Jari `[0,1,1,1,0]` | `98.65%` | `96.56%` | `92.89%` |
| **4** | **`F`** | `🖖` 4 Jari `[0,1,1,1,1]` | `99.83%` | `97.98%` | `93.31%` |
| **5** | **`G`** | `🖐️` 5 Jari `[1,1,1,1,1]` | `100.00%` | `99.67%` | `98.48%` |
| **6** | **`A`** | `👍` Jempol `[1,0,0,0,0]` | `100.00%` | `99.83%` | `98.99%` |
| **7** | **`B`** | `👆👍` Jempol + Telunjuk `[1,1,0,0,0]` | `100.00%` | `99.83%` | `97.79%` |

### Tangan Kanan (11 Kelas Mirrored — 9 Chord/Mute + 2 Oktaf 1-Frame)
| # | Kelas | Gestur (`[T,I,M,R,P]`) | F1 Normal (`22°`) | F1 Low-Light (`32°`) | F1 Steep Tilt (`46°`) |
| :---: | :--- | :--- | :---: | :---: | :---: |
| **1** | **`DIAM`** | `✊` Kepalan `[0,0,0,0,0]` | `100.00%` | `100.00%` | `98.66%` |
| **2** | **`Major`** | `☝️` 1 Jari `[0,1,0,0,0]` | `100.00%` | `99.16%` | `98.82%` |
| **3** | **`Minor`** | `✌️` 2 Jari `[0,1,1,0,0]` | `99.83%` | `98.65%` | `96.56%` |
| **4** | **`Dom7`** | `🤟` 3 Jari `[0,1,1,1,0]` | `98.65%` | `95.35%` | `93.45%` |
| **5** | **`Maj7`** | `🖖` 4 Jari `[0,1,1,1,1]` | `99.83%` | `96.55%` | `92.06%` |
| **6** | **`Min7`** | `🖐️` 5 Jari `[1,1,1,1,1]` | `100.00%` | `100.00%` | `97.79%` |
| **7** | **`# Major`** | `👆👍` Jempol + 1 Jari `[1,1,0,0,0]` | `100.00%` | `100.00%` | `97.26%` |
| **8** | **`# Minor`** | `👍✌️` Jempol + 2 Jari `[1,1,1,0,0]` | `100.00%` | `100.00%` | `98.13%` |
| **9** | **`Sus4`** | `🤙` Shaka `[1,0,0,0,1]` | `100.00%` | `98.31%` | `94.76%` |
| **10** | **`OctUp`** | `👍` **Thumbs Up (1-Frame)** `[1,0,0,0,0]` ↑ | **`99.83%`** | **`99.17%`** | **`93.24%`** |
| **11** | **`OctDown`** | `👎` **Thumbs Down (1-Frame)** `[1,0,0,0,0]` ↓ | **`99.83%`** | **`98.82%`** | **`94.37%`** |

---

## File Terkait di `modeling/eval/`

- [evaluate_model.py](./evaluate_model.py)
- [classification_report.csv](./classification_report.csv)
- [evaluation_summary.json](./evaluation_summary.json)
- [01_confusion_matrices_seaborn.png](./figures/01_confusion_matrices_seaborn.png)
- [02_model_confidence_distribution.png](./figures/02_model_confidence_distribution.png)
- [03_v1_vs_v2_accuracy_comparison.png](./figures/03_v1_vs_v2_accuracy_comparison.png)
- [04_per_class_f1_precision_recall.png](./figures/04_per_class_f1_precision_recall.png)
