# VocalSign v3 — Arsitektur Model AI, Dataset, Metrik Evaluasi & Workflow Teknikal

Dokumen ini merangkum arsitektur lengkap model *computer vision* dan *audio synthesis* pada **VocalSign v3** — mulai dari model *pretrained*, dataset evaluasi, mekanisme klasifikasi tangan menjadi suara, metrik evaluasi, hingga *workflow* langkah demi langkahnya.

---

## 1. Model Pretrained & Dataset yang Digunakan

### A. Model Pretrained (Ekstraksi Titik Tangan)
VocalSign menggunakan **MediaPipe Hands Full (`@mediapipe/hands`, `modelComplexity: 1`)** berbasis TensorFlow Lite dengan arsitektur *two-stage pipeline*:
1. **Palm Detector (*BlazePalm SSD*)**: Mendeteksi lokasi *bounding box* telapak tangan pada setiap *frame* video (`minDetectionConfidence = 0.65`).
2. **3D Hand Landmark CNN** ([hand_landmark_full.tflite](../../frontend/public/@mediapipe/hands/hand_landmark_full.tflite), `5,48 MB`, `minTrackingConfidence = 0.60`): Memprediksi **21 titik koordinat 2.5D layar (`multiHandLandmarks`)**, **21 titik koordinat metrik 3D nyata (`multiHandWorldLandmarks`)**, serta label dan skor *handedness* (`Left` / `Right`).

- **Dataset Pretrain (Google Research)**: Model *pretrained* ini dilatih oleh Google pada **~30.000+ citra tangan dunia nyata** yang dianotasi 21 titik bersama **dataset tangan sintetis 3D** dengan variasi sudut kamera, ukuran tangan, oklusi jari, dan pencahayaan. Karena itu, deteksi landmark berjalan *zero-shot* secara *real-time* di browser tanpa perlu melatih ulang CNN.

### B. Dataset Evaluasi Project VocalSign
Untuk mengevaluasi performa *classifier* di atas landmark MediaPipe secara terukur, skrip [evaluate_model.py](../eval/evaluate_model.py) menghasilkan **dataset uji pose biomekanik 3D berpasangan** (`screen` + `world` 3D):
- **21.600+ sampel pose berpasangan** (`300` sampel × `18` kelas × `4` kondisi):
  - **7 Kelas Tangan Kiri (Root)**: `C`, `D`, `E`, `F`, `G`, `A`, `B`
  - **11 Kelas Tangan Kanan (Mirrored)**: `DIAM` (Mute), `Major`, `Minor`, `Dom7`, `Maj7`, `Min7`, `#Maj`, `#Min`, `Sus4` (`🤙 Shaka`), `OctUp` (`👍 Thumbs Up`), `OctDown` (`👎 Thumbs Down`)
- **4 Kondisi Pengujian**:
  1. *Ideal Studio* (`σ = 0.010`, kemiringan `12°`)
  2. *Normal Webcam* (`σ = 0.018`, kemiringan `22°`)
  3. *Low Light / Blur* (`σ = 0.028`, kemiringan `32°`)
  4. *Steep Tilt 46°* (`σ = 0.036`, kemiringan `46°`)
- **Skenario Uji Keamanan & Pemisahan Tangan**:
  - **Kepalan Kiri** (`300` sampel/kondisi) untuk memastikan kepalan kiri selalu diabaikan (`IGNORED`).
  - **7 Pose Tidak Valid / Out-of-Distribution (OOD)** + **Jempol Menyamping Ambigu** (`~1.800` sampel) untuk menguji penolakan gerakan acak.
  - **600 langkah simulasi pemisahan Tangan Kiri vs Kanan** (termasuk `18%` simulasi *label flip* MediaPipe saat tangan terbalik `👎` atau miring ekstrem).

---

## 2. Model & Mesin yang Mengubah Gerakan Tangan Menjadi Suara

VocalSign menggabungkan **Computer Vision Pretrained + Lightweight 3D Prototype Classifier (< 0,04 ms/frame) + Real-Time Web Audio DSP**:

1. **Pemisah Tangan Kiri vs Kanan (`HandSideTracker`)** — [gestureDetector.js](../src/gestureDetector.js)
   - Menggabungkan 3 sinyal (*fused voting*): **zona spasial X (`selfieMode: true` mirror)** + **kontinuitas posisi antar-frame (`350 ms`)** + **skor handedness MediaPipe**. Tahan terhadap *label flip* saat hanya 1 tangan di layar atau saat tangan dibalik untuk `👎 Thumbs Down`.
