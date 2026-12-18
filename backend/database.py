"""SQLite persistence layer for DermaScope AI analysis history."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

from backend.config import DATABASE_PATH, ensure_directories


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS analyses (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    analysis_status TEXT NOT NULL,
    model_trained INTEGER NOT NULL,
    predicted_label TEXT,
    predicted_display_name TEXT,
    confidence_score REAL,
    inconclusive INTEGER NOT NULL,
    inconclusive_reason TEXT,
    quality_score REAL NOT NULL,
    quality_status TEXT NOT NULL,
    quality_json TEXT NOT NULL,
    alternatives_json TEXT NOT NULL,
    pattern_explanation TEXT,
    biology_topics_json TEXT NOT NULL,
    next_steps_json TEXT NOT NULL,
    gradcam_supported INTEGER NOT NULL,
    gradcam_layer TEXT,
    original_image_name TEXT,
    preprocessed_image_name TEXT,
    gradcam_image_name TEXT,
    structured_analysis_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_analyses_created_at ON analyses(created_at DESC);
"""


def init_db(db_path: Optional[Path] = None) -> None:
    ensure_directories()
    resolved = db_path or DATABASE_PATH
    with sqlite3.connect(str(resolved)) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.executescript(SCHEMA_SQL)
        cols = {row[1] for row in conn.execute("PRAGMA table_info(analyses)").fetchall()}
        if "structured_analysis_json" not in cols:
            conn.execute("ALTER TABLE analyses ADD COLUMN structured_analysis_json TEXT")
        conn.commit()


@contextmanager
def get_connection(db_path: Optional[Path] = None) -> Iterator[sqlite3.Connection]:
    resolved = db_path or DATABASE_PATH
    if not resolved.exists():
        init_db(resolved)
    conn = sqlite3.connect(str(resolved))
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def _row_to_report(row: sqlite3.Row) -> Dict[str, Any]:
    orig = row["original_image_name"]
    prep = row["preprocessed_image_name"]
    gcam = row["gradcam_image_name"]
    structured: Dict[str, Any] = {}
    if "structured_analysis_json" in row.keys() and row["structured_analysis_json"]:
        try:
            parsed = json.loads(row["structured_analysis_json"])
            if isinstance(parsed, dict):
                structured = parsed
        except Exception:
            structured = {}

    return {
        "id": row["id"],
        "created_at": row["created_at"],
        "saved_to_history": True,
        "analysis_status": row["analysis_status"],
        "model_trained": bool(row["model_trained"]),
        "predicted_label": row["predicted_label"],
        "predicted_display_name": row["predicted_display_name"],
        "category_group": structured.get("category_group"),
        "confidence_score": row["confidence_score"],
        "confidence_threshold": structured.get("confidence_threshold"),
        "normalized_entropy": structured.get("normalized_entropy"),
        "inconclusive": bool(row["inconclusive"]),
        "inconclusive_reason": row["inconclusive_reason"],
        "quality": json.loads(row["quality_json"]),
        "alternatives": json.loads(row["alternatives_json"]),
        "supported_categories": structured.get("supported_categories", []),
        "reported_symptoms": structured.get("reported_symptoms", []),
        "pattern_explanation": row["pattern_explanation"],
        "what_is_happening": structured.get("what_is_happening"),
        "contributing_factors": structured.get("contributing_factors"),
        "recommended_care_measures": structured.get("recommended_care_measures", []),
        "biological_explanation": structured.get("biological_explanation"),
        "professional_assessment": structured.get("professional_assessment"),
        "biology_topics": json.loads(row["biology_topics_json"]),
        "next_step_guidance": json.loads(row["next_steps_json"]),
        "gradcam_supported": bool(row["gradcam_supported"]),
        "gradcam_layer": row["gradcam_layer"],
        "images": {
            "original_url": f"/api/reports/image/{orig}" if orig else None,
            "preprocessed_url": f"/api/reports/image/{prep}" if prep else None,
            "gradcam_url": f"/api/reports/image/{gcam}" if gcam else None,
        },
        "_image_filenames": [f for f in (orig, prep, gcam) if f],
    }


def save_analysis_record(record: Dict[str, Any], db_path: Optional[Path] = None) -> None:
    structured_payload = {
        "category_group": record.get("category_group"),
        "confidence_threshold": record.get("confidence_threshold"),
        "normalized_entropy": record.get("normalized_entropy"),
        "supported_categories": record.get("supported_categories", []),
        "reported_symptoms": record.get("reported_symptoms", []),
        "what_is_happening": record.get("what_is_happening"),
        "contributing_factors": record.get("contributing_factors"),
        "recommended_care_measures": record.get("recommended_care_measures", []),
        "biological_explanation": record.get("biological_explanation"),
        "professional_assessment": record.get("professional_assessment"),
    }
    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO analyses (
                id, created_at, analysis_status, model_trained,
                predicted_label, predicted_display_name, confidence_score,
                inconclusive, inconclusive_reason, quality_score, quality_status,
                quality_json, alternatives_json, pattern_explanation,
                biology_topics_json, next_steps_json, gradcam_supported,
                gradcam_layer, original_image_name, preprocessed_image_name,
                gradcam_image_name, structured_analysis_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["id"],
                record["created_at"],
                record["analysis_status"],
                1 if record["model_trained"] else 0,
                record.get("predicted_label"),
                record.get("predicted_display_name"),
                record.get("confidence_score"),
                1 if record["inconclusive"] else 0,
                record.get("inconclusive_reason"),
                record["quality"]["quality_score"],
                record["quality"]["quality_status"],
                json.dumps(record["quality"]),
                json.dumps(record.get("alternatives", [])),
                record.get("pattern_explanation"),
                json.dumps(record.get("biology_topics", [])),
                json.dumps(record.get("next_step_guidance", [])),
                1 if record.get("gradcam_supported") else 0,
                record.get("gradcam_layer"),
                record.get("original_image_name"),
                record.get("preprocessed_image_name"),
                record.get("gradcam_image_name"),
                json.dumps(structured_payload),
            ),
        )
        conn.commit()


def list_analysis_records(limit: int = 50, db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM analyses ORDER BY created_at DESC LIMIT ?",
            (max(1, min(limit, 200)),),
        ).fetchall()
    reports = []
    for row in rows:
        item = _row_to_report(row)
        item.pop("_image_filenames", None)
        reports.append(item)
    return reports


def get_analysis_record(analysis_id: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    with get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT * FROM analyses WHERE id = ?",
            (analysis_id,),
        ).fetchone()
    if row is None:
        return None
    item = _row_to_report(row)
    item.pop("_image_filenames", None)
    return item


def delete_analysis_record(analysis_id: str, db_path: Optional[Path] = None) -> Optional[List[str]]:
    """Delete record by ID and return its associated private image filenames for cleanup."""
    with get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT original_image_name, preprocessed_image_name, gradcam_image_name FROM analyses WHERE id = ?",
            (analysis_id,),
        ).fetchone()
        if row is None:
            return None
        filenames = [f for f in (row[0], row[1], row[2]) if f]
        conn.execute("DELETE FROM analyses WHERE id = ?", (analysis_id,))
        conn.commit()
        return filenames


def delete_all_analysis_records(db_path: Optional[Path] = None) -> List[str]:
    """Delete all saved records and return all associated private filenames for cleanup."""
    with get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT original_image_name, preprocessed_image_name, gradcam_image_name FROM analyses"
        ).fetchall()
        filenames: List[str] = []
        for row in rows:
            filenames.extend([f for f in (row[0], row[1], row[2]) if f])
        conn.execute("DELETE FROM analyses")
        conn.commit()
        return filenames
