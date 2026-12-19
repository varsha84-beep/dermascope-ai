"""Export DermaScope AI MobileNetV2 Keras 3 model into TensorFlow.js LayersModel artifacts.

Splits the trained model cleanly into:
1. `backbone/` — `skin_image_input (None, 224, 224, 3)` -> `out_relu (None, 7, 7, 1280)`
2. `head/`     — `conv_features (None, 7, 7, 1280)` -> `class_probabilities (None, 22)`

Keeping the split mirrors `ai/gradcam.py`, avoids Keras 3 nested-model conversion
issues, and lets the browser run `tf.valueAndGrad` through only the 4 lightweight
head layers for instant Grad-CAM without modifying `models/dermascope_mobilenetv2.keras`.
"""

from __future__ import annotations

import json
import math
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
import tensorflow as tf

from ai.inference import EVALUATION_PATH, METADATA_PATH, MODEL_PATH


DEFAULT_EXPORT_DIR = Path("frontend/public/models/tfjs")


def _clean_keras3_obj(obj: Any) -> Any:
    """Convert Keras 3 config dicts into Keras 2 / TensorFlow.js LayersModel format."""
    if isinstance(obj, list):
        return [_clean_keras3_obj(x) for x in obj]
    if isinstance(obj, tuple):
        return [_clean_keras3_obj(x) for x in obj]
    if not isinstance(obj, dict):
        return obj

    # Convert DTypePolicy dict -> plain dtype string
    if obj.get("class_name") == "DTypePolicy" and "config" in obj:
        return obj["config"].get("name", "float32")

    out: Dict[str, Any] = {}
    for k, v in obj.items():
        if k in ("module", "registered_name", "build_config", "compile_config"):
            continue
        if k == "config" and isinstance(v, dict):
            # Strip Keras-3-only initializer args such as input_axes/output_axes
            cleaned_cfg = {
                ck: _clean_keras3_obj(cv)
                for ck, cv in v.items()
                if ck not in ("input_axes", "output_axes", "synchronized")
            }
            if obj.get("class_name") == "InputLayer":
                if "batch_shape" in cleaned_cfg and "batch_input_shape" not in cleaned_cfg:
                    cleaned_cfg["batch_input_shape"] = cleaned_cfg.pop("batch_shape")
                cleaned_cfg.pop("optional", None)
            out[k] = cleaned_cfg
        else:
            out[k] = _clean_keras3_obj(v)
    return out


def _convert_inbound_nodes(inbound_nodes: List[Any]) -> List[Any]:
    """Convert Keras 3 inbound_nodes into Keras 2 list-of-node-connections format."""
    if not inbound_nodes:
        return []
    k2_nodes = []
    for call_spec in inbound_nodes:
        if not isinstance(call_spec, dict):
            k2_nodes.append(call_spec)
            continue
        args = call_spec.get("args", [])
        tensors: List[Dict[str, Any]] = []

        def _collect_tensors(item: Any) -> None:
            if isinstance(item, dict) and item.get("class_name") == "__keras_tensor__":
                tensors.append(item)
            elif isinstance(item, (list, tuple)):
                for sub in item:
                    _collect_tensors(sub)

        _collect_tensors(args)
        conns = []
        for t in tensors:
            hist = t["config"]["keras_history"]
            conns.append([hist[0], int(hist[1]), int(hist[2]), {}])
        k2_nodes.append(conns)
    return k2_nodes


