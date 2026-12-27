import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.api.health import health_payload, readiness_payload
from backend.api.routers import adtech, internal, reports, requests, runs
from backend.core.errors import register_error_handlers
from backend.core.logging import configure_logging
from backend.db.database import init_db


class _RedactTokens(logging.Filter):
    """Capability tokens and IPN secrets must never reach access logs."""
    import re
    _pattern = re.compile(r'(token|sig|secret|code|state)=[^&\s]+')

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.args, tuple):
            record.args = tuple(self._pattern.sub(r"\1[REDACTED]", a) if isinstance(a, str) else a for a in record.args)
        if isinstance(record.msg, str):
            record.msg = self._pattern.sub(r"\1[REDACTED]", record.msg)
        return True


def _install_log_redaction() -> None:
    for name in ("uvicorn.access", "uvicorn.error", "uvicorn"):
        logging.getLogger(name).addFilter(_RedactTokens())


def create_app() -> FastAPI:
    configure_logging()
    _install_log_redaction()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        init_db()
        logging.getLogger(__name__).info("backend_startup_ok")
        yield

    app = FastAPI(title="Clarvix Ops Backend", version="0.1.0", lifespan=lifespan)
    allowed_origins = [item.strip() for item in os.getenv("ADTOWER_CORS_ORIGINS", "https://clarvix.net,https://www.clarvix.net").split(",") if item.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    register_error_handlers(app)

    @app.middleware("http")
    async def limit_body_size(request, call_next):
        length = request.headers.get("content-length")
        if length and length.isdigit() and int(length) > 65536:
            from fastapi.responses import JSONResponse
            return JSONResponse(status_code=413, content={"error": {"code": "payload_too_large", "message": "Payload too large"}})
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Cache-Control", "no-store") if request.url.path.startswith("/adtech/") and "report" not in request.url.path else None
        return response

    app.include_router(requests.router)
    app.include_router(runs.router)
    app.include_router(reports.router)
    app.include_router(internal.router)
    app.include_router(adtech.public_router)
    app.include_router(adtech.router)

    @app.get("/health")
    def health() -> dict:
        return health_payload()

    @app.get("/ready")
    def ready() -> dict:
        payload, code = readiness_payload()
        if code != 200:
            raise HTTPException(status_code=code, detail=payload)
        return payload

    return app


app = create_app()
