"""Runtime inference service for DermaScope AI.

Strictly enforces model-readiness honesty and smart safety logic:
- Never fabricates predictions or confidence scores when trained weights are absent.
- Returns `inconclusive` whenever image quality is unsuitable or model uncertainty is high.
- Runs real TensorFlow/Keras MobileNetV2 inference and Grad-CAM when trained weights exist.
- Maps predictions only to categories actually present in the trained model.
"""

from __future__ import annotations

import json
import math
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

from ai.preprocessing import QualityMetrics, preprocess_for_mobilenet
from ai.taxonomy import get_characteristic_info, get_supported_patterns_for_classes


BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "dermascope_mobilenetv2.keras"
METADATA_PATH = MODELS_DIR / "model_metadata.json"
EVALUATION_PATH = MODELS_DIR / "evaluation_metrics.json"

DEFAULT_CONFIDENCE_THRESHOLD = 0.48
DEFAULT_MAX_NORMALIZED_ENTROPY = 0.85

SYMPTOM_FLAG_LABELS: Dict[str, str] = {
    "rapid_change": "Rapidly changing size, shape, or color",
    "bleeding_crusting": "Bleeding, oozing, or non-healing crusting",
    "pain_worsening": "Persistent pain, warmth, itching, or worsening symptoms",
    "new_or_persistent": "New spot or lasting longer than 4 weeks",
}

_MODEL_LOCK = threading.Lock()
_CACHED_MODEL = None
_CACHED_METADATA: Optional[Dict[str, Any]] = None


def _read_json(path: Path) -> Optional[Dict[str, Any]]:
    if not path.is_file():
        return None
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def get_model_status() -> Dict[str, Any]:
    """Report authentic readiness of the MobileNetV2 model and evaluation artifacts."""
    has_weights = MODEL_PATH.is_file()
    metadata = _read_json(METADATA_PATH)
    evaluation = _read_json(EVALUATION_PATH)

    is_trained = bool(
        has_weights
        and metadata
        and metadata.get("class_names")
        and len(metadata.get("class_names", [])) >= 2
    )

    if not is_trained:
        return {
            "model_trained": False,
            "status": "training_pending",
            "architecture": "MobileNetV2 Transfer Learning (TensorFlow / Keras)",
            "gradcam_supported": True,
            "message": (
                "No trained dermatological model weights are currently installed. "
                "Image quality assessment and OpenCV preprocessing are active, while "
                "pattern classification remains pending until `python -m ai.train` is "
                "completed on a documented dataset."
            ),
            "class_names": [],
            "evaluation": None,
            "limitations": [
                "Model training on a documented skin image dataset has not yet been executed in this workspace.",
                "No predictions, probabilities, or synthetic metrics are generated while training is pending.",
                "DermaScope AI is an educational observation tool and never provides medical diagnoses.",
            ],
        }

    return {
        "model_trained": True,
        "status": "ready",
        "architecture": metadata.get("architecture", "MobileNetV2 Transfer Learning"),
        "gradcam_supported": True,
        "trained_at_utc": metadata.get("trained_at_utc"),
        "dataset_name": metadata.get("dataset_name"),
        "class_names": metadata.get("class_names", []),
        "confidence_threshold": metadata.get("confidence_threshold", DEFAULT_CONFIDENCE_THRESHOLD),
        "evaluation": evaluation,
        "limitations": (evaluation or {}).get("limitations", []),
    }


def _load_model_and_metadata() -> Tuple[Any, Dict[str, Any]]:
    global _CACHED_MODEL, _CACHED_METADATA
    with _MODEL_LOCK:
        if _CACHED_MODEL is not None and _CACHED_METADATA is not None:
            return _CACHED_MODEL, _CACHED_METADATA

        import tensorflow as tf

        metadata = _read_json(METADATA_PATH)
        if not MODEL_PATH.is_file() or not metadata:
            raise RuntimeError("Trained model artifacts are not available.")

        model = tf.keras.models.load_model(str(MODEL_PATH))
        _CACHED_MODEL = model
        _CACHED_METADATA = metadata
        return _CACHED_MODEL, _CACHED_METADATA