def _keras_model_to_tfjs_layers(model: tf.keras.Model, dest_dir: Path, shard_bytes_limit: int = 4 * 1024 * 1024) -> Dict[str, Any]:
    """Serialize a non-nested Functional tf.keras.Model to TFJS LayersModel files."""
    dest_dir.mkdir(parents=True, exist_ok=True)
    raw_cfg = model.get_config()

    k2_layers = []
    for layer_entry in raw_cfg["layers"]:
        cleaned = _clean_keras3_obj(layer_entry)
        cleaned["inbound_nodes"] = _convert_inbound_nodes(layer_entry.get("inbound_nodes", []))
        # Flatten BatchNormalization axis if wrapped or keep int/list cleanly
        k2_layers.append(cleaned)

    def _wrap_io(io_spec: Any) -> List[List[Any]]:
        if isinstance(io_spec, list) and io_spec and isinstance(io_spec[0], str):
            return [[io_spec[0], int(io_spec[1]), int(io_spec[2])]]
        return io_spec

    k2_model_config = {
        "class_name": "Functional",
        "config": {
            "name": raw_cfg["name"],
            "layers": k2_layers,
            "input_layers": _wrap_io(raw_cfg["input_layers"]),
            "output_layers": _wrap_io(raw_cfg["output_layers"]),
        },
    }

    # Collect weights in exact layer order and pack into float32 shards (<= 4 MB each for CDN caching)
    weight_entries: List[Dict[str, Any]] = []
    weight_buffers: List[bytes] = []

    for layer in model.layers:
        if not layer.weights:
            continue
        for w in layer.weights:
            arr = np.asarray(w.numpy(), dtype="<f4")
            w_name = w.name
            if isinstance(layer, tf.keras.layers.DepthwiseConv2D) and w_name == "kernel":
                w_name = "depthwise_kernel"
            full_name = w_name if "/" in w_name else f"{layer.name}/{w_name}"
            weight_entries.append(
                {
                    "name": full_name,
                    "shape": list(arr.shape),
                    "dtype": "float32",
                }
            )
            weight_buffers.append(arr.tobytes())

    total_blob = b"".join(weight_buffers)
    num_shards = max(1, math.ceil(len(total_blob) / shard_bytes_limit))
    shard_paths: List[str] = []
    for i in range(num_shards):
        fname = f"group1-shard{i + 1}of{num_shards}.bin"
        chunk = total_blob[i * shard_bytes_limit : (i + 1) * shard_bytes_limit]
        (dest_dir / fname).write_bytes(chunk)
        shard_paths.append(fname)

    model_json = {
        "format": "layers-model",
        "generatedBy": "DermaScope-AI Keras3-to-TFJS Exporter",
        "convertedBy": f"TensorFlow {tf.__version__}",
        "modelTopology": {
            "keras_version": "2.15.0",
            "backend": "tensorflow",
            "model_config": k2_model_config,
        },
        "weightsManifest": [
            {
                "paths": shard_paths,
                "weights": weight_entries,
            }
        ],
    }
    (dest_dir / "model.json").write_text(json.dumps(model_json, indent=2), encoding="utf-8")

    return {
        "model_json": str(dest_dir / "model.json"),
        "shards": [str(dest_dir / p) for p in shard_paths],
        "num_weights": len(weight_entries),
        "total_weight_bytes": len(total_blob),
    }


def _build_split_models(full_model: tf.keras.Model) -> tuple[tf.keras.Model, tf.keras.Model]:
    """Extract clean, non-nested backbone and head Functional models preserving exact weights."""
    backbone_submodel = None
    backbone_idx = -1
    for i, layer in enumerate(full_model.layers):
        if isinstance(layer, tf.keras.Model) and "mobilenet" in layer.name.lower():
            backbone_submodel = layer
            backbone_idx = i
            break
    if backbone_submodel is None:
        raise ValueError("Could not locate MobileNetV2 submodel inside Keras model.")

    # Clone backbone config cleanly as top-level Functional model (already non-nested)
    backbone = tf.keras.Model(
        inputs=backbone_submodel.inputs,
        outputs=backbone_submodel.outputs,
        name="dermascope_mobilenetv2_backbone",
    )

    # Build lightweight classification head from backbone 4D output
    conv_in = tf.keras.Input(shape=tuple(backbone.output_shape[1:]), name="conv_features")
    z = conv_in
    for head_layer in full_model.layers[backbone_idx + 1 :]:
        z = head_layer(z)
    head = tf.keras.Model(inputs=conv_in, outputs=z, name="dermascope_classifier_head")
    return backbone, head


def export_to_tfjs(output_dir: Path = DEFAULT_EXPORT_DIR) -> Dict[str, Any]:
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(f"Trained model not found: {MODEL_PATH}")
    if not METADATA_PATH.is_file():
        raise FileNotFoundError(f"Model metadata not found: {METADATA_PATH}")
    if not EVALUATION_PATH.is_file():
        raise FileNotFoundError(f"Evaluation metrics not found: {EVALUATION_PATH}")

    full_model = tf.keras.models.load_model(str(MODEL_PATH))
    backbone, head = _build_split_models(full_model)

    # Verify Python split equivalence before exporting
    rng = np.random.default_rng(7)
    probe = rng.uniform(-1.0, 1.0, size=(2, 224, 224, 3)).astype(np.float32)
    orig_out = full_model.predict(probe, verbose=0)
    split_out = head.predict(backbone.predict(probe, verbose=0), verbose=0)
    split_diff = float(np.max(np.abs(orig_out - split_out)))
    if split_diff > 1e-6:
        raise RuntimeError(f"Split model verification failed: max diff {split_diff}")

    output_dir.mkdir(parents=True, exist_ok=True)
    backbone_info = _keras_model_to_tfjs_layers(backbone, output_dir / "backbone")
    head_info = _keras_model_to_tfjs_layers(head, output_dir / "head")

    shutil.copy2(METADATA_PATH, output_dir / "model_metadata.json")
    shutil.copy2(EVALUATION_PATH, output_dir / "evaluation_metrics.json")

    manifest = {
        "exported_at_utc": datetime.now(timezone.utc).isoformat(),
        "source_model": str(MODEL_PATH),
        "tfjs_format": "layers-model",
        "backbone": backbone_info,
        "head": head_info,
        "python_split_max_diff": split_diff,
    }
    (output_dir / "tfjs_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    info = export_to_tfjs()
    print(json.dumps(info, indent=2))
