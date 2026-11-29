from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import (
    ALLOWED_ORIGINS,
    BACKEND_BASELINE_SHA,
    FRONTEND_BASELINE_SHA,
    SCHEMA_VERSION,
    version_payload,
)
from app.models import (
    CheckInRequest,
    ConfirmedCheckIn,
    OutcomeRequest,
    OutcomeResponse,
    RecommendationsResponse,
    SummaryResponse,
)
from app.service import create_recommendations, create_summary, record_outcome

app = FastAPI(title="Structured Bloom API", version=SCHEMA_VERSION)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(ALLOWED_ORIGINS),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/")
def root():
    return {"message": "Structured Bloom API is running"}


@app.get("/version")
def version():
    return version_payload()


@app.post("/v2/check-ins/summary", response_model=SummaryResponse)
def summary(request: CheckInRequest):
    return create_summary(request)


@app.post("/v2/recommendations", response_model=RecommendationsResponse)
def recommendations(request: ConfirmedCheckIn):
    return create_recommendations(request)


@app.post("/v2/outcomes", response_model=OutcomeResponse)
def outcomes(request: OutcomeRequest):
    return record_outcome(request)
