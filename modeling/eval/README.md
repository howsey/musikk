# Model Evaluation & Confidence Visualization (`modeling/eval`)

Subfolder ini berisi pipeline evaluasi terpisah berbasis **Python (`NumPy`, `Matplotlib`, `Seaborn`)** untuk menguji akurasi klasifikasi, ketahanan kemiringan 3D (*Z-axis tilt*), dan kalibrasi *confidence* dari model AI **Aether Gesture Synth** (**Mode Mirror**: Tangan Kiri 7 Kelas Root + Tangan Kanan 9 Kelas Harmoni & Mute dengan gaya **Shaka 🤙 = Sus4**).

## Struktur File

- `evaluate_model.py` — Skrip evaluasi Monte Carlo 3D (19.200+ sampel pose 3D) yang menguji `MediaPipe Hands (TFLite)` + `gestureDetector.js` (v2 3D World Landmarks + Signed Metacarpal Projection + Gaussian RBF Softmax vs v1 Legacy 2D Ratio).
- `model_eval_seaborn_report.md` — Laporan lengkap beserta tabel metrik per kelas dan seluruh grafik evaluasi.
- `classification_report.csv` — Tabel metrik lengkap (*Precision*, *Recall*, *F1-Score*, *Support*) untuk seluruh 7 kelas kiri dan 9 kelas kanan di 4 kondisi kamera.
- `evaluation_summary.json` — Ringkasan akurasi, Macro-F1, dan tingkat penolakan kepalan tangan kiri (*Left-Fist Ignored Rate*).
- `figures/`
  - `01_confusion_matrices_seaborn.png` — *Confusion Matrix* Seaborn berdampingan untuk Tangan Kiri (7 Kelas Root `C–B`, kepalan tangan diabaikan) & Tangan Kanan (9 Kelas: `DIAM`, `Major`, `Minor`, `Dom7`, `Maj7`, `Min7`, `#Maj`, `#Min`, `Sus4` Shaka).
  - `02_model_confidence_distribution.png` — Visualisasi *Confidence* Model (Violin Plot distribusi *Neural TFLite*, *3D Pose RBF*, & *Fused Confidence*, Heatmap *Softmax Posterior* 9 kelas tangan kanan `P(y|x)`, serta *Reliability Calibration Diagram* / ECE).
  - `03_v1_vs_v2_accuracy_comparison.png` — Grafik lonjakan akurasi v1 vs v2 (>97%–100%) dan kurva ketahanan sudut kemiringan kamera `0°–55°`.
  - `04_per_class_f1_precision_recall.png` — Grafik batang *Precision*, *Recall*, dan *F1-Score* untuk setiap kelas gestur (seluruh kelas >90%).

## Cara Menjalankan Ulang

```bash
python modeling/eval/evaluate_model.py
```
