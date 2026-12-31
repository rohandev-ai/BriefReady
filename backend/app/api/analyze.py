import logging

from fastapi import APIRouter, HTTPException, status

from app.ai import (
    LLMConfigurationError,
    LLMProviderError,
    LLMRateLimitError,
    LLMResponseValidationError,
    LLMTimeoutError,
)
from app.schemas import AnalysisRequest, AnalysisResponse
from app.services import analyze_project_request

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["analysis"])


@router.post(
    "/analyze",
    response_model=AnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze a client project request",
)
def analyze_request(payload: AnalysisRequest) -> AnalysisResponse:
    """Validate a client request and return a structured, evidence-checked AnalysisResponse."""
    try:
        return analyze_project_request(payload.project_request)
    except LLMConfigurationError:
        logger.error("Analysis endpoint called while LLM configuration is incomplete.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Analysis service is not configured.",
        ) from None
    except LLMRateLimitError:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Analysis rate limit or quota exceeded. Please try again later.",
        ) from None
    except LLMTimeoutError:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Analysis request timed out. Please try again.",
        ) from None
    except LLMResponseValidationError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Analysis provider returned an invalid structured response.",
        ) from None
    except LLMProviderError as exc:
        if exc.status_code in (401, 403):
            detail = "Analysis provider rejected authentication."
        elif exc.status_code == 404:
            detail = "Configured analysis model is unavailable."
        else:
            detail = "Analysis provider error occurred."
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=detail,
        ) from None
    except Exception:
        logger.exception("Unexpected error while analyzing project request.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while analyzing the request.",
        ) from None
