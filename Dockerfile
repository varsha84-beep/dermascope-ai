# Stage 1: Build React + Vite production assets
FROM node:22-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

COPY frontend/ ./
RUN npm run build


# Stage 2: Production Python runtime (Flask + Gunicorn + TensorFlow CPU + OpenCV)
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    TF_CPP_MIN_LOG_LEVEL=2 \
    TF_ENABLE_ONEDNN_OPTS=0 \
    PORT=10000 \
    SERVE_FRONTEND=true \
    DERMASCOPE_DATA_DIR=/var/data/dermascope

WORKDIR /app

# Minimal native libraries needed by OpenCV and TensorFlow on Debian slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --upgrade pip && pip install --no-cache-dir -r requirements.txt

COPY ai/ ./ai/
COPY backend/ ./backend/
COPY models/ ./models/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Ensure persistent runtime directory exists with strict permissions
RUN mkdir -p "${DERMASCOPE_DATA_DIR}/database" "${DERMASCOPE_DATA_DIR}/private_uploads" \
    && chmod 700 "${DERMASCOPE_DATA_DIR}" "${DERMASCOPE_DATA_DIR}/private_uploads"

EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=10s --start-period=45s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"10000\")}/api/health', timeout=5)" || exit 1

# Single Gunicorn process with 4 threads prevents duplicating ~800 MB TensorFlow RSS across workers
CMD ["sh", "-c", "exec gunicorn --bind 0.0.0.0:${PORT:-10000} --workers 1 --threads 4 --worker-class gthread --timeout 180 --access-logfile - --error-logfile - backend.app:app"]
