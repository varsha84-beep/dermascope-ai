"""Endpoints for reading and deleting SQLite analysis history."""

from __future__ import annotations

from flask import Blueprint, jsonify, request

from backend.database import (
    delete_all_analysis_records,
    delete_analysis_record,
    get_analysis_record,
    list_analysis_records,
)
from backend.services.storage_service import delete_private_files


history_bp = Blueprint("history", __name__, url_prefix="/api/history")


@history_bp.get("")
def list_history():
    try:
        limit = int(request.args.get("limit", 50))
    except ValueError:
        limit = 50
    records = list_analysis_records(limit=limit)
    return jsonify({"items": records, "count": len(records)}), 200


@history_bp.get("/<analysis_id>")
def get_history_report(analysis_id: str):
    record = get_analysis_record(analysis_id)
    if record is None:
        return jsonify({"error": "Analysis report not found."}), 404
    return jsonify({"report": record}), 200


@history_bp.delete("/<analysis_id>")
def delete_history_report(analysis_id: str):
    filenames = delete_analysis_record(analysis_id)
    if filenames is None:
        return jsonify({"error": "Analysis report not found."}), 404
    delete_private_files(filenames)
    return jsonify({"deleted": True, "id": analysis_id}), 200


@history_bp.delete("")
def clear_all_history():
    filenames = delete_all_analysis_records()
    delete_private_files(filenames)
    return jsonify({"deleted": True, "removed_files": len(filenames)}), 200