2. **Stabilisasi Kinematik (`1-Euro Filter`)** — [oneEuroFilter.js](../../frontend/src/oneEuroFilter.js)
   - Meredam getaran mikro (*jitter*) pada 21 titik 2D, 21 titik 3D World, serta nilai ketinggian sumbu-Y untuk *Filter Cutoff* secara adaptif.
3. **Classifier Gestur 3D v3 (RBF Softmax + Strict 3-Part OOD Gate)** — [gestureDetector.js](../src/gestureDetector.js)
   - **Ekstraksi Fitur 3D Invarian Rotasi**:
     - *Signed 3D Metacarpal Projection* dengan kalibrasi khusus jari kelingking (`palmScale = 0.27`, jari lain `0.36`).
     - *Long-Ray Bone Cosine* antar segmen tulang.
     - *Schmitt-Trigger Hysteresis* per jari (`ON ≥ 0.58`, `OFF < 0.42`) dan arah vertikal jempol `thumbDirY` (`≤ -0.42` untuk `👍`, `≥ +0.42` untuk `👎`).
   - **Klasifikasi**: *Weighted Gaussian RBF Softmax* (`γ = 18.0`) terhadap 7 prototipe Kiri dan 10 prototipe Kanan (yang memecah `ThumbCtrl` menjadi `OctUp` / `OctDown`).
   - **Strict 3-Part OOD Gate**: Pose acak/tidak valid langsung ditolak (`IGNORED` / `null`) apabila gagal memenuhi salah satu dari:
     - `bestDist ≤ 0.385`
     - `maxFingerErr ≤ 0.66`
     - `posterior ≥ 0.60`
     - `margin (P1 - P2) ≥ 0.18`
   - **Temporal Consensus**: `GestureStabilizer` (`4 frame` konsisten untuk ganti root, chord, atau oktaf; `3 frame` untuk mute `DIAM`) + *single-shot re-arm latch* pada `👍/👎` agar oktaf tidak melompat ganda.
4. **Teori Musik & Sintesis Suara** — [musicTheory.js](../../frontend/src/musicTheory.js), [audioEngine.js](../../frontend/src/audioEngine.js), [soundLab.js](../../frontend/src/soundLab.js)
   - Memetakan `(root, isSharp, quality, octave)` menjadi nada chord polifonik (`Major`, `Minor`, `Dom7`, `Maj7`, `Min7`, `Sus4`) lalu memainkannya secara *gapless* via **Tone.js (Web Audio API)** — mendukung preset synth maupun **Custom Voice Autotune Sampler** (deteksi pitch **ACF2+ Autocorrelation** ke `C–B`) dengan modulasi *Low-Pass Filter Cutoff* dari ketinggian tangan kanan.

---

## 3. Metrik Evaluasi yang Digunakan

Seluruh metrik dieksekusi di [evaluate_model.py](../eval/evaluate_model.py) dan disimpan ke [evaluation_summary.json](../eval/evaluation_summary.json) serta [classification_report.csv](../eval/classification_report.csv):

| Metrik Evaluasi | Tujuan Pengukuran | Hasil VocalSign v3 |
|---|---|---|
| **Overall Accuracy (%)** | Ketepatan klasifikasi total per skenario | Studio `100.0% / 99.94%`, Normal `99.57% / 99.64%`, Low-Light `97.90% / 97.70%`, Tilt 46° `94.57% / 93.03%` |
| **Precision, Recall, F1 & Macro F1** | Memastikan tidak ada kelas yang lemah | Seluruh 18 kelas **`> 92.06%` F1** di semua kondisi (`Macro F1 46°`: Kiri `96.84%`, Kanan `95.92%`) |
| **Confusion Matrix (Row Recall)** | Melihat pola salah tebak antar-kelas | Hampir `0%` *off-diagonal error*; pose ekstrem masuk `IGNORED` |
| **Confidence Distribution & ECE (%)** | Mengukur kalibrasi skor keyakinan (*Neural*, *3D Pose*, *Fused*) | Tervisualisasi di [02_model_confidence_distribution.png](../eval/figures/02_model_confidence_distribution.png) |
| **Tilt Robustness Sweep (`0°–55°`)** | Menguji ketahanan terhadap kemiringan kamera vs baseline v1 | Tetap `> 93%` di 46° (vs baseline v1 `< 27%`) |
| **OOD Invalid-Pose Rejection Rate (%)** | Ketahanan menolak gerakan acak / tidak terdaftar | Kiri **`99.64%`**, Kanan **`99.05%`**, Jempol menyamping **`100.0%`** |
| **Left vs Right Separation Accuracy (%)** | Ketahanan pemisahan tangan terhadap *label flip* | **`100.0%`** (naik dari `90.62%` metode lama) |

