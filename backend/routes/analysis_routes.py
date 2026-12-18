"""Endpoints for image upload, OpenCV quality checks, MobileNetV2 inference, and private images."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any, Callable, Dict, Optional

from flask import Blueprint, Response, jsonify, request, send_file, stream_with_context

from ai.inference import run_skin_inference
from ai.preprocessing import assess_image_quality
from backend.database import save_analysis_record
from backend.services.storage_service import (
    UploadValidationError,
    bytes_to_data_url,
    encode_bgr_to_png_bytes,
    encode_rgb_to_png_bytes,
    resolve_private_png,
    save_private_png,
    validate_and_decode_upload,
)


analysis_bp = Blueprint("analysis", __name__, url_prefix="/api")


def _parse_bool(value: Any, default: bool = True) -> bool:
    if value is None:
        return default
    return str(value).strip().lower() in {"1", "true", "yes", "on"}


def _parse_symptom_flags(raw_value: Any) -> list[str]:
    if not raw_value:
        return []
    text = str(raw_value).strip()
    if not text:
        return []
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                return [str(x).strip() for x in parsed if str(x).strip()]
        except Exception:
            return []
    return [part.strip() for part in text.split(",") if part.strip()]


def _run_pipeline_stages(bgr_image, save_to_history: bool, symptom_flags: Optional[list[str]] = None):
    """Yield real stage progress dicts followed by a final complete report dict."""
    yield {
        "type": "stage",
        "stage": "received",
        "message": "Image received, validated, and EXIF metadata stripped.",
    }

    quality = assess_image_quality(bgr_image)
    yield {
        "type": "stage",
        "stage": "preprocessing",
        "message": "OpenCV quality assessment and CLAHE normalization complete.",
        "quality": quality.to_dict(),
    }

    inference = run_skin_inference(bgr_image, quality, symptom_flags=symptom_flags)
    msg = (
        "MobileNetV2 pattern analysis and Grad-CAM computation complete."
        if inference["model_trained"]
        else "Checked model readiness (training pending; no fabricated predictions issued)."
    )
    yield {
        "type": "stage",
        "stage": "pattern_analysis",
        "message": msg,
    }

    analysis_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    orig_bytes = encode_bgr_to_png_bytes(bgr_image)
    prep_bytes = encode_rgb_to_png_bytes(inference["preprocessed_rgb"])
    gradcam_bytes = (
        encode_rgb_to_png_bytes(inference["gradcam_rgb"])
        if inference.get("gradcam_rgb") is not None
        else None
    )

    if save_to_history:
        orig_name = save_private_png(orig_bytes, f"{analysis_id}_orig.png")
        prep_name = save_private_png(prep_bytes, f"{analysis_id}_prep.png")
        gradcam_name = (
            save_private_png(gradcam_bytes, f"{analysis_id}_gradcam.png")
            if gradcam_bytes is not None
            else None
        )
        images_payload = {
            "original_url": f"/api/reports/image/{orig_name}",
            "preprocessed_url": f"/api/reports/image/{prep_name}",
            "gradcam_url": f"/api/reports/image/{gradcam_name}" if gradcam_name else None,
        }
    else:
        orig_name = None
        prep_name = None
        gradcam_name = None
        images_payload = {
            "original_url": bytes_to_data_url(orig_bytes),
            "preprocessed_url": bytes_to_data_url(prep_bytes),
            "gradcam_url": bytes_to_data_url(gradcam_bytes) if gradcam_bytes else None,
        }

    report: Dict[str, Any] = {
        "id": analysis_id,
        "created_at": created_at,
        "saved_to_history": save_to_history,
        "analysis_status": inference["analysis_status"],
        "model_trained": inference["model_trained"],
        "predicted_label": inference["predicted_label"],
        "predicted_display_name": inference["predicted_display_name"],
        "category_group": inference.get("category_group"),
        "confidence_score": inference["confidence_score"],
        "confidence_threshold": inference.get("confidence_threshold"),
        "normalized_entropy": inference.get("normalized_entropy"),
        "inconclusive": inference["inconclusive"],
        "inconclusive_reason": inference["inconclusive_reason"],
        "quality": quality.to_dict(),
        "alternatives": inference["alternatives"],
        "supported_categories": inference.get("supported_categories", []),
        "reported_symptoms": inference.get("reported_symptoms", []),
        "pattern_explanation": inference["pattern_explanation"],
        "what_is_happening": inference.get("what_is_happening"),
        "contributing_factors": inference.get("contributing_factors"),
        "recommended_care_measures": inference.get("recommended_care_measures", []),
        "biological_explanation": inference.get("biological_explanation"),
        "professional_assessment": inference.get("professional_assessment"),
        "biology_topics": inference["biology_topics"],
        "next_step_guidance": inference["next_step_guidance"],
        "gradcam_supported": inference["gradcam_supported"],
        "gradcam_layer": inference["gradcam_layer"],
        "images": images_payload,
    }

    if save_to_history:
        save_analysis_record(
            {
                **report,
                "original_image_name": orig_name,
                "preprocessed_image_name": prep_name,
                "gradcam_image_name": gradcam_name,
            }
        )

    yield {
        "type": "stage",
        "stage": "generating_observations",
        "message": "Biological context and next-step guidance assembled.",
    }
    yield {"type": "complete", "report": report}


@analysis_bp.post("/quality-check")
def check_image_quality():
    """Validate uploaded image format/size and return OpenCV quality metrics without saving."""
    file = request.files.get("image")
    try:
        bgr = validate_and_decode_upload(file)
    except UploadValidationError as exc:
        return jsonify({"error": str(exc)}), 400

    quality = assess_image_quality(bgr)
    return jsonify({"quality": quality.to_dict()}), 200


@analysis_bp.post("/analyze")
def analyze_image():
    """Run full preprocessing, inference, Grad-CAM, and optional SQLite persistence."""
    file = request.files.get("image")
    save_to_history = _parse_bool(request.form.get("save_to_history"), default=True)
    symptom_flags = _parse_symptom_flags(request.form.get("symptom_flags"))
    try:
        bgr = validate_and_decode_upload(file)
    except UploadValidationError as exc:
        return jsonify({"error": str(exc)}), 400

    final_report = None
    for event in _run_pipeline_stages(bgr, save_to_history=save_to_history, symptom_flags=symptom_flags):
        if event["type"] == "complete":
            final_report = event["report"]

    return jsonify({"report": final_report}), 200


@analysis_bp.post("/analyze/stream")
def analyze_image_stream():
    """Stream real backend stage events (SSE) as each processing phase completes."""
    file = request.files.get("image")
    save_to_history = _parse_bool(request.form.get("save_to_history"), default=True)
    symptom_flags = _parse_symptom_flags(request.form.get("symptom_flags"))
    try:
        bgr = validate_and_decode_upload(file)
    except UploadValidationError as exc:
        return jsonify({"error": str(exc)}), 400

    def event_stream():
        for event in _run_pipeline_stages(bgr, save_to_history=save_to_history, symptom_flags=symptom_flags):
            yield f"data: {json.dumps(event)}\n\n"

    return Response(
        stream_with_context(event_stream()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@analysis_bp.get("/reports/image/<filename>")
def get_private_report_image(filename: str):
    """Serve stored analysis images from private non-webroot storage with strict headers."""
    try:
        file_path = resolve_private_png(filename)
    except FileNotFoundError:
        return jsonify({"error": "Image not found."}), 404

    response = send_file(file_path, mimetype="image/png")
    response.headers["Cache-Control"] = "private, no-store, max-age=0"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response
