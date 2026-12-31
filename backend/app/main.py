from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analyze_router
from app.config import get_settings

settings = get_settings()

app = FastAPI(
    title="BriefReady API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

app.include_router(analyze_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}
