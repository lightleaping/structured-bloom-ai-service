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

ACTION_CATALOG = {
    "quiet_rest": [
        ("어깨 힘을 풀고 숨 고르기", 3, 1, "등을 기대고 어깨를 한 번 천천히 내리기", ["편하게 기대기", "어깨를 올렸다 내리기", "세 번 천천히 호흡하기"], "해야 할 일을 멈추지 않아도 짧게 긴장을 낮출 수 있는 행동이에요."),
        ("따뜻한 한 모금 쉬기", 5, 1, "물이나 차를 한 잔 준비하기", ["마실 것을 준비하기", "온도와 향을 느끼기", "서두르지 않고 마시기"], "감각에 집중하며 잠깐 쉬어갈 수 있도록 골랐어요."),
        ("화면에서 잠시 눈 떼기", 10, 2, "휴대전화나 모니터를 뒤집어 두기", ["화면을 내려놓기", "먼 곳을 바라보기", "편한 자세로 잠깐 머물기"], "입력 자극을 줄이고 회복할 여백을 만드는 행동이에요."),
    ],
    "clear_head": [
        ("머릿속 할 일 꺼내놓기", 5, 1, "종이나 메모 앱을 열기", ["떠오르는 일을 모두 적기", "오늘이 아닌 일에 표시하기", "지금 볼 한 가지만 남기기"], "생각을 기억하려는 부담을 바깥으로 옮기는 행동이에요."),
        ("눈앞 한 곳만 비우기", 5, 2, "손이 닿는 물건 하나를 제자리로 옮기기", ["작은 범위 하나 정하기", "필요 없는 물건 세 개 치우기", "비워진 곳 바라보기"], "보이는 정보를 줄여 머리가 쉴 공간을 만들어요."),
        ("감각으로 현재 돌아오기", 10, 2, "주변에서 보이는 것 세 가지 찾기", ["보이는 것 세 가지 찾기", "들리는 소리 두 가지 듣기", "몸에 닿는 감각 하나 느끼기"], "복잡한 생각에서 잠시 벗어나 현재 감각에 집중하도록 도와요."),
    ],
    "focus_restart": [
        ("다음 한 줄만 적기", 3, 1, "지금 끝내고 싶은 일을 한 문장으로 쓰기", ["할 일 한 문장 쓰기", "첫 동작에 밑줄 긋기"], "다시 시작해야 할 범위를 작게 줄이는 행동이에요."),
        ("5분 시작 타이머", 5, 2, "5분 타이머를 맞추기", ["필요한 화면이나 도구만 열기", "5분 타이머 시작하기", "끝나면 계속할지 다시 선택하기"], "완료보다 시작에 초점을 맞춰 진입 부담을 낮췄어요."),
        ("방해 요소 잠시 치우기", 10, 3, "알림을 10분 동안 끄기", ["알림 잠시 끄기", "필요 없는 창 닫기", "한 가지 작업만 시작하기"], "짧은 시간 동안 선택지를 줄여 집중할 환경을 만들어요."),
    ],
    "move_body": [
        ("자리에서 기지개 켜기", 3, 1, "두 발을 바닥에 붙이기", ["두 발로 바닥 느끼기", "팔을 위로 천천히 뻗기", "목과 어깨 가볍게 돌리기"], "공간을 옮기지 않고도 몸의 흐름을 바꿀 수 있어요."),
        ("집 안 한 바퀴 걷기", 5, 1, "자리에서 일어나 문 쪽으로 걷기", ["자리에서 일어나기", "천천히 한 바퀴 걷기", "돌아와 물 한 모금 마시기"], "부담이 낮은 움직임으로 굳은 자세를 전환해요."),
        ("바깥 공기 짧게 만나기", 10, 2, "현관이나 창가로 이동하기", ["겉옷이나 신발 준비하기", "가까운 곳까지 걷기", "호흡을 느끼며 돌아오기"], "환경과 몸을 함께 바꾸는 짧은 움직임이에요."),
    ],
    "sort_feelings": [
        ("지금 마음에 이름 붙이기", 3, 1, "가장 가까운 감정 단어 하나 적기", ["감정 단어 하나 고르기", "그 감정의 세기를 숫자로 적기"], "감정을 해결하기 전에 알아차리는 데 집중하는 행동이에요."),
        ("사실과 마음 나눠 적기", 5, 2, "종이에 선을 하나 그어 두 칸 만들기", ["왼쪽에 있었던 일 쓰기", "오른쪽에 느낀 마음 쓰기", "지금 필요한 것 한 단어 적기"], "상황과 감정을 분리해 조금 더 선명하게 바라보도록 해요."),
        ("나에게 짧은 답장 쓰기", 10, 2, "친한 사람에게 말하듯 첫 문장 쓰기", ["지금 힘든 점 한 줄 쓰기", "그럴 수 있다고 답하기", "오늘 할 수 있는 배려 하나 적기"], "자기 평가보다 이해에 가까운 문장으로 마음을 정리해요."),
    ],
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
    catalog = list(ACTION_CATALOG[request.desired_change])
    if request.burden_before >= 3 and request.desired_change != "quiet_rest":
        grounding = (
            "두 발을 느끼며 숨 고르기", 3, 1,
            "두 발을 바닥에 편하게 붙이기",
            ["발바닥이 닿는 감각 느끼기", "어깨 힘을 천천히 풀기", "편한 속도로 세 번 호흡하기"],
            "부담이 큰 지금은 생각을 정리하기 전에 현재 감각으로 돌아오는 행동을 먼저 골랐어요.",
        )
        catalog = [grounding, *catalog[:2]]
    items = []
    for index, (title, minutes, item_burden, first_action, steps, rationale) in enumerate(
        catalog, start=1
    ):
        items.append(Recommendation(
            id=f"{request.desired_change}_{index}", title=title,
            estimated_minutes=min(minutes, limit), estimated_burden=item_burden,
            first_action=first_action, steps=steps, rationale=rationale,
        ))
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
