"""MobileNetV2 transfer learning architecture for skin visual characteristic observation."""

from __future__ import annotations

from typing import Tuple

import tensorflow as tf


def build_mobilenetv2_classifier(
    num_classes: int,
    input_shape: Tuple[int, int, int] = (224, 224, 3),
    dropout_rate: float = 0.35,
    base_weights: str | None = "imagenet",
) -> tf.keras.Model:
    """Build a MobileNetV2 transfer-learning classifier with an inspectable last conv layer.

    Keeping the backbone attached as a named sub-model or exposing its final
    activation (`out_relu`) ensures Grad-CAM can compute spatial feature gradients cleanly.
    """
    if num_classes < 2:
        raise ValueError("num_classes must be at least 2 for classification.")

    inputs = tf.keras.Input(shape=input_shape, name="skin_image_input")

    base_model = tf.keras.applications.MobileNetV2(
        input_shape=input_shape,
        include_top=False,
        weights=base_weights,
    )
    base_model.trainable = False

    # Run backbone in inference mode during initial feature-extraction phase
    x = base_model(inputs, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D(name="global_avg_pool")(x)
    x = tf.keras.layers.Dropout(dropout_rate, name="head_dropout_1")(x)
    x = tf.keras.layers.Dense(256, activation="relu", name="head_dense")(x)
    x = tf.keras.layers.BatchNormalization(name="head_bn")(x)
    x = tf.keras.layers.Dropout(dropout_rate * 0.6, name="head_dropout_2")(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax", name="class_probabilities")(x)

    model = tf.keras.Model(inputs=inputs, outputs=outputs, name="DermaScope_MobileNetV2")
    return model


def unfreeze_top_backbone_layers(model: tf.keras.Model, fine_tune_at: int = 100) -> tf.keras.Model:
    """Unfreeze upper MobileNetV2 layers from `fine_tune_at` onward while freezing BatchNorm."""
    base_model = None
    for layer in model.layers:
        if isinstance(layer, tf.keras.Model) and "mobilenetv2" in layer.name.lower():
            base_model = layer
            break

    if base_model is None:
        raise ValueError("MobileNetV2 backbone layer not found in model.")

    base_model.trainable = True
    for i, layer in enumerate(base_model.layers):
        if i < fine_tune_at or isinstance(layer, tf.keras.layers.BatchNormalization):
            layer.trainable = False
        else:
            layer.trainable = True
    return model
