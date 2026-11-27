import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import APIRouter, FastAPI
from fastapi.responses import FileResponse, Response
from fraudlens_ml.artifacts import ArtifactError
from starlette.formparsers import MultiPartParser

from fraudlens_api.container import build_services
from fraudlens_api.errors import ApiError, register_error_handlers
from fraudlens_api.routes import batches, scoring, system
from fraudlens_api.settings import BYTES_PER_MB, Settings, get_settings

API_PREFIX = "/api/v1"
ASSET_CACHE_CONTROL = "public, max-age=31536000, immutable"
INDEX_CACHE_CONTROL = "no-cache"

logger = logging.getLogger(__name__)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    logging.basicConfig(
        level=settings.log_level.upper(), format="%(levelname)s %(name)s %(message)s"
    )
    # Starlette spools multipart uploads above 1 MB to disk; uploads must stay in memory.
    MultiPartParser.spool_max_size = (settings.max_upload_mb + 1) * BYTES_PER_MB

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        try:
            app.state.services = build_services(settings)
        except ArtifactError as error:
            logger.critical(
                "invalid_model_artifacts artifact_dir=%s error=%s", settings.artifact_dir, error
            )
            raise
        yield

    app = FastAPI(
        title="FraudLens API",
        version="1.0.0",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        redoc_url=None,
        lifespan=lifespan,
    )
    register_error_handlers(app)

    api = APIRouter(prefix=API_PREFIX)
    for module in (system, batches, scoring):
        api.include_router(module.router)
    app.include_router(api)

    if settings.static_dir is not None and settings.static_dir.is_dir():
        _serve_frontend(app, settings.static_dir.resolve())
    return app


def _serve_frontend(app: FastAPI, static_dir: Path) -> None:
    index_file = static_dir / "index.html"

    @app.get("/{path:path}", include_in_schema=False)
    def serve_frontend(path: str) -> Response:
        if path == "api" or path.startswith("api/"):
            raise ApiError(404, "not_found", "The requested API endpoint does not exist.")
        candidate = (static_dir / path).resolve()
        if path and candidate.is_relative_to(static_dir) and candidate.is_file():
            cache = ASSET_CACHE_CONTROL if path.startswith("assets/") else INDEX_CACHE_CONTROL
            return FileResponse(candidate, headers={"Cache-Control": cache})
        return FileResponse(index_file, headers={"Cache-Control": INDEX_CACHE_CONTROL})
