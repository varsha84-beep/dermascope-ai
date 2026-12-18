"""Flask application factory and entry point for DermaScope AI."""

from __future__ import annotations

import os
import secrets

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import RequestEntityTooLarge
from werkzeug.middleware.proxy_fix import ProxyFix

from ai.inference import MODEL_PATH, _load_model_and_metadata
from backend.config import FRONTEND_DIST_DIR, MAX_UPLOAD_BYTES, ensure_directories
from backend.database import init_db
from backend.routes.analysis_routes import analysis_bp
from backend.routes.history_routes import history_bp
from backend.routes.model_routes import model_bp


def create_app(test_config: dict | None = None) -> Flask:
    ensure_directories()
    init_db()

    app = Flask(__name__)
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
    app.config["SECRET_KEY"] = os.environ.get("DERMASCOPE_SECRET_KEY") or secrets.token_hex(32)
    app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_BYTES + 4096

    if test_config:
        app.config.update(test_config)

    # Pre-load trained MobileNetV2 model on container startup in production/runtime
    if not app.config.get("TESTING") and MODEL_PATH.is_file():
        _load_model_and_metadata()

    allowed_origins = os.environ.get(
        "DERMASCOPE_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    CORS(app, resources={r"/api/*": {"origins": [o.strip() for o in allowed_origins if o.strip()]}})

    app.register_blueprint(model_bp)
    app.register_blueprint(analysis_bp)
    app.register_blueprint(history_bp)

    serve_frontend_flag = os.environ.get("SERVE_FRONTEND", "auto").strip().lower()
    has_frontend_dist = (FRONTEND_DIST_DIR / "index.html").is_file()
    should_serve_frontend = (
        serve_frontend_flag == "true"
        or (serve_frontend_flag == "auto" and has_frontend_dist and not app.config.get("TESTING"))
    )

    if should_serve_frontend and has_frontend_dist:
        @app.get("/")
        def serve_spa_index():
            return send_from_directory(FRONTEND_DIST_DIR, "index.html")

        @app.get("/<path:asset_path>")
        def serve_spa_assets(asset_path: str):
            if asset_path.startswith("api/"):
                return jsonify({"error": "Requested API endpoint was not found."}), 404
            dist_root = FRONTEND_DIST_DIR.resolve()
            candidate = (dist_root / asset_path).resolve()
            if candidate.is_file() and candidate.is_relative_to(dist_root):
                return send_from_directory(FRONTEND_DIST_DIR, asset_path)
            return send_from_directory(FRONTEND_DIST_DIR, "index.html")

    @app.after_request
    def apply_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    @app.errorhandler(RequestEntityTooLarge)
    def handle_file_too_large(_err):
        return (
            jsonify(
                {
                    "error": f"Uploaded payload exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB maximum limit."
                }
            ),
            413,
        )

    @app.errorhandler(404)
    def handle_not_found(_err):
        return jsonify({"error": "Requested API endpoint was not found."}), 404

    return app


app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="127.0.0.1", port=port, debug=debug)
