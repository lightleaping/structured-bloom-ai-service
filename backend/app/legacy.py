import json
import os

from openai import OpenAI
from pydantic import BaseModel, Field

api_key = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=api_key, timeout=8.0, max_retries=0) if api_key else None


class AnalyzeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=800)
    available_time: str


def normalize_time(value: str) -> str:
    return {
        "5min": "5분",
        "10min": "10분",
        "20min": "20분",
        "30min": "30분",
    }.get(str(value), str(value))


def fallback_result(available_time: str) -> dict:
    time_label = normalize_time(available_time)
    return {
        "emotion": ["지침", "정리 필요"],
        "energy": "low",
        "situation": "생각과 감정이 조금 쌓여 있어, 부담이 낮은 회복 행동이 필요한 상태입니다.",
        "template": "soft_reset",
        "flower_theme": "tulip",
        "color_theme": "warm",
        "activity": {
            "title": "책상 위에서 가장 눈에 띄는 물건 3개만 정리하기",
            "time": time_label,
            "burden": "낮음",
            "steps": [
                "타이머를 맞추고 주변을 둘러봅니다.",
                "가장 눈에 띄는 물건 3개만 제자리로 옮깁니다.",
                "마지막에 물 한 모금을 마시고 잠깐 숨을 고릅니다.",
            ],
            "first_action": "지금 손이 닿는 물건 하나를 먼저 치우기",
        },
        "mood_message": "오늘은 크게 바꾸려 하기보다, 작은 정리 하나로 흐름을 다시 만들어도 충분합니다.",
        "drink": "따뜻한 물 또는 연한 차",
        "space": "책상 앞이나 창가처럼 바로 움직일 수 있는 곳",
        "clothes": "몸을 조이지 않는 편한 옷차림",
        "reason": "작은 정리는 생각의 과부하를 줄이고 다음 행동을 시작하기 쉽게 만들어줍니다.",
    }


def analyze_legacy(request: AnalyzeRequest) -> dict:
    if not client:
        return fallback_result(request.available_time)

    time_label = normalize_time(request.available_time)
    prompt = f"""
사용자의 입력을 바탕으로 작고 실천 가능한 활동 하나를 추천해.
사용자 입력: {request.text}
사용 가능한 시간: {time_label}
반드시 기존 Structured Bloom JSON 계약만 반환해.
필수 키: emotion, energy, situation, template, flower_theme, color_theme,
activity, mood_message, drink, space, clothes, reason.
activity 필수 키: title, time, burden, steps, first_action.
"""
    try:
        response = client.responses.create(model="gpt-4.1-mini", input=prompt)
        raw_text = response.output_text.strip().replace("```json", "").replace("```", "").strip()
        data = json.loads(raw_text)
        expected = set(fallback_result(request.available_time))
        if not expected.issubset(data) or not {
            "title", "time", "burden", "steps", "first_action"
        }.issubset(data.get("activity", {})):
            raise ValueError("legacy response contract mismatch")
        return data
    except Exception:
        return fallback_result(request.available_time)
