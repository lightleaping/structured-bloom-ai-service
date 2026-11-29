from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import (
    ALLOWED_ORIGINS,
    BACKEND_BASELINE_SHA,
    FRONTEND_BASELINE_SHA,
    SCHEMA_VERSION,
    version_payload,
)
from app.legacy import AnalyzeRequest, analyze_legacy, client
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


@app.get("/health")
def health():
    return {"status": "ok", "openai_enabled": bool(client)}


@app.post("/analyze")
def analyze(request: AnalyzeRequest):
    return analyze_legacy(request)


@app.post("/recommend")
def recommend(request: AnalyzeRequest):
    result = analyze_legacy(request)
    return {
        "recommendation": f"추천 활동: {result['activity']['title']}\n이유: {result['reason']}",
        "source": "openai_or_fallback",
    }


@app.post("/v2/check-ins/summary", response_model=SummaryResponse)
def summary(request: CheckInRequest):
    return create_summary(request)


@app.post("/v2/recommendations", response_model=RecommendationsResponse)
def recommendations(request: ConfirmedCheckIn):
    return create_recommendations(request)


@app.post("/v2/outcomes", response_model=OutcomeResponse)
def outcomes(request: OutcomeRequest):
    return record_outcome(request)
