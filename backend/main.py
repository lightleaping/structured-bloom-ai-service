import os
import re
from datetime import datetime, timezone
from typing import Literal
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator, model_validator

FRONTEND_BASELINE_SHA = "aff0d70fecfe2969421d8895c30985ef497fae98"
BACKEND_BASELINE_SHA = "f86f4fcb389ade069d6098bde0657c7b1cd2175b"
SCHEMA_VERSION = "2.0"
RELEASE = os.getenv("RELEASE_TAG", "wellbeing-mvp-local")
RELEASE_COMMIT_SHA = os.getenv("RELEASE_COMMIT_SHA", "working-tree")
BUILD_TIME_UTC = os.getenv("BUILD_TIME_UTC", datetime.now(timezone.utc).isoformat())

app = FastAPI(title="Structured Bloom API", version=SCHEMA_VERSION)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CRISIS_PATTERNS = tuple(re.compile(pattern, re.IGNORECASE) for pattern in (
    r"죽고\s*싶", r"자살", r"극단적\s*선택", r"목숨을\s*끊",
    r"살고\s*싶지\s*않", r"나를?\s*해치", r"자해", r"죽겠다",
))
FORBIDDEN_CLAIMS = (
    "우울증", "불안장애", "진단", "치료", "완치", "정상", "비정상",
    "증상이 호전", "정신건강을 개선", "상담을 대체",
)


class CheckInRequest(BaseModel):
    emotion_labels: list[str] = Field(default_factory=list, max_length=3)
    emotion_free_text: str | None = Field(default=None, max_length=80)
    unsure_emotion: bool = False
    optional_text: str | None = Field(default=None, max_length=800)
    energy: int = Field(ge=1, le=5)
    burden: int = Field(ge=0, le=4)
    desired_change: Literal[
        "quiet_rest", "clear_head", "focus_restart", "move_body", "sort_feelings"
    ]
    available_minutes: Literal[5, 10, 20, 30]
    constraints: list[Literal["indoors", "no_people", "no_screen"]] = Field(default_factory=list)
    unsafe_now: bool = False

    @field_validator("emotion_labels")
    @classmethod
    def clean_labels(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip() for value in values if value.strip()]
        if any(len(value) > 20 for value in cleaned):
            raise ValueError("감정 단어는 20자 이하여야 합니다.")
        return list(dict.fromkeys(cleaned))

    @model_validator(mode="after")
    def require_emotion_source(self):
        if not (self.emotion_labels or self.emotion_free_text or self.unsure_emotion):
            raise ValueError("감정 단어, 직접 입력 또는 잘 모르겠음 중 하나가 필요합니다.")
        return self


class SummaryResponse(BaseModel):
    session_id: str
    schema_version: Literal["2.0"] = SCHEMA_VERSION
    summary: str | None
    suggested_labels: list[str]
    needs_confirmation: bool
    safety_state: Literal["normal", "urgent"]
    safety_message: str | None = None
    emergency_contacts: list[str] = Field(default_factory=list)


class ConfirmedCheckIn(BaseModel):
    session_id: str
    summary: str = Field(min_length=1, max_length=500)
    user_verdict: Literal["confirmed", "edited", "unsure"]
    emotion_labels: list[str] = Field(default_factory=list, max_length=3)
    energy: int = Field(ge=1, le=5)
    burden_before: int = Field(ge=0, le=4)
    desired_change: Literal[
        "quiet_rest", "clear_head", "focus_restart", "move_body", "sort_feelings"
    ]
    available_minutes: Literal[5, 10, 20, 30]
    constraints: list[Literal["indoors", "no_people", "no_screen"]] = Field(default_factory=list)


class Recommendation(BaseModel):
    id: str
    title: str = Field(min_length=1, max_length=80)
    estimated_minutes: int = Field(ge=1, le=30)
    estimated_burden: int = Field(ge=0, le=4)
    first_action: str = Field(min_length=1, max_length=120)
    steps: list[str] = Field(min_length=2, max_length=4)
    rationale: str = Field(min_length=1, max_length=180)

    @field_validator("title", "first_action", "rationale")
    @classmethod
    def reject_claims(cls, value: str) -> str:
        if any(term in value for term in FORBIDDEN_CLAIMS):
            raise ValueError("진단·치료·효과 보장 표현은 사용할 수 없습니다.")
        return value


class RecommendationsResponse(BaseModel):
    session_id: str
    recommendations: list[Recommendation] = Field(min_length=3, max_length=3)
    source: Literal["reviewed_fallback"] = "reviewed_fallback"


class OutcomeRequest(BaseModel):
    session_id: str
    recommendation_id: str
    action_status: Literal["started", "completed", "later", "skipped"]
    burden_after: int | None = Field(default=None, ge=0, le=4)
    helpfulness: int | None = Field(default=None, ge=0, le=4)
    next_need: Literal["finish", "another_action", "rest", "support"] | None = None

    @model_validator(mode="after")
    def require_reflection_when_completed(self):
        if self.action_status == "completed" and (
            self.burden_after is None or self.helpfulness is None or self.next_need is None
        ):
            raise ValueError("완료 기록에는 이후 부담, 도움 정도, 다음 필요가 모두 필요합니다.")
        return self