def clear_model_cache() -> None:
    global _CACHED_MODEL, _CACHED_METADATA
    with _MODEL_LOCK:
        _CACHED_MODEL = None
        _CACHED_METADATA = None


def _normalize_symptom_flags(symptom_flags: Optional[List[str]]) -> List[Dict[str, str]]:
    if not symptom_flags:
        return []
    out: List[Dict[str, str]] = []
    seen: set[str] = set()
    for flag in symptom_flags:
        key = str(flag).strip().lower()
        if key in SYMPTOM_FLAG_LABELS and key not in seen:
            seen.add(key)
            out.append({"key": key, "label": SYMPTOM_FLAG_LABELS[key]})
    return out


def _build_professional_assessment(
    status_kind: str,
    info: Optional[Dict[str, Any]],
    reported_symptoms: List[Dict[str, str]],
    top_prob: Optional[float] = None,
    conf_threshold: float = DEFAULT_CONFIDENCE_THRESHOLD,
) -> Dict[str, Any]:
    """Context-aware safety logic instead of a blanket dermatologist disclaimer."""
    symptom_labels = [s["label"] for s in reported_symptoms]

    if reported_symptoms and status_kind in {"completed", "inconclusive", "unsuitable"}:
        return {
            "level": "recommended",
            "title": "Prompt Clinical Evaluation Recommended (Reported Symptoms)",
            "summary": (
                "Because you reported "
                + "; ".join(symptom_labels)
                + ", an in-person evaluation by a dermatologist or primary healthcare clinician is "
                "recommended regardless of automated image confidence."
            ),
            "trigger_reason": "User-reported concerning or changing skin symptoms.",
            "watch_signs": (info or {}).get("assessment_profile", {}).get(
                "watch_signs",
                [
                    "Rapidly changing size, shape, or color",
                    "Spontaneous bleeding, oozing, or non-healing crust",
                    "Persistent pain, swelling, or warmth",
                ],
            ),
            "medical_disclaimer": (
                "Educational AI observation only — photographs cannot diagnose or rule out medical conditions."
            ),
        }

    if status_kind == "training_pending":
        return {
            "level": "training_pending",
            "title": "Model Classification Not Active Yet",
            "summary": (
                "Trained model weights are not yet loaded, so no automated pattern classification was "
                "performed. If you have an active skin concern, consult a qualified healthcare professional."
            ),
            "trigger_reason": "Trained model artifacts unavailable.",
            "watch_signs": [
                "Rapidly changing size, shape, or color",
                "Bleeding, oozing, or persistent pain",
            ],
            "medical_disclaimer": (
                "Educational AI observation only — photographs cannot diagnose or rule out medical conditions."
            ),
        }

    if status_kind == "unsuitable":
        return {
            "level": "retake_recommended",
            "title": "Retake Photo Before Assessing",
            "summary": (
                "Visual analysis was paused because the uploaded photo was too dim, blurry, glaring, or low-resolution. "
                "Please retake a well-lit, focused close-up—or seek an in-person exam if the area is painful, bleeding, or changing."
            ),
            "trigger_reason": "Image quality checks detected low sharpness, lighting, or resolution.",
            "watch_signs": [
                "Rapidly changing size, shape, or color",
                "Spontaneous bleeding, oozing, or persistent soreness",
            ],
            "medical_disclaimer": (
                "Educational AI observation only — photographs cannot diagnose or rule out medical conditions."
            ),
        }

    if status_kind == "inconclusive":
        return {
            "level": "inconclusive_retake",
            "title": "Tentative Observation — Clinical Review or Retake Advised",
            "summary": (
                "Visual features overlapped across multiple skin characteristics, so this automated match is tentative. "
                "Try taking a closer, sharply focused photo in soft natural daylight. If the area is new, evolving, or concerning, "
                "have a qualified clinician examine it in person."
            ),
            "trigger_reason": "Overlapping visual cues across trained categories.",
            "watch_signs": [
                "New or changing size, border irregularity, or color shifts",
                "Bleeding, crusting, itching, or persistent discomfort",
                "Any persistent spot that feels different from surrounding skin",
            ],
            "medical_disclaimer": (
                "Educational AI observation only — photographs cannot diagnose or rule out medical conditions."
            ),
        }

    profile = (info or {}).get("assessment_profile", {})
    return {
        "level": profile.get("default_level", "monitor_closely"),
        "title": profile.get("title", "Routine Monitoring Appropriate"),
        "summary": profile.get(
            "summary",
            "Observe the area over time and seek clinical evaluation if you notice persistent changes or symptoms.",
        ),
        "trigger_reason": (
            "Visual features matched a category where dermoscopic follow-up is advised."
            if profile.get("default_level") == "recommended"
            else "No user-reported warning symptoms and no high-risk visual trigger detected."
        ),
        "watch_signs": profile.get("watch_signs", []),
        "medical_disclaimer": (
            "Educational AI observation only — photographs cannot diagnose or rule out medical conditions."
        ),
    }


