"""Automated tests for DermaScope AI preprocessing, Grad-CAM, leakage-free split, and Flask API."""

from __future__ import annotations

import io
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from ai.dataset import SampleRecord, split_dataset_leakage_free
from ai.gradcam import compute_gradcam_overlay
from ai.model_builder import build_mobilenetv2_classifier
from ai.preprocessing import assess_image_quality, preprocess_for_mobilenet
from backend.app import create_app


def _make_png_bytes(img_array_rgb: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(img_array_rgb).save(buf, format="PNG")
    return buf.getvalue()


def test_quality_assessment_sharp_vs_unsuitable():
    # Crisp, evenly lit, high-contrast synthetic dermatological patch
    rng = np.random.default_rng(7)
    sharp = rng.integers(95, 175, size=(320, 320, 3), dtype=np.uint8)
    cv2.circle(sharp, (160, 160), 48, (90, 62, 48), -1)
    cv2.circle(sharp, (150, 152), 18, (112, 80, 60), -1)

    qm_good = assess_image_quality(sharp)
    assert qm_good.width == 320 and qm_good.height == 320
    assert qm_good.quality_status in {"suitable", "marginal"}
    assert qm_good.blur_variance > 35.0

    # Uniform dark low-res image -> unsuitable
    dark_low = np.full((90, 90, 3), 8, dtype=np.uint8)
    qm_bad = assess_image_quality(dark_low)
    assert qm_bad.quality_status == "unsuitable"
    assert qm_bad.quality_score < 45.0
    assert len(qm_bad.issues) >= 2


def test_mobilenet_preprocessing_shape_and_range():
    bgr = np.full((300, 400, 3), 140, dtype=np.uint8)
    tensor, preview = preprocess_for_mobilenet(bgr, apply_clahe=True)
    assert tensor.shape == (1, 224, 224, 3)
    assert tensor.dtype == np.float32
    assert float(tensor.min()) >= -1.01 and float(tensor.max()) <= 1.01
    assert preview.shape == (224, 224, 3)
    assert preview.dtype == np.uint8


def test_mobilenetv2_builder_and_real_gradcam():
    model = build_mobilenetv2_classifier(num_classes=3, base_weights=None)
    bgr = np.random.default_rng(42).integers(40, 200, size=(256, 256, 3), dtype=np.uint8)
    tensor, preview = preprocess_for_mobilenet(bgr, apply_clahe=False)

    probs = model.predict(tensor, verbose=0)
    assert probs.shape == (1, 3)
    assert np.isclose(probs.sum(), 1.0, atol=1e-4)

    overlay, layer_name = compute_gradcam_overlay(
        model=model,
        preprocessed_input=tensor,
        rgb_preview=preview,
        class_index=0,
    )
    assert overlay is not None
    assert overlay.shape == (224, 224, 3)
    assert overlay.dtype == np.uint8
    assert layer_name is not None


def test_leakage_free_group_split():
    # Create 60 synthetic records with 20 lesion groups (3 photos per lesion)
    records = []
    classes = ["nv", "bkl"]
    for g in range(20):
        lbl = classes[g % 2]
        for k in range(3):
            records.append(
                SampleRecord(
                    filepath=f"/tmp/fake_{g}_{k}.jpg",
                    label=lbl,
                    group_id=f"lesion_{g}",
                    sha256=f"hash_{g}_{k}",
                    ita_band="Intermediate (28°–41°)",
                    luminance_band="Balanced Illumination (35 <= L* <= 75)",
                )
            )
    train_r, val_r, test_r, class_names = split_dataset_leakage_free(records)
    assert class_names == ["bkl", "nv"]
    assert len(train_r) + len(val_r) + len(test_r) == 60
    assert {r.group_id for r in train_r}.isdisjoint({r.group_id for r in test_r})
    assert {r.group_id for r in train_r}.isdisjoint({r.group_id for r in val_r})
    assert {r.group_id for r in val_r}.isdisjoint({r.group_id for r in test_r})


def test_flask_api_end_to_end(tmp_path, monkeypatch):
    # Isolate DB and private storage into pytest tmp_path
    import backend.config as cfg
    import backend.database as db
    import backend.services.storage_service as storage

    test_db = tmp_path / "test.db"
    test_storage = tmp_path / "private_uploads"
    test_storage.mkdir(parents=True, exist_ok=True)

    monkeypatch.setattr(cfg, "DATABASE_PATH", test_db)
    monkeypatch.setattr(db, "DATABASE_PATH", test_db)
    monkeypatch.setattr(cfg, "PRIVATE_STORAGE_DIR", test_storage)
    monkeypatch.setattr(storage, "PRIVATE_STORAGE_DIR", test_storage)

    db.init_db(test_db)
    app = create_app({"TESTING": True})
    client = app.test_client()

    # 1. Health & Model Status
    res_health = client.get("/api/health")
    assert res_health.status_code == 200
    assert res_health.get_json()["status"] == "ok"

    res_status = client.get("/api/model/status")
    assert res_status.status_code == 200
    assert "model_trained" in res_status.get_json()

    # 2. Validation rejects bad extension
    res_bad = client.post(
        "/api/quality-check",
        data={"image": (io.BytesIO(b"not an image"), "payload.txt")},
        content_type="multipart/form-data",
    )
    assert res_bad.status_code == 400

    # 3. Valid image quality check
    rgb = np.random.default_rng(11).integers(80, 180, size=(280, 280, 3), dtype=np.uint8)
    png_bytes = _make_png_bytes(rgb)
    res_qc = client.post(
        "/api/quality-check",
        data={"image": (io.BytesIO(png_bytes), "skin.png")},
        content_type="multipart/form-data",
    )
    assert res_qc.status_code == 200
    assert "quality_score" in res_qc.get_json()["quality"]

    # 4. Ephemeral analyze (save_to_history=false) leaves zero SQLite records
    res_ephemeral = client.post(
        "/api/analyze",
        data={"image": (io.BytesIO(png_bytes), "skin.png"), "save_to_history": "false"},
        content_type="multipart/form-data",
    )
    assert res_ephemeral.status_code == 200
    rep_eph = res_ephemeral.get_json()["report"]
    assert rep_eph["saved_to_history"] is False
    assert rep_eph["images"]["original_url"].startswith("data:image/png;base64,")
    assert client.get("/api/history").get_json()["count"] == 0

    # 5. Saved SSE stream analyze (save_to_history=true) persists to SQLite & private files
    res_stream = client.post(
        "/api/analyze/stream",
        data={"image": (io.BytesIO(png_bytes), "skin.png"), "save_to_history": "true"},
        content_type="multipart/form-data",
    )
    assert res_stream.status_code == 200
    raw_sse = res_stream.data.decode("utf-8")
    assert '"stage": "received"' in raw_sse
    assert '"stage": "preprocessing"' in raw_sse
    assert '"stage": "pattern_analysis"' in raw_sse
    assert '"stage": "generating_observations"' in raw_sse
    assert '"type": "complete"' in raw_sse

    history_res = client.get("/api/history")
    assert history_res.status_code == 200
    items = history_res.get_json()["items"]
    assert len(items) == 1
    report_id = items[0]["id"]

    # 6. Private image retrieval works & blocks traversal
    orig_url = items[0]["images"]["original_url"]
    assert client.get(orig_url).status_code == 200
    assert client.get("/api/reports/image/../../etc/passwd").status_code == 404

    # 7. Delete removes SQLite record AND private disk files
    del_res = client.delete(f"/api/history/{report_id}")
    assert del_res.status_code == 200
    assert client.get("/api/history").get_json()["count"] == 0
    assert client.get(orig_url).status_code == 404


def test_flask_trained_model_inference_and_gradcam_flow(tmp_path, monkeypatch):
    """Verify full MobileNetV2 inference, Grad-CAM generation, and uncertainty gating via Flask."""
    import ai.inference as inf
    import backend.config as cfg
    import backend.database as db
    import backend.services.storage_service as storage

    # Save a temporary MobileNetV2 model + metadata in tmp_path (never touching models/)
    model_path = tmp_path / "dermascope_mobilenetv2.keras"
    meta_path = tmp_path / "model_metadata.json"
    eval_path = tmp_path / "evaluation_metrics.json"

    model = build_mobilenetv2_classifier(num_classes=2, base_weights=None)
    model.save(str(model_path))
    meta_path.write_text(
        json.dumps(
            {
                "architecture": "MobileNetV2",
                "dataset_name": "Pytest Synthetic Check",
                "class_names": ["uniform_pigmented_pattern", "erythematous_inflammatory_pattern"],
                "confidence_threshold": 0.55,
            }
        ),
        encoding="utf-8",
    )

    test_db = tmp_path / "trained_test.db"
    test_storage = tmp_path / "trained_private"
    test_storage.mkdir(parents=True, exist_ok=True)

    monkeypatch.setattr(inf, "MODEL_PATH", model_path)
    monkeypatch.setattr(inf, "METADATA_PATH", meta_path)
    monkeypatch.setattr(inf, "EVALUATION_PATH", eval_path)
    monkeypatch.setattr(cfg, "DATABASE_PATH", test_db)
    monkeypatch.setattr(db, "DATABASE_PATH", test_db)
    monkeypatch.setattr(cfg, "PRIVATE_STORAGE_DIR", test_storage)
    monkeypatch.setattr(storage, "PRIVATE_STORAGE_DIR", test_storage)
    inf.clear_model_cache()

    db.init_db(test_db)
    app = create_app({"TESTING": True})
    client = app.test_client()

    status = client.get("/api/model/status").get_json()
    assert status["model_trained"] is True

    rng = np.random.default_rng(99)
    sharp = rng.integers(80, 170, size=(320, 320, 3), dtype=np.uint8)
    cv2.circle(sharp, (160, 160), 48, (90, 62, 48), -1)
    png_bytes = _make_png_bytes(sharp)

    res = client.post(
        "/api/analyze",
        data={"image": (io.BytesIO(png_bytes), "lesion.png"), "save_to_history": "true"},
        content_type="multipart/form-data",
    )
    assert res.status_code == 200
    rep = res.get_json()["report"]
    assert rep["model_trained"] is True
    assert rep["gradcam_supported"] is True
    assert rep["images"]["gradcam_url"] is not None
    assert client.get(rep["images"]["gradcam_url"]).status_code == 200
    assert isinstance(rep["confidence_score"], float)
    assert len(rep["alternatives"]) == 2
    assert len(rep["supported_categories"]) == 2
    assert rep["what_is_happening"] and "overview" in rep["what_is_happening"]
    assert rep["contributing_factors"] and "distinction_note" in rep["contributing_factors"]
    assert len(rep["recommended_care_measures"]) >= 1
    assert rep["biological_explanation"] and len(rep["biological_explanation"]["topics"]) >= 1
    assert rep["professional_assessment"] and "level" in rep["professional_assessment"]

    # Confirm supported_patterns on /api/model/status only returns the 2 trained classes
    assert len(status["supported_patterns"]) == 2

    # Confirm SQLite history round-trip preserves structured educational sections
    saved = client.get(f"/api/history/{rep['id']}").get_json()["report"]
    assert saved["what_is_happening"]["overview"] == rep["what_is_happening"]["overview"]
    assert saved["professional_assessment"]["level"] == rep["professional_assessment"]["level"]

    # Confirm Smart Safety Logic escalates when concerning symptom flags are reported
    res_sym = client.post(
        "/api/analyze",
        data={
            "image": (io.BytesIO(png_bytes), "lesion.png"),
            "save_to_history": "false",
            "symptom_flags": json.dumps(["bleeding_crusting"]),
        },
        content_type="multipart/form-data",
    )
    assert res_sym.status_code == 200
    rep_sym = res_sym.get_json()["report"]
    assert rep_sym["professional_assessment"]["level"] == "recommended"
    assert len(rep_sym["reported_symptoms"]) == 1
    inf.clear_model_cache()


def test_smart_safety_logic_differentiates_categories():
    from ai.inference import _build_professional_assessment
    from ai.taxonomy import get_characteristic_info

    nv_info = get_characteristic_info("nv")
    mel_info = get_characteristic_info("mel")

    routine = _build_professional_assessment("completed", nv_info, [], top_prob=0.82)
    assert routine["level"] == "routine_observation"

    mel_assess = _build_professional_assessment("completed", mel_info, [], top_prob=0.82)
    assert mel_assess["level"] == "recommended"

    inconclusive = _build_professional_assessment("inconclusive", nv_info, [], top_prob=0.41)
    assert inconclusive["level"] == "inconclusive_retake"

    escalated = _build_professional_assessment(
        "completed", nv_info, [{"key": "rapid_change", "label": "Rapidly changing size, shape, or color"}], top_prob=0.82
    )
    assert escalated["level"] == "recommended"