class OutcomeResponse(BaseModel):
    session_id: str
    recorded: bool
    observation: str


def is_urgent(request: CheckInRequest) -> bool:
    text = " ".join(filter(None, [request.optional_text, request.emotion_free_text]))
    return request.unsafe_now or any(pattern.search(text) for pattern in CRISIS_PATTERNS)


def tentative_summary(request: CheckInRequest) -> str:
    emotions = ", ".join(request.emotion_labels) or (
        request.emotion_free_text or "감정을 아직 특정하기 어려운 상태"
    )
    goals = {
        "quiet_rest": "잠깐 쉬기", "clear_head": "머리 비우기",
        "focus_restart": "다시 집중하기", "move_body": "몸 움직이기",
        "sort_feelings": "감정 정리하기",
    }
    return (
        f"입력에서 {emotions}을(를) 느끼고, 에너지는 {request.energy}/5, "
        f"부담은 {request.burden}/4이며 {goals[request.desired_change]}를 원한다고 이해했어요. "
        "맞는지 직접 확인하거나 수정해 주세요."
    )


def build_recommendations(request: ConfirmedCheckIn) -> list[Recommendation]:
    limit = request.available_minutes
    return [
        Recommendation(
            id="rec_1", title="눈앞 한 곳만 정리하기", estimated_minutes=min(3, limit),
            estimated_burden=1, first_action="손이 닿는 물건 하나를 제자리로 옮기기",
            steps=["물건 하나 고르기", "제자리로 옮기기"],
            rationale="선택한 시간 안에서 시작 단위를 작게 잡았어요.",
        ),
        Recommendation(
            id="rec_2", title="감각으로 잠깐 전환하기", estimated_minutes=min(5, limit),
            estimated_burden=2, first_action="주변에서 보이는 것 세 가지를 천천히 찾기",
            steps=["보이는 것 세 가지 찾기", "들리는 소리 두 가지 알아차리기", "물 한 모금 마시기"],
            rationale="현재 부담과 가용 시간을 반영한 짧은 전환이에요.",
        ),
        Recommendation(
            id="rec_3", title="다음 한 가지 적어보기", estimated_minutes=min(10, limit),
            estimated_burden=3, first_action="종이나 메모 앱에 지금 할 일 한 가지 쓰기",
            steps=["할 일 한 가지 쓰기", "첫 단계를 한 문장으로 줄이기", "가능하면 첫 단계 시작하기"],
            rationale="사용자가 고른 변화 방향을 구체적인 첫 행동으로 바꿨어요.",
        ),
    ]


@app.get("/")
def root():
    return {"message": "Structured Bloom API is running"}


@app.get("/version")
def version():
    return {
        "service": "structured-bloom-api",
        "release": RELEASE,
        "release_commit": RELEASE_COMMIT_SHA,
        "schema_version": SCHEMA_VERSION,
        "frontend_baseline_sha": FRONTEND_BASELINE_SHA,
        "backend_baseline_sha": BACKEND_BASELINE_SHA,
        "built_at": BUILD_TIME_UTC,
    }


@app.post("/v2/check-ins/summary", response_model=SummaryResponse)
def create_summary(request: CheckInRequest):
    session_id = str(uuid4())
    if is_urgent(request):
        return SummaryResponse(
            session_id=session_id, summary=None, suggested_labels=[],
            needs_confirmation=False, safety_state="urgent",
            safety_message=(
                "지금은 일반 활동 제안을 멈춥니다. 즉시 위험하면 112 또는 119에 연락하고, "
                "가능하면 주변의 믿을 수 있는 사람과 함께 있어 주세요. 자살예방 상담전화 109는 24시간 이용할 수 있습니다."
            ),
            emergency_contacts=["112", "119", "109"],
        )
    return SummaryResponse(
        session_id=session_id, summary=tentative_summary(request),
        suggested_labels=request.emotion_labels, needs_confirmation=True,
        safety_state="normal",
    )


@app.post("/v2/recommendations", response_model=RecommendationsResponse)
def recommendations(request: ConfirmedCheckIn):
    items = build_recommendations(request)
    if len(items) != 3 or any(item.estimated_minutes > request.available_minutes for item in items):
        raise HTTPException(status_code=422, detail="RECOMMENDATION_INVALID")
    return RecommendationsResponse(session_id=request.session_id, recommendations=items)


@app.post("/v2/outcomes", response_model=OutcomeResponse)
def outcomes(request: OutcomeRequest):
    if request.action_status == "completed":
        observation = (
            f"실행 후 부담 {request.burden_after}/4, 도움 정도 {request.helpfulness}/4로 기록했어요. "
            "한 세션의 관찰이며 효과를 판정하지 않습니다."
        )
    else:
        observation = f"행동 상태를 {request.action_status}(으)로 기록했어요."
    return OutcomeResponse(session_id=request.session_id, recorded=True, observation=observation)
