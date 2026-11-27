from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.app.api.routes import cache, comments, diagnostics, exports, health, history, mixed_comments, songs
from backend.app.core.config import get_settings
from backend.app.core.errors import AppError, ErrorCode
from backend.app.core.logging import configure_logging, get_logger
from backend.app.schemas.common import ApiError, ErrorResponse

settings = get_settings()
configure_logging(settings)
logger = get_logger(__name__)

app = FastAPI(title=settings.app_name, version=settings.app_version)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_origin,
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost",
        "http://tauri.localhost",
        "https://tauri.localhost",
        "tauri://localhost",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppError)
async def app_error_handler(_request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(
            error=ApiError(
                code=exc.code.value,
                message=exc.message,
                detail=exc.detail,
                recoverable=exc.recoverable,
            )
        ).model_dump(mode="json"),
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content=ErrorResponse(
            error=ApiError(
                code=ErrorCode.VALIDATION_ERROR.value,
                message="请求参数不合法",
                detail=str(exc),
                recoverable=True,
            )
        ).model_dump(mode="json"),
    )


@app.exception_handler(Exception)
async def unhandled_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    logger.exception("unhandled_error", exc_info=exc)
    return JSONResponse(
        status_code=500,
        content=ErrorResponse(
            error=ApiError(
                code=ErrorCode.INTERNAL_ERROR.value,
                message="服务内部错误",
                detail=None,
                recoverable=True,
            )
        ).model_dump(mode="json"),
    )


app.include_router(health.router)
app.include_router(songs.router)
app.include_router(comments.router)
app.include_router(mixed_comments.router)
app.include_router(exports.router)
app.include_router(history.router)
app.include_router(cache.router)
app.include_router(diagnostics.router)
