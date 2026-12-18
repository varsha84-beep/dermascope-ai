"""Endpoints for backend health, MobileNetV2 model readiness, and evaluation metrics."""

from __future__ import annotations

from flask import Blueprint, jsonify

from ai.inference import get_model_status
from ai.taxonomy import get_supported_patterns_for_classes


model_bp = Blueprint("model", __name__, url_prefix="/api")


@model_bp.get("/health")
def health_check():
    status = get_model_status()
    return jsonify(
        {
            "status": "ok",
            "service": "DermaScope AI API",
            "model_trained": status["model_trained"],
            "model_status": status["status"],
        }
    ), 200


@model_bp.get("/model/status")
def model_status():
    status = get_model_status()
    supported = (
        get_supported_patterns_for_classes(status["class_names"])
        if status["model_trained"]
        else []
    )
    return jsonify(
        {
            **status,
            "supported_patterns": supported,
            "training_command": (
                "python -m ai.train --dataset-dir dataset/raw "
                "--dataset-name HAM10000 --metadata-csv dataset/raw/HAM10000_metadata.csv"
            ),
        }
    ), 200
