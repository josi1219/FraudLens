import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from fraudlens_api.schemas import ErrorBody, ErrorCode, ErrorDetail, ErrorResponse

MAX_ERROR_DETAILS = 20

logger = logging.getLogger(__name__)


class ApiError(Exception):
    def __init__(
        self,
        status_code: int,
        code: ErrorCode,
        message: str,
        details: list[ErrorDetail] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details[:MAX_ERROR_DETAILS] if details else None


def error_response(status_code: int, body: ErrorBody) -> JSONResponse:
    content = ErrorResponse(error=body).model_dump(exclude_none=True)
    return JSONResponse(status_code=status_code, content=content)


def batch_not_found(batch_id: str) -> ApiError:
    return ApiError(404, "batch_not_found", f"Batch {batch_id} does not exist or has expired.")


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ApiError, _handle_api_error)  # type: ignore[arg-type]
    app.add_exception_handler(RequestValidationError, _handle_validation_error)  # type: ignore[arg-type]
    app.add_exception_handler(StarletteHTTPException, _handle_http_error)  # type: ignore[arg-type]
    app.add_exception_handler(Exception, _handle_unexpected_error)


async def _handle_api_error(_: Request, error: ApiError) -> JSONResponse:
    body = ErrorBody(code=error.code, message=error.message, details=error.details)
    return error_response(error.status_code, body)


async def _handle_validation_error(_: Request, error: RequestValidationError) -> JSONResponse:
    details = [
        ErrorDetail(
            message=problem["msg"], column=".".join(str(part) for part in problem["loc"][1:])
        )
        for problem in error.errors()[:MAX_ERROR_DETAILS]
    ]
    body = ErrorBody(code="validation_error", message="The request is invalid.", details=details)
    return error_response(422, body)


async def _handle_http_error(_: Request, error: StarletteHTTPException) -> JSONResponse:
    code: ErrorCode = "not_found" if error.status_code == 404 else "validation_error"
    return error_response(error.status_code, ErrorBody(code=code, message=str(error.detail)))


async def _handle_unexpected_error(request: Request, error: Exception) -> JSONResponse:
    logger.error(
        "unhandled_error path=%s error_type=%s",
        request.url.path,
        type(error).__name__,
        exc_info=error,
    )
    return error_response(
        500, ErrorBody(code="internal_error", message="An unexpected error occurred.")
    )
