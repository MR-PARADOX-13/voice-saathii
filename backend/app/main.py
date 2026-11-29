"""FastAPI app factory: lifespan bootstrap, routers, static files, error shape."""
import logging
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import settings
from app.db import close_pool, open_pool, run_schema
from app.nlp import intent as intent_module
from app.routers import auth, customers, dashboard, dev, expenses, health, products, reports, sales, udhaar, voice
from app.security import ensure_jwt_secret
from app.seed import run_seed

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("voicesaathi.main")

STATIC_DIR = Path(__file__).parent / "static"
STATIC_ROOT = STATIC_DIR.resolve()
WEB_FALLBACK = Path(__file__).parent / "web" / "index.html"
HAS_FRONTEND_BUILD = (STATIC_DIR / "index.html").exists()


def resolve_static_file(full_path: str) -> Optional[Path]:
    """The requested file's path if it safely resolves inside the static root, else None.

    A route path parameter is already URL-decoded by Starlette, so a request
    like "/..%2f..%2fetc%2fpasswd" arrives here as the literal string
    "../../etc/passwd" with no filesystem normalization applied yet.
    """
    if not full_path:
        return None
    candidate = (STATIC_DIR / full_path).resolve()
    if candidate.is_relative_to(STATIC_ROOT) and candidate.is_file():
        return candidate
    return None


@asynccontextmanager
async def lifespan(app: FastAPI):
    pool = open_pool()
    run_schema()
    ensure_jwt_secret(pool)
    if settings.demo_mode:
        run_seed(pool)
    intent_module.load_model()
    yield
    close_pool()


def create_app() -> FastAPI:
    app = FastAPI(title="VoiceSaathi AI", version="1.0.0", lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        detail = exc.detail
        if isinstance(detail, dict) and "error" in detail and "message" in detail:
            body = detail
        else:
            body = {"error": "http_error", "message": str(detail)}
        return JSONResponse(status_code=exc.status_code, content=body)

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        return JSONResponse(
            status_code=422,
            content={"error": "validation_error", "message": str(exc.errors())},
        )

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(voice.router)
    app.include_router(dashboard.router)
    app.include_router(sales.router)
    app.include_router(expenses.router)
    app.include_router(products.router)
    app.include_router(customers.router)
    app.include_router(udhaar.router)
    app.include_router(reports.router)
    app.include_router(dev.router)

    if HAS_FRONTEND_BUILD:
        app.mount("/assets", StaticFiles(directory=STATIC_DIR / "assets"), name="assets")

        @app.get("/{full_path:path}")
        async def spa_fallback(full_path: str):
            if full_path.startswith("api/") or full_path in ("docs", "openapi.json", "health"):
                return JSONResponse(status_code=404, content={"error": "not_found", "message": "Not found."})
            candidate = resolve_static_file(full_path)
            if candidate is not None:
                return FileResponse(candidate)
            return FileResponse(STATIC_DIR / "index.html")
    else:
        @app.get("/")
        async def fallback_dashboard():
            return FileResponse(WEB_FALLBACK)

    return app


app = create_app()
