"""Real Grad-CAM (Gradient-weighted Class Activation Mapping) for MobileNetV2."""

from __future__ import annotations

from typing import Optional, Tuple

import cv2
import numpy as np
import tensorflow as tf


def _find_mobilenet_backbone(model: tf.keras.Model) -> Optional[tf.keras.Model]:
    for layer in model.layers:
        if isinstance(layer, tf.keras.Model) and "mobilenet" in layer.name.lower():
            return layer
    return None


def compute_gradcam_overlay(
    model: tf.keras.Model,
    preprocessed_input: np.ndarray,
    rgb_preview: np.ndarray,
    class_index: int,
    alpha: float = 0.44,
) -> Tuple[Optional[np.ndarray], Optional[str]]:
    """Compute a real Grad-CAM spatial attention overlay from MobileNetV2's final conv block.

    Supports both nested-backbone MobileNetV2 models (from `model_builder.py`)
    and flattened functional models that expose `out_relu` or a 4D Conv2D layer.

    Returns:
        (overlay_rgb_uint8, target_layer_name) or (None, None) if unsupported.
    """
    backbone = _find_mobilenet_backbone(model)

    if backbone is not None:
        # Build a clean gradient model that taps the backbone's 4D feature map output
        # and passes it through the downstream classification head layers.
        backbone_idx = model.layers.index(backbone)
        head_layers = model.layers[backbone_idx + 1 :]

        conv_input = tf.keras.Input(shape=backbone.output_shape[1:])
        z = conv_input
        for head_layer in head_layers:
            z = head_layer(z)
        head_model = tf.keras.Model(conv_input, z)

        with tf.GradientTape() as tape:
            conv_outputs = backbone(preprocessed_input, training=False)
            tape.watch(conv_outputs)
            predictions = head_model(conv_outputs, training=False)
            target_score = predictions[:, class_index]

        grads = tape.gradient(target_score, conv_outputs)
        target_layer_name = f"{backbone.name}/out_relu"
    else:
        # Fallback for flattened models: locate last 4D feature map layer
        last_conv_layer = None
        for layer in reversed(model.layers):
            try:
                out_shape = layer.output_shape
                if isinstance(out_shape, tuple) and len(out_shape) == 4:
                    last_conv_layer = layer
                    break
            except Exception:
                continue

        if last_conv_layer is None:
            return None, None

        grad_model = tf.keras.Model(
            inputs=model.inputs,
            outputs=[last_conv_layer.output, model.output],
        )
        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(preprocessed_input, training=False)
            target_score = predictions[:, class_index]
        grads = tape.gradient(target_score, conv_outputs)
        target_layer_name = last_conv_layer.name

    if grads is None:
        return None, None

    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    conv_map = conv_outputs[0]
    heatmap = tf.reduce_sum(conv_map * pooled_grads, axis=-1)
    heatmap = tf.maximum(heatmap, 0)
    max_val = tf.reduce_max(heatmap)
    if float(max_val) > 1e-8:
        heatmap = heatmap / max_val
    heatmap_np = heatmap.numpy().astype(np.float32)

    h, w = rgb_preview.shape[:2]
    heatmap_resized = cv2.resize(heatmap_np, (w, h), interpolation=cv2.INTER_CUBIC)
    heatmap_uint8 = np.clip(heatmap_resized * 255.0, 0, 255).astype(np.uint8)

    # Apply perceptually uniform TURBO colormap (BGR -> RGB)
    colored_bgr = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_TURBO)
    colored_rgb = cv2.cvtColor(colored_bgr, cv2.COLOR_BGR2RGB)

    overlay = cv2.addWeighted(rgb_preview, 1.0 - alpha, colored_rgb, alpha, 0)
    return overlay, target_layer_name
