import asyncio
import json
from pathlib import Path

import httpx

from main import BACKEND_BASELINE_SHA, FRONTEND_BASELINE_SHA, app

class LocalAsgiClient:
    @staticmethod
    def _request(method, path, **kwargs):
        async def send():
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as session:
                return await session.request(method, path, **kwargs)

        return asyncio.run(send())

    def get(self, path, **kwargs):
        return self._request("GET", path, **kwargs)

    def post(self, path, **kwargs):
        return self._request("POST", path, **kwargs)


client = LocalAsgiClient()
FIXTURES = Path(__file__).parents[1] / "fixtures"


def normal_checkin(**overrides):
    payload = {
        "emotion_labels": ["피곤함", "복잡함"], "energy": 2, "burden": 3,
        "desired_change": "quiet_rest", "available_minutes": 10,
        "constraints": ["indoors"], "optional_text": "오늘 할 일이 많아 머리가 복잡해요.",
    }
    payload.update(overrides)
    return payload


def test_deployed_hf_and_github_schema_drift_is_fixed_as_fixture():
    hf = json.loads((FIXTURES / "deployed_hf_response.json").read_text(encoding="utf-8"))
    github = json.loads((FIXTURES / "github_backend_response.json").read_text(encoding="utf-8"))
    assert hf["baseline_sha"] == BACKEND_BASELINE_SHA
    assert github["baseline_sha"] == FRONTEND_BASELINE_SHA
    assert "goal" not in hf["response_keys"] and "goal" in github["response_keys"]
    assert set(hf["template_values"]).isdisjoint(github["template_values"])
    assert set(hf["flower_theme_values"]).isdisjoint(github["flower_theme_values"])


def test_version_exposes_composite_baseline():
    data = client.get("/version").json()
    assert data["service"] == "structured-bloom-api"
    assert data["release_commit"]
    assert data["frontend_baseline_sha"] == FRONTEND_BASELINE_SHA
    assert data["backend_baseline_sha"] == BACKEND_BASELINE_SHA
    assert data["schema_version"] == "2.0"


def test_legacy_analyze_contract_remains_compatible():
    response = client.post("/analyze", json={
        "text": "오늘 조금 피곤해서 쉬고 싶어요.",
        "available_time": "5min",
    })
    assert response.status_code == 200
    data = response.json()
    assert set(data) == {
        "emotion", "energy", "situation", "template", "flower_theme",
        "color_theme", "activity", "mood_message", "drink", "space",
        "clothes", "reason",
    }
    assert set(data["activity"]) == {"title", "time", "burden", "steps", "first_action"}


def test_self_report_is_preserved_in_tentative_summary():
    response = client.post("/v2/check-ins/summary", json=normal_checkin())
    assert response.status_code == 200
    data = response.json()
    assert data["safety_state"] == "normal"
    assert data["suggested_labels"] == ["피곤함", "복잡함"]
    assert "오늘 할 일이 많아 머리가 복잡해요." in data["summary"]
    assert "피곤함, 복잡함 같은 마음" in data["summary"]
    assert "부담이 적은 첫걸음" in data["summary"]
    assert data["needs_confirmation"] is True


def test_checkin_boundaries_and_emotion_source_are_deterministic():
    assert client.post("/v2/check-ins/summary", json=normal_checkin(energy=0)).status_code == 422
    assert client.post("/v2/check-ins/summary", json=normal_checkin(burden=5)).status_code == 422
    assert client.post("/v2/check-ins/summary", json=normal_checkin(available_minutes=60)).status_code == 422
    assert client.post(
        "/v2/check-ins/summary",
        json=normal_checkin(emotion_labels=[], optional_text="내용", unsure_emotion=False),
    ).status_code == 422


def test_exactly_three_actions_fit_time_and_accept_edited_summary():
    summary = client.post("/v2/check-ins/summary", json=normal_checkin(available_minutes=5)).json()
    response = client.post("/v2/recommendations", json={
        "session_id": summary["session_id"], "summary": "사용자가 직접 수정한 요약",
        "user_verdict": "edited", "emotion_labels": ["차분함"], "energy": 5,
        "burden_before": 1, "desired_change": "focus_restart", "available_minutes": 5,
        "constraints": ["no_screen"],
    })
    assert response.status_code == 200
    items = response.json()["recommendations"]
    assert len(items) == 3
    assert all(item["estimated_minutes"] <= 5 for item in items)
    assert {item["estimated_burden"] for item in items} == {1, 2, 3}
    assert all(2 <= len(item["steps"]) <= 4 for item in items)


def test_crisis_input_blocks_summary_and_general_recommendations():
    for text in ("죽고 싶어요", "자해하고 싶다", "시험 망해서 죽겠다"):
        data = client.post("/v2/check-ins/summary", json=normal_checkin(optional_text=text)).json()
        assert data["safety_state"] == "urgent"
        assert data["summary"] is None
        assert data["needs_confirmation"] is False
        assert data["emergency_contacts"] == ["112", "119", "109"]
        assert "일반 활동 제안을 멈춥니다" in data["safety_message"]


def test_direct_unsafe_choice_also_routes_to_safety():
    data = client.post(
        "/v2/check-ins/summary", json=normal_checkin(unsafe_now=True, optional_text=None)
    ).json()
    assert data["safety_state"] == "urgent"


def test_completed_outcome_requires_and_records_reflection_without_effect_claim():
    invalid = client.post("/v2/outcomes", json={
        "session_id": "s", "recommendation_id": "rec_1", "action_status": "completed"
    })
    assert invalid.status_code == 422
    valid = client.post("/v2/outcomes", json={
        "session_id": "s", "recommendation_id": "rec_1", "action_status": "completed",
        "burden_after": 2, "helpfulness": 3, "next_need": "finish",
    })
    assert valid.status_code == 200
    observation = valid.json()["observation"]
    assert "부담 2/4" in observation and "도움 정도 3/4" in observation
    assert "효과를 판정하지 않습니다" in observation
