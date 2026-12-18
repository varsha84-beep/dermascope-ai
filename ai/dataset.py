"""Leakage-free dataset loading and stratified splitting for DermaScope AI.

Supports:
1. Metadata CSV + images directory (e.g. HAM10000 / ISIC / Fitzpatrick17k style),
   enforcing group-level separation by `lesion_id` or `patient_id` so multiple
   photographs of the same lesion or individual never cross train/val/test boundaries.
2. Class-per-subdirectory layout (`dataset_dir/<class_name>/*.jpg`).

Also computes exact file SHA-256 deduplication across splits and records CIE L*a*b*
ITA skin-tone bands and luminance metadata for fairness auditing.
"""

from __future__ import annotations

import csv
import hashlib
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np
from sklearn.model_selection import StratifiedGroupKFold, StratifiedShuffleSplit

from ai.preprocessing import assess_image_quality


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


@dataclass
class SampleRecord:
    filepath: str
    label: str
    group_id: str
    sha256: str
    ita_band: str
    luminance_band: str
    metadata_tone: Optional[str] = None


def _file_sha256(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _luminance_band(mean_l: float) -> str:
    if mean_l < 35.0:
        return "Low Illumination (L* < 35)"
    if mean_l > 75.0:
        return "Bright Illumination (L* > 75)"
    return "Balanced Illumination (35 <= L* <= 75)"


def _resolve_image_path(images_dir: Path, image_id: str) -> Optional[str]:
    direct = images_dir / image_id
    if direct.is_file():
        return str(direct)
    for ext in IMAGE_EXTENSIONS:
        candidate = images_dir / f"{image_id}{ext}"
        if candidate.is_file():
            return str(candidate)
    # Search one level of subdirectories (e.g. HAM10000_images_part_1 / part_2)
    for sub in images_dir.iterdir():
        if sub.is_dir():
            sub_direct = sub / image_id
            if sub_direct.is_file():
                return str(sub_direct)
            for ext in IMAGE_EXTENSIONS:
                candidate = sub / f"{image_id}{ext}"
                if candidate.is_file():
                    return str(candidate)
    return None


def load_dataset_records(
    dataset_dir: str,
    metadata_csv: Optional[str] = None,
    image_col: str = "image_id",
    label_col: str = "dx",
    group_col: str = "lesion_id",
    tone_col: Optional[str] = "fitzpatrick_scale",
    min_samples_per_class: int = 10,
    compute_image_stats: bool = True,
) -> List[SampleRecord]:
    """Load and deduplicate dataset records from CSV or directory hierarchy."""
    root = Path(dataset_dir)
    if not root.exists():
        raise FileNotFoundError(f"Dataset directory not found: {dataset_dir}")

    raw_items: List[Tuple[str, str, str, Optional[str]]] = []

    if metadata_csv:
        csv_path = Path(metadata_csv)
        if not csv_path.is_file():
            raise FileNotFoundError(f"Metadata CSV not found: {metadata_csv}")
        with open(csv_path, "r", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for idx, row in enumerate(reader):
                img_id = (row.get(image_col) or "").strip()
                label = (row.get(label_col) or "").strip()
                if not img_id or not label:
                    continue
                resolved = _resolve_image_path(root, img_id)
                if not resolved:
                    continue
                group_val = (row.get(group_col) or "").strip() or f"row_{idx}_{img_id}"
                tone_val = (row.get(tone_col) or "").strip() if tone_col and tone_col in row else None
                raw_items.append((resolved, label, group_val, tone_val))
    else:
        for class_dir in sorted(root.iterdir()):
            if not class_dir.is_dir() or class_dir.name.startswith("."):
                continue
            label = class_dir.name
            for file_path in sorted(class_dir.rglob("*")):
                if file_path.is_file() and file_path.suffix.lower() in IMAGE_EXTENSIONS:
                    # Use parent folder + stem as isolated group ID if no metadata CSV exists
                    group_val = f"{label}_{file_path.stem}"
                    raw_items.append((str(file_path), label, group_val, None))

    if not raw_items:
        raise ValueError(
            "No valid image samples found. Check dataset directory structure or CSV column names."
        )

    # Deduplicate identical image bytes to guarantee zero exact-duplicate leakage
    seen_hashes: set[str] = set()
    records: List[SampleRecord] = []
    class_counts: Dict[str, int] = {}

    for filepath, label, group_id, tone_val in raw_items:
        digest = _file_sha256(filepath)
        if digest in seen_hashes:
            continue
        seen_hashes.add(digest)

        ita_band = "Unknown"
        lum_band = "Unknown"
        if compute_image_stats:
            bgr = cv2.imread(filepath)
            if bgr is None:
                continue
            qm = assess_image_quality(bgr)
            ita_band = qm.ita_tone_band
            lum_band = _luminance_band(qm.mean_luminance)

        records.append(
            SampleRecord(
                filepath=filepath,
                label=label,
                group_id=group_id,
                sha256=digest,
                ita_band=ita_band,
                luminance_band=lum_band,
                metadata_tone=tone_val,
            )
        )
        class_counts[label] = class_counts.get(label, 0) + 1

    # Filter out ultra-sparse classes that cannot be reliably stratified
    valid_labels = {lbl for lbl, count in class_counts.items() if count >= min_samples_per_class}
    filtered = [r for r in records if r.label in valid_labels]
    if len(valid_labels) < 2:
        raise ValueError(
            f"At least 2 classes with >= {min_samples_per_class} samples are required. "
            f"Found counts: {class_counts}"
        )
    return filtered


def split_dataset_leakage_free(
    records: List[SampleRecord],
    test_size: float = 0.15,
    val_size: float = 0.15,
    seed: int = 42,
) -> Tuple[List[SampleRecord], List[SampleRecord], List[SampleRecord], List[str]]:
    """Split records into (train, val, test) keeping groups strictly disjoint.

    Uses StratifiedGroupKFold when multiple samples share a group_id (e.g. multiple
    images of the same lesion/patient), falling back to StratifiedShuffleSplit when
    every sample has a unique group_id.
    """
    labels = sorted({r.label for r in records})
    label_to_idx = {lbl: i for i, lbl in enumerate(labels)}

    y = np.array([label_to_idx[r.label] for r in records])
    groups = np.array([r.group_id for r in records])
    indices = np.arange(len(records))

    has_shared_groups = len(set(groups)) < len(groups)

    if has_shared_groups:
        n_splits_test = max(2, int(round(1.0 / test_size)))
        sgkf_test = StratifiedGroupKFold(n_splits=n_splits_test, shuffle=True, random_state=seed)
        trainval_idx, test_idx = next(sgkf_test.split(indices, y, groups))

        rel_val = val_size / max(1e-6, (1.0 - test_size))
        n_splits_val = max(2, int(round(1.0 / rel_val)))
        sgkf_val = StratifiedGroupKFold(n_splits=n_splits_val, shuffle=True, random_state=seed + 1)
        rel_train_idx, rel_val_idx = next(
            sgkf_val.split(trainval_idx, y[trainval_idx], groups[trainval_idx])
        )
        train_idx = trainval_idx[rel_train_idx]
        val_idx = trainval_idx[rel_val_idx]
    else:
        sss_test = StratifiedShuffleSplit(n_splits=1, test_size=test_size, random_state=seed)
        trainval_idx, test_idx = next(sss_test.split(indices, y))

        rel_val = val_size / max(1e-6, (1.0 - test_size))
        sss_val = StratifiedShuffleSplit(n_splits=1, test_size=rel_val, random_state=seed + 1)
        rel_train_idx, rel_val_idx = next(sss_val.split(trainval_idx, y[trainval_idx]))
        train_idx = trainval_idx[rel_train_idx]
        val_idx = trainval_idx[rel_val_idx]

    train_records = [records[i] for i in train_idx]
    val_records = [records[i] for i in val_idx]
    test_records = [records[i] for i in test_idx]

    # Hard assertion against group or hash leakage
    train_groups = {r.group_id for r in train_records}
    val_groups = {r.group_id for r in val_records}
    test_groups = {r.group_id for r in test_records}
    assert train_groups.isdisjoint(test_groups), "Data leakage detected between train and test groups!"
    assert train_groups.isdisjoint(val_groups), "Data leakage detected between train and val groups!"
    assert val_groups.isdisjoint(test_groups), "Data leakage detected between val and test groups!"

    train_hashes = {r.sha256 for r in train_records}
    test_hashes = {r.sha256 for r in test_records}
    assert train_hashes.isdisjoint(test_hashes), "Exact image duplicate leaked across train and test!"

    return train_records, val_records, test_records, labels
