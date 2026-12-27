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


def create_app() -> FastAPI:
    configure_logging()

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