---

## 4. Workflow Step-by-Step Teknikal (End-to-End Pipeline)

```text
[1. Webcam Mirror Input (60 FPS, selfieMode: true)]
          │
          ▼
[2. MediaPipe Hands Full (TFLite: BlazePalm SSD → 21 Landmark 2D + 3D World)]
          │
          ▼
[3. HandSideTracker (Fusi Zona Spasial X + Kontinuitas 350ms + Handedness)]
          ├──► Tangan Kiri (Root)                  └──► Tangan Kanan (Chord / Mute / Octave / Tone)
          ▼                                             ▼
[4. 1-Euro Kinematic Smoothing (2D & 3D World + Y-Cutoff Filter)]
          │
          ▼
[5. Ekstraksi Fitur 3D Invarian Rotasi]
    • Proyeksi Metakarpal 3D (kalibrasi kelingking 0.27) + Long-Ray Bone Cosine
    • Schmitt-Trigger Hysteresis (ON ≥ 0.58, OFF < 0.42) + arah jempol thumbDirY
          │
          ▼
[6. Weighted Gaussian RBF Softmax + Strict 3-Part OOD Gate]
    • Cek RMS ≤ 0.385, maxFingerErr ≤ 0.66, posterior ≥ 0.60, margin ≥ 0.18
    • Jika gagal → ditolak (Hold chord terakhir, tidak membunyikan nada salah)
    • Jika ThumbCtrl kanan → cek thumbDirY (≤ -0.42 = 👍 Oct+1, ≥ +0.42 = 👎 Oct-1)
          │
          ▼
[7. Temporal Stabilizer & Octave Re-Arm Latch]
    • 4 frame konsisten untuk Root / Chord / Oktaf; 3 frame untuk DIAM (Mute)
    • Latch 1× per pose 👍/👎 (membekukan chord & cutoff selama ubah oktaf)
          │
          ▼
[8. Music Theory Mapper → Tone.js Web Audio / Custom Voice Autotune Sampler]
    • (Root, #, Quality, Octave) → Voicing MIDI/Frekuensi + Modulasi Filter Cutoff (Y)
    • Output audio polifonik real-time + visualisasi OLED, Keybed & Maskot
```

### Ringkasan Alur per Langkah
1. **Akuisisi Video Mirror**: Frame webcam `60 FPS` dibalik horizontal (`selfieMode: true`) sehingga kiri/kanan layar sesuai dengan tangan pengguna.
2. **Deteksi 21 Titik Landmark**: `MediaPipe Hands Full` mengekstrak koordinat layar 2D, koordinat metrik 3D (`multiHandWorldLandmarks`), dan skor *handedness*.
3. **Pelacakan Sisi Tangan (`HandSideTracker`)**: Menetapkan tangan kiri vs kanan menggunakan fusi zona X, posisi historis `350 ms`, dan label MediaPipe agar anti-tertukar.
4. **Smoothing Kinematik (`1-Euro Filter`)**: Menghaluskan jitter tanpa menambah *lag* saat tangan bergerak cepat.
5. **Ekstraksi Vektor Aktivasi 5 Jari**: Menghitung skor aktivasi kontinu `[0..1]` per jari dalam ruang 3D yang tahan terhadap kemiringan tangan hingga `46°`.
6. **Klasifikasi & Validasi Ketat (OOD Gate)**: Menghitung jarak ke prototipe lewat *Gaussian RBF Softmax*; jika melampaui ambang batas atau ambigu, pose ditolak dan status nada/chord sebelumnya tetap ditahan.
7. **Konsensus Temporal & Kontrol Oktaf**: Membutuhkan `4 frame` berturut-turut (`3 frame` untuk `DIAM`) untuk mengonfirmasi perubahan; pose `👍`/`👎` memicu kenaikan/penurunan oktaf `1×` per gestur sambil mengunci chord dan *filter cutoff*.
8. **Sintesis Audio Real-Time**: Teori musik memetakan `(Root, #, Quality, Octave)` ke nada polifonik yang dimainkan `Tone.js` dengan modulasi *Low-Pass Filter* dari ketinggian tangan kanan.
