# DermaScope AI — Understand Your Skin Through Science

DermaScope AI is a full-stack educational skin observation and cutaneous biology platform built with **React**, **Python / Flask**, **OpenCV**, **TensorFlow / Keras (MobileNetV2 + Grad-CAM)**, and **SQLite**.

> **Medical Disclaimer:** DermaScope AI is an educational observation and biology exploration tool. It **never** diagnoses diseases, recommends prescription treatments, or claims clinical certainty from photographs. Always consult a qualified dermatologist or healthcare professional for skin concerns.

---

## Project Architecture

```
bio/
├── frontend/               # React + Vite web application (Sage & botanical health-tech UI)
├── backend/                # Flask REST + SSE API, upload security, EXIF stripping, SQLite CRUD
├── ai/                     # OpenCV quality diagnostics, CLAHE preprocessing, MobileNetV2, Grad-CAM, leakage-free training/eval
├── dataset/                # Ethically sourced dataset guide & metadata schema
├── models/                 # Trained MobileNetV2 weights & held-out evaluation JSON (created by ai.train)
├── database/               # Runtime SQLite database (dermascope.db)
└── storage/private_uploads # Non-public private image storage (0700 dir / 0600 files)
```

---

## Key Features & Integrity Guarantees

1. **AI Skin Scanner & Quality Diagnostics**
   - Drag-and-drop & file browse (`JPEG`, `PNG`, `WEBP`, ≤ 10 MB)
   - Interactive canvas cropper before submission
   - Real OpenCV quality checks: resolution, Laplacian blur variance, CIE $L^*a^*b^*$ luminance & exposure, dynamic contrast, and Individual Typology Angle (ITA) band
   - Server-Sent Events (`/api/analyze/stream`) reflecting actual backend execution stages

2. **Honest MobileNetV2 Inference & Grad-CAM**
   - Never fabricates predictions or synthetic performance metrics when trained weights are absent (`status: "training_pending"`)
   - When trained on a documented dataset via `python -m ai.train`, executes real TensorFlow MobileNetV2 inference, uncertainty/entropy gating (`inconclusive` when uncertain or low quality), and real `GradientTape` Grad-CAM overlays

3. **Leakage-Free Dataset & Fairness Evaluation Pipeline**
   - Deduplicates images by SHA-256 hash
   - Uses `StratifiedGroupKFold` on `lesion_id` / `patient_id` so the same lesion never spans train/val/test
   - Reports overall metrics, confusion matrix, and subgroup performance across ITA skin-tone bands and lighting conditions

4. **Security & Privacy**
   - Strict extension + Pillow `verify()` validation
   - Automatic EXIF GPS/device metadata stripping on decode
   - History storage is opt-in; deleting a report removes both the SQLite row and its private PNG files

---

## Running Locally

### 1. Backend (Flask + AI)
```bash
cd /Users/varsha/Desktop/bio
.venv/bin/python -m backend.app
```
Runs on `http://127.0.0.1:5001`.

### 2. Frontend (React + Vite)
```bash
export PATH="/Users/varsha/.nodejs/bin:$PATH"
cd /Users/varsha/Desktop/bio/frontend
npm run dev
```
Runs on `http://127.0.0.1:5173` (proxying `/api` to Flask on port `5001`).

### 3. Training MobileNetV2 on a Documented Dataset
See [dataset/README.md](dataset/README.md) for preparing HAM10000 / ISIC / Fitzpatrick17k / class folders, then run:
```bash
.venv/bin/python -m ai.train \
  --dataset-dir dataset/raw \
  --dataset-name HAM10000 \
  --metadata-csv dataset/raw/HAM10000_metadata.csv
```
Once complete, `models/dermascope_mobilenetv2.keras` and `models/evaluation_metrics.json` are automatically loaded by the backend.
