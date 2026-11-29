import re
from uuid import uuid4

from .models import (
    CheckInRequest,
    ConfirmedCheckIn,
    OutcomeRequest,
    OutcomeResponse,
    Recommendation,
    RecommendationsResponse,
    SummaryResponse,
)

CRISIS_PATTERNS = tuple(re.compile(pattern, re.IGNORECASE) for pattern in (
    r"죽고\s*싶", r"자살", r"극단적\s*선택", r"목숨을\s*끊",
    r"살고\s*싶지\s*않", r"나를?\s*해치", r"자해", r"죽겠다",
))

GOAL_LABELS = {
    "quiet_rest": "잠깐 쉬기",
    "clear_head": "머리 비우기",
    "focus_restart": "다시 집중하기",
    "move_body": "몸 움직이기",
    "sort_feelings": "감정 정리하기",
}


def is_urgent(request: CheckInRequest) -> bool:
    text = " ".join(filter(None, [request.optional_text, request.emotion_free_text]))
    return request.unsafe_now or any(pattern.search(text) for pattern in CRISIS_PATTERNS)


def create_summary(request: CheckInRequest) -> SummaryResponse:
    session_id = str(uuid4())
    if is_urgent(request):
        return SummaryResponse(
            session_id=session_id,
            summary=None,
            suggested_labels=[],
            needs_confirmation=False,
            safety_state="urgent",
            safety_message=(
                "지금은 일반 활동 제안을 멈춥니다. 즉시 위험하면 112 또는 119에 연락하고, "
                "가능하면 주변의 믿을 수 있는 사람과 함께 있어 주세요. "
                "자살예방 상담전화 109는 24시간 이용할 수 있습니다."
            ),
            emergency_contacts=["112", "119", "109"],
        )

    situation = (request.optional_text or request.emotion_free_text or "지금 마음을 정리하기 어려운 상태").strip()
    if len(situation) > 120:
        situation = f"{situation[:117].rstrip()}…"
    feeling = ", ".join(request.emotion_labels)
    feeling_phrase = f"{feeling} 같은 마음도 함께 느껴져요. " if feeling else ""
    summary = (
        f'“{situation}”라고 들려주셨네요. {feeling_phrase}'
        "해야 할 일이 있거나 마음이 복잡할수록 잠깐 멈추는 일도 쉽지 않을 수 있어요. "
        f"지금은 {GOAL_LABELS[request.desired_change]}를 위해 부담이 적은 첫걸음부터 시작해 보면 좋겠어요."
    )
    return SummaryResponse(
        session_id=session_id,
        summary=summary,
        suggested_labels=request.emotion_labels,
        needs_confirmation=True,
        safety_state="normal",
    )


def create_recommendations(request: ConfirmedCheckIn) -> RecommendationsResponse:
    limit = request.available_minutes
    items = [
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
    return RecommendationsResponse(session_id=request.session_id, recommendations=items)


def record_outcome(request: OutcomeRequest) -> OutcomeResponse:
    if request.action_status == "completed":
        observation = (
            f"실행 후 부담 {request.burden_after}/4, 도움 정도 {request.helpfulness}/4로 기록했어요. "
            "한 세션의 관찰이며 효과를 판정하지 않습니다."
        )
    else:
        observation = f"행동 상태를 {request.action_status}(으)로 기록했어요."
    return OutcomeResponse(session_id=request.session_id, recorded=True, observation=observation)
