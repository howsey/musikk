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

## Ringkasan Metrik Evaluasi (21.600+ Sampel Pose 3D + Benchmark OOD & Kiri/Kanan)

| Kondisi Pengujian | Tangan Kiri v3 (`7 Kelas C–B`) | Tangan Kanan v3 (`11 Kelas · 👍/👎 Oct`) | Macro F1 (Kiri / Kanan) | Kepalan Kiri Diabaikan |
| :--- | :---: | :---: | :---: | :---: |
| **Ideal Studio (`σ=0.010, 12°`)** | **`100.00%`** | **`99.94%`** | `100.00% / 99.97%` | `100.00%` |
| **Normal Webcam (`σ=0.018, 22°`)** | **`99.57%`** | **`99.64%`** | `99.78% / 99.82%` | `100.00%` |
| **Low Light / Blur (`σ=0.028, 32°`)** | **`97.90%`** | **`97.70%`** | `98.83% / 98.73%` | `100.00%` |
| **Steep Tilt 46° (`σ=0.036, 46°`)** | **`94.57%`** | **`93.03%`** | `96.84% / 95.92%` | `99.67%` |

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
