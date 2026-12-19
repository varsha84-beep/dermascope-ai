"""Export DermaScope AI educational taxonomy, symptom labels, and OpenCV TURBO LUT to JSON."""

from __future__ import annotations

import json
from pathlib import Path

import cv2
import numpy as np

from ai.inference import SYMPTOM_FLAG_LABELS
from ai.taxonomy import CHARACTERISTIC_CATALOG, DATASET_LABEL_ALIASES


OUT_DIR = Path("frontend/src/ml")


def export_ml_static_assets(out_dir: Path = OUT_DIR) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)

    taxonomy_payload = {
        "characteristic_catalog": CHARACTERISTIC_CATALOG,
        "dataset_label_aliases": DATASET_LABEL_ALIASES,
        "symptom_flag_labels": SYMPTOM_FLAG_LABELS,
    }
    taxonomy_path = out_dir / "taxonomyData.json"
    taxonomy_path.write_text(json.dumps(taxonomy_payload, indent=2), encoding="utf-8")

    ramp = np.arange(256, dtype=np.uint8).reshape(256, 1)
    turbo_rgb = cv2.cvtColor(
        cv2.applyColorMap(ramp, cv2.COLORMAP_TURBO), cv2.COLOR_BGR2RGB
    ).reshape(256, 3)
    turbo_path = out_dir / "turboColormap.json"
    turbo_path.write_text(json.dumps(turbo_rgb.tolist()), encoding="utf-8")

    return {
        "taxonomy_path": str(taxonomy_path),
        "catalog_entries": len(CHARACTERISTIC_CATALOG),
        "aliases": len(DATASET_LABEL_ALIASES),
        "turbo_path": str(turbo_path),
    }


if __name__ == "__main__":
    print(json.dumps(export_ml_static_assets(), indent=2))
