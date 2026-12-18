# DermaScope AI — Trained Model Artifacts

This directory stores trained MobileNetV2 model artifacts produced by `python -m ai.train`:

- `dermascope_mobilenetv2.keras` — Fine-tuned TensorFlow/Keras MobileNetV2 model
- `model_metadata.json` — Class labels, confidence threshold, dataset name, and training timestamp
- `evaluation_metrics.json` — Held-out test-set classification metrics, confusion matrix, and ITA skin-tone / lighting subgroup evaluation

**Integrity Notice:** No fabricated weights or placeholder evaluation metrics are shipped in this repository. Until `python -m ai.train` is executed on a documented dataset, the backend truthfully reports `status: "training_pending"`.
