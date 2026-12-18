"""CLI training pipeline for DermaScope AI MobileNetV2 skin characteristic classifier.

Usage example:
    python -m ai.train --dataset-dir dataset/raw --dataset-name HAM10000 \
        --metadata-csv dataset/raw/HAM10000_metadata.csv
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List

import cv2
import numpy as np
import tensorflow as tf
from sklearn.utils.class_weight import compute_class_weight

from ai.dataset import SampleRecord, load_dataset_records, split_dataset_leakage_free
from ai.evaluate import evaluate_on_test_split
from ai.inference import EVALUATION_PATH, METADATA_PATH, MODEL_PATH, MODELS_DIR, clear_model_cache
from ai.model_builder import build_mobilenetv2_classifier, unfreeze_top_backbone_layers
from ai.preprocessing import preprocess_for_mobilenet


def _build_tf_dataset(
    records: List[SampleRecord],
    class_names: List[str],
    batch_size: int = 32,
    augment: bool = False,
) -> tf.data.Dataset:
    label_to_idx = {name: i for i, name in enumerate(class_names)}

    x_items: List[np.ndarray] = []
    y_items: List[int] = []
    for rec in records:
        bgr = cv2.imread(rec.filepath)
        if bgr is None:
            continue
        _, rgb_preview = preprocess_for_mobilenet(bgr, apply_clahe=True)
        x_items.append(rgb_preview)
        y_items.append(label_to_idx[rec.label])

    # Keep uint8 (4x lower RAM on 8GB machines) and scale to [-1, 1] inside tf.data
    x_arr = np.stack(x_items, axis=0)
    y_arr = np.array(y_items, dtype=np.int32)

    ds = tf.data.Dataset.from_tensor_slices((x_arr, y_arr))
    if augment:
        ds = ds.shuffle(buffer_size=min(len(x_arr), 4096), seed=42)
        aug_layer = tf.keras.Sequential(
            [
                tf.keras.layers.RandomFlip("horizontal_and_vertical"),
                tf.keras.layers.RandomRotation(0.15),
                tf.keras.layers.RandomZoom(0.20),
                tf.keras.layers.RandomContrast(0.12),
                tf.keras.layers.RandomBrightness(0.10),
            ]
        )

        def _aug_and_scale(img: tf.Tensor, lbl: tf.Tensor):
            f_img = tf.cast(img, tf.float32)
            f_img = aug_layer(f_img, training=True)
            f_img = tf.clip_by_value(f_img, 0.0, 255.0)
            return (f_img / 127.5) - 1.0, lbl

        ds = ds.batch(batch_size).map(_aug_and_scale, num_parallel_calls=tf.data.AUTOTUNE)
    else:
        ds = ds.batch(batch_size).map(
            lambda img, lbl: ((tf.cast(img, tf.float32) / 127.5) - 1.0, lbl),
            num_parallel_calls=tf.data.AUTOTUNE,
        )
    return ds.prefetch(tf.data.AUTOTUNE)


def train_pipeline(
    dataset_dir: str,
    dataset_name: str,
    metadata_csv: str | None = None,
    image_col: str = "image_id",
    label_col: str = "dx",
    group_col: str = "lesion_id",
    epochs_head: int = 10,
    epochs_finetune: int = 15,
    batch_size: int = 32,
    fine_tune_at: int = 100,
    confidence_threshold: float | None = None,
) -> Dict[str, object]:
    print(f"[DermaScope AI] Loading dataset from {dataset_dir}...")
    records = load_dataset_records(
        dataset_dir=dataset_dir,
        metadata_csv=metadata_csv,
        image_col=image_col,
        label_col=label_col,
        group_col=group_col,
    )
    train_rec, val_rec, test_rec, class_names = split_dataset_leakage_free(records)
    print(
        f"[DermaScope AI] Classes ({len(class_names)}): {class_names}\n"
        f"[DermaScope AI] Leakage-free split -> train={len(train_rec)}, val={len(val_rec)}, test={len(test_rec)}"
    )

    train_ds = _build_tf_dataset(train_rec, class_names, batch_size=batch_size, augment=True)
    val_ds = _build_tf_dataset(val_rec, class_names, batch_size=batch_size, augment=False)

    label_to_idx = {c: i for i, c in enumerate(class_names)}
    y_train = np.array([label_to_idx[r.label] for r in train_rec])
    weights_arr = compute_class_weight(
        class_weight="balanced",
        classes=np.arange(len(class_names)),
        y=y_train,
    )
    # Dampen extreme weights via sqrt and clamp so rare classes are lifted without destabilizing training
    smoothed_weights = np.clip(np.sqrt(weights_arr), 0.5, 4.0)
    class_weights = {i: float(w) for i, w in enumerate(smoothed_weights)}

    model = build_mobilenetv2_classifier(num_classes=len(class_names))
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    early_stop_head = tf.keras.callbacks.EarlyStopping(
        monitor="val_loss", patience=4, restore_best_weights=True
    )

    print("[DermaScope AI] Stage 1: Training classification head (frozen MobileNetV2 backbone)...")
    model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=epochs_head,
        class_weight=class_weights,
        callbacks=[early_stop_head],
    )

    print(f"[DermaScope AI] Stage 2: Fine-tuning upper MobileNetV2 layers from layer {fine_tune_at}...")
    unfreeze_top_backbone_layers(model, fine_tune_at=fine_tune_at)
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1.5e-4),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    early_stop_ft = tf.keras.callbacks.EarlyStopping(
        monitor="val_loss", patience=5, restore_best_weights=True
    )
    reduce_lr = tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss", factor=0.5, patience=2, min_lr=1e-6, verbose=1
    )
    model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=epochs_finetune,
        class_weight=class_weights,
        callbacks=[early_stop_ft, reduce_lr],
    )

    print("[DermaScope AI] Evaluating on strictly held-out test set...")
    eval_report = evaluate_on_test_split(
        model=model,
        test_records=test_rec,
        class_names=class_names,
        dataset_name=dataset_name,
        train_count=len(train_rec),
        val_count=len(val_rec),
    )

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    model.save(str(MODEL_PATH))

    resolved_threshold = (
        float(confidence_threshold)
        if confidence_threshold is not None
        else (0.48 if len(class_names) <= 8 else 0.22)
    )
    max_norm_entropy = 0.85 if len(class_names) <= 8 else 0.88

    metadata = {
        "architecture": "MobileNetV2 (ImageNet transfer learning)",
        "dataset_name": dataset_name,
        "class_names": class_names,
        "confidence_threshold": resolved_threshold,
        "max_normalized_entropy": max_norm_entropy,
        "trained_at_utc": datetime.now(timezone.utc).isoformat(),
    }
    with open(METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    with open(EVALUATION_PATH, "w", encoding="utf-8") as f:
        json.dump(eval_report, f, indent=2)

    clear_model_cache()
    print(f"[DermaScope AI] Saved model to {MODEL_PATH}")
    print(f"[DermaScope AI] Saved evaluation metrics to {EVALUATION_PATH}")
    return eval_report


def main() -> None:
    parser = argparse.ArgumentParser(description="Train DermaScope AI MobileNetV2 model.")
    parser.add_argument("--dataset-dir", required=True, help="Path to dataset images root")
    parser.add_argument("--dataset-name", default="Custom Skin Observation Dataset")
    parser.add_argument("--metadata-csv", default=None, help="Optional metadata CSV path")
    parser.add_argument("--image-col", default="image_id")
    parser.add_argument("--label-col", default="dx")
    parser.add_argument("--group-col", default="lesion_id")
    parser.add_argument("--epochs-head", type=int, default=10)
    parser.add_argument("--epochs-finetune", type=int, default=15)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--fine-tune-at", type=int, default=100)
    parser.add_argument("--confidence-threshold", type=float, default=None)
    args = parser.parse_args()

    train_pipeline(
        dataset_dir=args.dataset_dir,
        dataset_name=args.dataset_name,
        metadata_csv=args.metadata_csv,
        image_col=args.image_col,
        label_col=args.label_col,
        group_col=args.group_col,
        epochs_head=args.epochs_head,
        epochs_finetune=args.epochs_finetune,
        batch_size=args.batch_size,
        fine_tune_at=args.fine_tune_at,
        confidence_threshold=args.confidence_threshold,
    )


if __name__ == "__main__":
    main()
