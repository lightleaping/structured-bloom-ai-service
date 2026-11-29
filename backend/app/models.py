from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from .config import SCHEMA_VERSION

DesiredChange = Literal[
    "quiet_rest", "clear_head", "focus_restart", "move_body", "sort_feelings"
]
Constraint = Literal["indoors", "no_people", "no_screen"]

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
    desired_change: DesiredChange
    available_minutes: Literal[5, 10, 20, 30]
    constraints: list[Constraint] = Field(default_factory=list)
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
    desired_change: DesiredChange
    available_minutes: Literal[5, 10, 20, 30]
    constraints: list[Constraint] = Field(default_factory=list)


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
