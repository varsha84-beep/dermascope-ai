# DermaScope AI — Dataset Documentation & Ethics

DermaScope AI is designed to train on **documented, ethically sourced, peer-reviewed dermatological image datasets** with explicit group-level data splitting and skin-tone fairness auditing.

## Recommended Ethically Sourced Public Datasets

1. **HAM10000 ("Human Against Machine with 10000 training images")**
   - Source: Tschandl et al. (2018), *Scientific Data* / ISIC Archive.
   - License: CC BY-NC 4.0 (research & educational use).
   - Contains 10,015 dermatoscopic images across 7 categories (`nv`, `mel`, `bkl`, `bcc`, `akiec`, `vasc`, `df`) with `lesion_id` metadata to prevent multiple images of the same lesion from leaking across train and test splits.

2. **ISIC Archive (International Skin Imaging Collaboration)**
   - Source: https://www.isic-archive.com/
   - De-identified clinical and dermatoscopic images with documented metadata and open educational licensing.

3. **Fitzpatrick17k**
   - Source: Groh et al. (2021), *CVPR Workshop on Skin Image Analysis*.
   - Includes Fitzpatrick skin-type annotations (I–VI) enabling explicit skin-tone fairness evaluation alongside DermaScope AI's automated CIE $L^*a^*b^*$ Individual Typology Angle (ITA) auditing.

4. **PAD-UFES-20**
   - Source: Pacheco et al. (2020), *Data in Brief*.
   - Smartphone-captured clinical skin lesion images (closer to real-world camera uploads) with patient-level IDs.

## Preventing Data Leakage

`ai/dataset.py` enforces three safeguards before training:
1. **SHA-256 Deduplication**: Identical image files are deduplicated across the entire dataset.
2. **Group-Disjoint Splitting**: `StratifiedGroupKFold` groups by `lesion_id` (or `patient_id`) so multiple views of the same lesion/patient never appear in both training and test splits.
3. **Held-out Test Evaluation**: `ai/evaluate.py` computes overall metrics plus subgroup accuracy/macro-F1 broken down by ITA skin-tone band and illumination level.

## Expected Directory Structure

### Option A: CSV Metadata Layout (e.g. HAM10000)
```
dataset/raw/
├── HAM10000_metadata.csv
├── HAM10000_images_part_1/
│   └── ISIC_0024306.jpg
└── HAM10000_images_part_2/
    └── ...
```

### Option B: Class-Folder Layout
```
dataset/raw/
├── uniform_pigmented_pattern/
├── erythematous_inflammatory_pattern/
├── keratotic_scaling_pattern/
└── ...
```