def run_skin_inference(
    bgr_image: np.ndarray,
    quality: QualityMetrics,
    symptom_flags: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Preprocess image and run MobileNetV2 + Grad-CAM if trained; otherwise report pending."""
    model_input, rgb_preview = preprocess_for_mobilenet(bgr_image, apply_clahe=True)
    status = get_model_status()
    reported_symptoms = _normalize_symptom_flags(symptom_flags)

    if not status["model_trained"]:
        return {
            "analysis_status": "model_pending",
            "model_trained": False,
            "inconclusive": True,
            "inconclusive_reason": (
                "Model training is pending: no fine-tuned MobileNetV2 weights are present in `models/`. "
                "OpenCV quality assessment and image preprocessing completed successfully, and no "
                "placeholder or fabricated predictions were produced."
            ),
            "predicted_label": None,
            "predicted_display_name": "Model Training Pending",
            "category_group": None,
            "confidence_score": None,
            "normalized_entropy": None,
            "alternatives": [],
            "supported_categories": [],
            "reported_symptoms": reported_symptoms,
            "pattern_explanation": None,
            "what_is_happening": {
                "overview": "Image quality and CLAHE preprocessing ran successfully, but pattern classification awaits a trained MobileNetV2 model.",
                "observed_features": [],
                "biological_process": "Explore the Skin Biology Explorer below to learn how epidermis, dermis, melanin, and the skin barrier interact.",
            },
            "contributing_factors": {
                "distinction_note": "No visual pattern classification was issued while model training is pending.",
                "factors": [],
            },
            "recommended_care_measures": [
                {
                    "title": "Maintain Gentle Skin Hygiene",
                    "detail": "Use mild, fragrance-free cleansers and daily broad-spectrum SPF 30+ sun protection.",
                }
            ],
            "biological_explanation": {
                "summary": "Review foundational cutaneous anatomy in the Skin Biology Explorer.",
                "topics": ["epidermis", "dermis", "skin-barrier"],
            },
            "professional_assessment": _build_professional_assessment(
                "training_pending", None, reported_symptoms
            ),
            "biology_topics": ["epidermis", "dermis", "skin-barrier"],
            "next_step_guidance": [
                "Train the MobileNetV2 pipeline using a documented skin image dataset via `python -m ai.train --dataset-dir <path>`.",
                "If you are evaluating a visible skin concern, consult a qualified healthcare professional or dermatologist.",
            ],
            "gradcam_supported": False,
            "gradcam_layer": None,
            "gradcam_rgb": None,
            "preprocessed_rgb": rgb_preview,
        }

    supported_categories = get_supported_patterns_for_classes(status["class_names"])

    # Check image quality gate before trusting model output
    if quality.quality_status == "unsuitable":
        return {
            "analysis_status": "inconclusive",
            "model_trained": True,
            "inconclusive": True,
            "inconclusive_reason": (
                "Image quality was assessed as unsuitable for reliable visual classification: "
                + " ".join(quality.issues)
            ),
            "predicted_label": None,
            "predicted_display_name": "Inconclusive — Image Quality Unsuitable",
            "category_group": None,
            "confidence_score": None,
            "normalized_entropy": None,
            "alternatives": [],
            "supported_categories": supported_categories,
            "reported_symptoms": reported_symptoms,
            "pattern_explanation": (
                "Automated skin pattern models require adequate resolution, focus, and balanced lighting. "
                "Analyzing severely blurred, dim, or washed-out photos risks misleading results."
            ),
            "what_is_happening": {
                "overview": "Automated visual classification was withheld because the uploaded image failed OpenCV quality validation.",
                "observed_features": quality.issues,
                "biological_process": "Clear surface lighting and focus are necessary to distinguish pigment patterns, redness, and surface texture.",
            },
            "contributing_factors": {
                "distinction_note": "No skin characteristic factors are listed because the photo could not be reliably analyzed.",
                "factors": [],
            },
            "recommended_care_measures": [
                {
                    "title": "Retake in Soft Natural Daylight",
                    "detail": "Hold the camera steady 15–20 cm away, tap to lock focus, and avoid harsh flash glare.",
                },
                {
                    "title": "Crop Around the Area of Interest",
                    "detail": "Use the built-in Crop tool before submitting so background clutter does not skew lighting checks.",
                },
            ],
            "biological_explanation": {
                "summary": "While recapturing your image, you can inspect core skin layers in the Skin Biology Explorer.",
                "topics": ["skin-barrier", "epidermis"],
            },
            "professional_assessment": _build_professional_assessment(
                "unsuitable", None, reported_symptoms
            ),
            "biology_topics": ["skin-barrier", "epidermis"],
            "next_step_guidance": quality.recommendations,
            "gradcam_supported": False,
            "gradcam_layer": None,
            "gradcam_rgb": None,
            "preprocessed_rgb": rgb_preview,
        }

    model, metadata = _load_model_and_metadata()
    class_names: List[str] = metadata["class_names"]
    conf_threshold = float(metadata.get("confidence_threshold", DEFAULT_CONFIDENCE_THRESHOLD))
    max_norm_entropy = float(metadata.get("max_normalized_entropy", DEFAULT_MAX_NORMALIZED_ENTROPY))

    probs = model.predict(model_input, verbose=0)[0].astype(float)
    sorted_indices = np.argsort(probs)[::-1]
    top_idx = int(sorted_indices[0])
    top_prob = float(probs[top_idx])

    # Normalized Shannon entropy in [0, 1] to detect flat/ambiguous probability distributions
    num_classes = len(class_names)
    eps = 1e-12
    entropy = -sum(p * math.log(max(p, eps)) for p in probs)
    norm_entropy = float(entropy / math.log(num_classes)) if num_classes > 1 else 0.0

    # Compute real Grad-CAM for the top activated class
    from ai.gradcam import compute_gradcam_overlay

    gradcam_rgb, gradcam_layer = compute_gradcam_overlay(
        model=model,
        preprocessed_input=model_input,
        rgb_preview=rgb_preview,
        class_index=top_idx,
    )

    alternatives = []
    for idx in sorted_indices[: min(4, len(class_names))]:
        raw_lbl = class_names[int(idx)]
        info = get_characteristic_info(raw_lbl)
        alternatives.append(
            {
                "raw_label": raw_lbl,
                "display_name": info["display_name"],
                "category_group": info["category_group"],
                "confidence": round(float(probs[int(idx)]), 4),
                "biology_topics": info["biology_topics"],
            }
        )

    is_uncertain = top_prob < conf_threshold or norm_entropy > max_norm_entropy
    top_label = class_names[top_idx]
    top_info = get_characteristic_info(top_label)

    if is_uncertain:
        closest_names = ", ".join(alt["display_name"] for alt in alternatives[:2])
        top_what = top_info.get("what_is_happening", {})
        top_factors = top_info.get("contributing_factors", {})
        top_care = top_info.get("recommended_care_measures", [])
        return {
            "analysis_status": "inconclusive",
            "model_trained": True,
            "inconclusive": True,
            "inconclusive_reason": (
                f"Model confidence ({top_prob * 100:.1f}%) is below the {conf_threshold * 100:.0f}% certainty "
                f"threshold or visual features overlapped across supported categories (entropy {norm_entropy:.2f})."
            ),
            "predicted_label": top_label,
            "predicted_display_name": top_info["display_name"],
            "category_group": top_info["category_group"],
            "confidence_score": round(top_prob, 4),
            "normalized_entropy": round(norm_entropy, 4),
            "confidence_threshold": round(conf_threshold, 4),
            "alternatives": alternatives,
            "supported_categories": supported_categories,
            "reported_symptoms": reported_symptoms,
            "pattern_explanation": (
                f"Tentative visual similarity to {top_info['display_name']}, though surface features overlapped "
                f"with other skin patterns ({closest_names})."
            ),
            "what_is_happening": {
                "overview": (
                    f"The visual pattern most closely resembles {top_info['display_name']}, though the match is "
                    "tentative because similar color or texture cues appeared across multiple categories. "
                    + top_what.get("overview", "")
                ),
                "observed_features": top_what.get("observed_features", [])
                + [
                    "Visual cues overlapped across more than one skin characteristic, so this match is tentative",
                ],
                "biological_process": top_what.get(
                    "biological_process",
                    "Overlapping pigment, redness, or texture cues—or lighting and framing variations—can cause "
                    "multiple cutaneous features to look similar in a standard photograph.",
                ),
            },
            "contributing_factors": {
                "distinction_note": (
                    "Because this automated observation is tentative, these general skin mechanisms describe the "
                    "closest visual match for educational context only and do not confirm a cause."
                ),
                "factors": top_factors.get("factors", [])
                + [
                    {
                        "factor": "Lighting, Focus, or Surface Overlap",
                        "mechanism": "Shadows, glare, soft focus, or overlapping redness and scale can blend visual cues between conditions.",
                    }
                ],
            },
            "recommended_care_measures": top_care
            if top_care
            else [
                {
                    "title": "Retake in Even Natural Daylight",
                    "detail": "Capture a sharp close-up at 15–20 cm without flash glare and crop tightly around the area.",
                },
                {
                    "title": "Gentle Baseline Skin Care",
                    "detail": "Keep skin care mild and fragrance-free, avoid picking or harsh scrubbing, and use daily SPF 30+.",
                },
            ],
            "biological_explanation": {
                "summary": top_info.get(
                    "biological_explanation_summary",
                    "Explore how epidermal structure, melanin pigment, dermal capillaries, and the protective "
                    "skin barrier shape visible appearance in the Skin Biology Explorer.",
                ),
                "topics": top_info["biology_topics"],
            },
            "professional_assessment": _build_professional_assessment(
                "inconclusive", top_info, reported_symptoms, top_prob=top_prob, conf_threshold=conf_threshold
            ),
            "biology_topics": top_info["biology_topics"],
            "next_step_guidance": [
                "Try retaking a sharp close-up in soft natural daylight at 15–20 cm distance.",
                "Consult a healthcare professional or dermatologist if the area is changing, persistent, or symptomatic.",
            ],
            "gradcam_supported": gradcam_rgb is not None,
            "gradcam_layer": gradcam_layer,
            "gradcam_rgb": gradcam_rgb,
            "preprocessed_rgb": rgb_preview,
        }

    return {
        "analysis_status": "completed",
        "model_trained": True,
        "inconclusive": False,
        "inconclusive_reason": None,
        "predicted_label": top_label,
        "predicted_display_name": top_info["display_name"],
        "category_group": top_info["category_group"],
        "confidence_score": round(top_prob, 4),
        "normalized_entropy": round(norm_entropy, 4),
        "confidence_threshold": round(conf_threshold, 4),
        "alternatives": alternatives,
        "supported_categories": supported_categories,
        "reported_symptoms": reported_symptoms,
        "pattern_explanation": top_info["visual_summary"],
        "what_is_happening": top_info["what_is_happening"],
        "contributing_factors": top_info["contributing_factors"],
        "recommended_care_measures": top_info["recommended_care_measures"],
        "biological_explanation": {
            "summary": top_info["biological_explanation_summary"],
            "topics": top_info["biology_topics"],
        },
        "professional_assessment": _build_professional_assessment(
            "completed", top_info, reported_symptoms, top_prob=top_prob, conf_threshold=conf_threshold
        ),
        "biology_topics": top_info["biology_topics"],
        "next_step_guidance": top_info["next_steps"],
        "gradcam_supported": gradcam_rgb is not None,
        "gradcam_layer": gradcam_layer,
        "gradcam_rgb": gradcam_rgb,
        "preprocessed_rgb": rgb_preview,
    }
