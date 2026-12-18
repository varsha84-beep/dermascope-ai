"""Held-out test set evaluation including skin-tone (ITA) and lighting subgroup metrics."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List

import cv2
import numpy as np
import tensorflow as tf
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    top_k_accuracy_score,
)

from ai.dataset import SampleRecord
from ai.preprocessing import preprocess_for_mobilenet


def _subgroup_accuracy(
    records: List[SampleRecord],
    y_true: np.ndarray,
    y_pred: np.ndarray,
    attr: str,
) -> Dict[str, Dict[str, Any]]:
    buckets: Dict[str, List[int]] = {}
    for idx, rec in enumerate(records):
        val = getattr(rec, attr) or "Unknown"
        buckets.setdefault(val, []).append(idx)

    out: Dict[str, Dict[str, Any]] = {}
    for bucket_name, idxs in sorted(buckets.items()):
        if not idxs:
            continue
        sub_true = y_true[idxs]
        sub_pred = y_pred[idxs]
        out[bucket_name] = {
            "sample_count": len(idxs),
            "accuracy": round(float(accuracy_score(sub_true, sub_pred)), 4),
            "macro_f1": round(float(f1_score(sub_true, sub_pred, average="macro", zero_division=0)), 4),
        }
    return out


def evaluate_on_test_split(
    model: tf.keras.Model,
    test_records: List[SampleRecord],
    class_names: List[str],
    dataset_name: str,
    train_count: int,
    val_count: int,
) -> Dict[str, Any]:
    """Run held-out evaluation and produce an honest, reproducible metrics report."""
    label_to_idx = {name: i for i, name in enumerate(class_names)}

    x_rgb_list: List[np.ndarray] = []
    y_true_list: List[int] = []
    valid_records: List[SampleRecord] = []

    for rec in test_records:
        bgr = cv2.imread(rec.filepath)
        if bgr is None:
            continue
        _, rgb_preview = preprocess_for_mobilenet(bgr, apply_clahe=True)
        x_rgb_list.append(rgb_preview)
        y_true_list.append(label_to_idx[rec.label])
        valid_records.append(rec)

    if not valid_records:
        raise ValueError("No readable test images available for evaluation.")

    x_uint8 = np.stack(x_rgb_list, axis=0)
    y_true = np.array(y_true_list, dtype=np.int64)

    test_ds = (
        tf.data.Dataset.from_tensor_slices(x_uint8)
        .batch(32)
        .map(lambda img: (tf.cast(img, tf.float32) / 127.5) - 1.0, num_parallel_calls=tf.data.AUTOTUNE)
        .prefetch(tf.data.AUTOTUNE)
    )
    probs = model.predict(test_ds, verbose=0)
    y_pred = np.argmax(probs, axis=1)

    top_k = min(3, len(class_names))
    top3_acc = float(
        top_k_accuracy_score(y_true, probs, k=top_k, labels=list(range(len(class_names))))
    )

    report_dict = classification_report(
        y_true,
        y_pred,
        labels=list(range(len(class_names))),
        target_names=class_names,
        output_dict=True,
        zero_division=0,
    )
    cm = confusion_matrix(y_true, y_pred, labels=list(range(len(class_names)))).tolist()

    return {
        "model_trained": True,
        "evaluated_at_utc": datetime.now(timezone.utc).isoformat(),
        "architecture": "MobileNetV2 (ImageNet transfer learning)",
        "dataset_name": dataset_name,
        "class_names": class_names,
        "splits": {
            "train_samples": train_count,
            "validation_samples": val_count,
            "test_samples": len(valid_records),
            "leakage_guard": "Group-disjoint & SHA-256 deduplicated splits",
        },
        "overall_metrics": {
            "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
            "top_3_accuracy": round(top3_acc, 4),
            "balanced_accuracy": round(float(balanced_accuracy_score(y_true, y_pred)), 4),
            "macro_precision": round(float(precision_score(y_true, y_pred, average="macro", zero_division=0)), 4),
            "macro_recall": round(float(recall_score(y_true, y_pred, average="macro", zero_division=0)), 4),
            "macro_f1": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
            "weighted_f1": round(float(f1_score(y_true, y_pred, average="weighted", zero_division=0)), 4),
        },
        "per_class_metrics": {
            cls: {
                "precision": round(float(report_dict[cls]["precision"]), 4),
                "recall": round(float(report_dict[cls]["recall"]), 4),
                "f1_score": round(float(report_dict[cls]["f1-score"]), 4),
                "support": int(report_dict[cls]["support"]),
            }
            for cls in class_names
        },
        "confusion_matrix": cm,
        "subgroup_fairness": {
            "by_ita_skin_tone": _subgroup_accuracy(valid_records, y_true, y_pred, "ita_band"),
            "by_illumination": _subgroup_accuracy(valid_records, y_true, y_pred, "luminance_band"),
        },
        "limitations": [
            "Model predictions represent statistical visual similarity to dataset categories, not a medical diagnosis.",
            "Performance may degrade on smartphone photographs taken under harsh flash, motion blur, or extreme low light.",
            "Subgroup accuracy can vary across skin tones if underrepresented in the training distribution; inspect ITA subgroup scores above.",
            "A single 2D photograph cannot capture lesion depth, palpation, patient symptoms, or full clinical history.",
        ],
    }
