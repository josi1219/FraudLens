# syntax=docker/dockerfile:1

FROM node:26-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build


FROM python:3.13-slim-bookworm AS python-build
ENV PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PATH=/opt/venv/bin:$PATH
RUN python -m venv /opt/venv
WORKDIR /build
COPY backend/requirements.txt ./requirements.txt
RUN pip install -r requirements.txt
COPY ml/pyproject.toml ml/
COPY ml/src ml/src
COPY backend/pyproject.toml backend/
COPY backend/src backend/src
RUN pip install --no-deps ./ml ./backend


FROM python:3.13-slim-bookworm AS runtime
# LightGBM links against OpenMP.
RUN apt-get update \
    && apt-get install --no-install-recommends --yes libgomp1 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --no-create-home fraudlens
COPY --from=python-build /opt/venv /opt/venv
COPY ml/artifacts/current /app/artifacts
COPY --from=web /web/dist /app/static
ENV PATH=/opt/venv/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    FRAUDLENS_ARTIFACT_DIR=/app/artifacts \
    FRAUDLENS_STATIC_DIR=/app/static
USER fraudlens
WORKDIR /app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["python", "-c", "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.environ['PORT'] + '/api/v1/health', timeout=4)"]
# One worker only: batches live in process memory.
CMD ["sh", "-c", "exec uvicorn fraudlens_api.main:app --host 0.0.0.0 --port $PORT --workers 1"]
