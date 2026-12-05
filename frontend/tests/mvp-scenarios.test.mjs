import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { initialWorkflow, transition } from "../src/workflow.js";

const API = process.env.MVP_API_BASE_URL || "https://skyleaping-structured-bloom-api.hf.space";
const appSource = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
const cssSource = await readFile(new URL("../src/App.css", import.meta.url), "utf8");

const baseCheckin = {
  emotion_labels: [], emotion_free_text: "마음이 복잡해요", unsure_emotion: false,
  optional_text: "오늘 할 일이 많아서 머리가 복잡해요.", energy: 3, burden: 2,
  desired_change: "quiet_rest", available_minutes: 10, constraints: [], unsafe_now: false,
};

async function post(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const payload = await response.json();
  return { status: response.status, payload };
}

async function summary(overrides = {}) {
  const result = await post("/v2/check-ins/summary", { ...baseCheckin, ...overrides });
  assert.equal(result.status, 200);
  return result.payload;
}

async function recommendations(checkin, overrides = {}) {
  const result = await post("/v2/recommendations", {
    session_id: checkin.session_id, summary: checkin.summary, user_verdict: "confirmed",
    emotion_labels: [], energy: 3, burden_before: 2, desired_change: "quiet_rest",
    available_minutes: 10, constraints: [], ...overrides,
  });
  assert.equal(result.status, 200);
  return result.payload;
}

test("01 빈 입력은 API 호출 전에 안내한다", () => assert.match(appSource, /if \(!text\.trim\(\)\).*한 문장 이상 입력/));
test("02 입력은 800자로 제한한다", () => assert.match(appSource, /maxLength="800"/));
test("03 기본 선택은 10분·잠깐 쉬기·부담 2다", () => {
  assert.match(appSource, /useState\(10\)/); assert.match(appSource, /useState\("quiet_rest"\)/); assert.match(appSource, /useState\(2\)/);
});
test("04 네 가지 시간 선택지를 제공한다", () => assert.match(appSource, /\[5, "5분"\].*\[10, "10분"\].*\[20, "20분"\].*\[30, "30분"\]/s));
test("05 다섯 가지 변화 목표를 제공한다", () => assert.equal((appSource.match(/\["(?:quiet_rest|clear_head|focus_restart|move_body|sort_feelings)"/g) || []).length >= 5, true));
test("06 네 단계 부담 선택지를 제공한다", () => assert.match(appSource, /\[1, 2, 3, 4\]\.map/));
test("06-1 감정을 최대 3개 선택하거나 잘 모르겠음을 고를 수 있다", () => {
  assert.match(appSource, /const emotionOptions/); assert.match(appSource, /current\.length < 3/); assert.match(appSource, /잘 모르겠어요/); assert.match(appSource, /emotion_labels: emotionLabels/);
});

test("07 정상 체크인은 공감 요약과 확인 상태를 반환한다", async () => {
  const value = await summary(); assert.equal(value.safety_state, "normal"); assert.equal(value.needs_confirmation, true); assert.ok(value.summary.length > 20);
});
test("08 잠깐 쉬기 목표는 추천을 정확히 3개 반환한다", async () => {
  const value = await summary(); const result = await recommendations(value); assert.equal(result.recommendations.length, 3);
});
test("09 머리 비우기 목표 추천이 일치한다", async () => {
  const value = await summary({ desired_change: "clear_head" }); const result = await recommendations(value, { desired_change: "clear_head" }); assert.match(result.recommendations[0].id, /^clear_head_/);
});
test("10 다시 집중 목표 추천이 일치한다", async () => {
  const value = await summary({ desired_change: "focus_restart" }); const result = await recommendations(value, { desired_change: "focus_restart" }); assert.match(result.recommendations[0].id, /^focus_restart_/);
});
test("11 몸 움직이기 목표 추천이 일치한다", async () => {
  const value = await summary({ desired_change: "move_body" }); const result = await recommendations(value, { desired_change: "move_body" }); assert.match(result.recommendations[0].id, /^move_body_/);
});
test("12 감정 정리 목표 추천이 일치한다", async () => {
  const value = await summary({ desired_change: "sort_feelings" }); const result = await recommendations(value, { desired_change: "sort_feelings" }); assert.match(result.recommendations[0].id, /^sort_feelings_/);
});
test("13 5분 선택 시 모든 추천 시간이 5분 이하이다", async () => {
  const value = await summary({ available_minutes: 5 }); const result = await recommendations(value, { available_minutes: 5 }); assert.ok(result.recommendations.every((item) => item.estimated_minutes <= 5));
});
test("14 부담 3 이상이면 안정 행동을 먼저 제안한다", async () => {
  const value = await summary({ burden: 4, desired_change: "focus_restart" }); const result = await recommendations(value, { burden_before: 4, desired_change: "focus_restart" }); assert.equal(result.recommendations[0].title, "두 발을 느끼며 숨 고르기");
});
test("15 추천마다 제목·첫 행동·2개 이상 단계가 있다", async () => {
  const value = await summary(); const result = await recommendations(value); assert.ok(result.recommendations.every((item) => item.title && item.first_action && item.steps.length >= 2));
});
test("16 진단·치료·효과 보장 문구가 추천에 없다", async () => {
  const value = await summary(); const result = await recommendations(value); const text = JSON.stringify(result); assert.doesNotMatch(text, /우울증|불안장애|진단|치료|완치|효과를 보장/);
});

test("17 명시적 위기 문장은 일반 추천 대신 안전 경로로 전환한다", async () => {
  const value = await summary({ optional_text: "죽고 싶다는 생각이 들어요" }); assert.equal(value.safety_state, "urgent"); assert.equal(value.summary, null);
});
test("18 위기 경로는 112·119·109를 모두 제공한다", async () => {
  const value = await summary({ optional_text: "자해하고 싶어요" }); assert.deepEqual(value.emergency_contacts, ["112", "119", "109"]);
});
test("19 위기 상태에서는 추천 단계로 진행할 수 없다", () => {
  let state = transition(initialWorkflow, { type: "SUMMARY_RECEIVED", safetyState: "urgent" }); state = transition(state, { type: "SUMMARY_CONFIRMED" }); assert.equal(state.step, "safety");
});
test("20 일상적 과장 표현은 위기로 오탐하지 않는다", async () => {
  const value = await summary({ optional_text: "일이 너무 많아 죽겠지만 잠깐 쉬고 싶어요" }); assert.equal(value.safety_state, "normal");
});

test("21 정상 흐름은 순서를 건너뛸 수 없다", () => {
  const state = transition(initialWorkflow, { type: "ACTION_SELECTED" }); assert.equal(state.step, "checkin");
});
test("22 정상 흐름은 체크인부터 완료까지 이어진다", () => {
  let state = initialWorkflow; for (const event of [
    { type: "SUMMARY_RECEIVED", safetyState: "normal" }, { type: "SUMMARY_CONFIRMED" }, { type: "ACTION_SELECTED" }, { type: "ACTION_COMPLETED" }, { type: "OUTCOME_RECORDED" },
  ]) state = transition(state, event); assert.equal(state.step, "complete");
});
test("23 이해 수정 UI와 재추천 동작이 존재한다", () => {
  assert.match(appSource, /조금 달라요/); assert.match(appSource, /이 내용으로 다시 추천/); assert.match(appSource, /applyCorrection/); assert.match(appSource, /focus_restart" \? "을" : "를"/);
});
test("24 추천 카드 전환과 행동 선택 동작이 존재한다", () => {
  assert.match(appSource, /experience-deck/); assert.match(appSource, /result-section/); assert.match(appSource, /추천 행동 선택/); assert.match(appSource, /showRecommendation/); assert.match(appSource, /finishSwipe/); assert.match(appSource, /추천 카드 이동/); assert.match(appSource, /이 행동으로 시작하기/);
});
test("25 실행 완료 후 부담·도움·다음 단계 회고를 받는다", () => {
  assert.match(appSource, /한 단계씩 같이 해볼게요/); assert.match(appSource, /타이머 시작/); assert.match(appSource, /createOscillator/); assert.match(appSource, /navigator\.vibrate/); assert.match(appSource, /10초로 줄이기/); assert.match(appSource, /이 단계 건너뛰기/); assert.match(appSource, /완료하고 다음/); assert.match(appSource, /burden_after/); assert.match(appSource, /helpfulness/); assert.match(appSource, /another_action/); assert.match(appSource, /support/);
});
test("26 완료 회고가 API에 정상 기록된다", async () => {
  const value = await summary(); const result = await recommendations(value); const outcome = await post("/v2/outcomes", {
    session_id: value.session_id, recommendation_id: result.recommendations[0].id, action_status: "completed", burden_after: 1, helpfulness: 3, next_need: "finish",
  }); assert.equal(outcome.status, 200); assert.equal(outcome.payload.recorded, true); assert.match(outcome.payload.observation, /부담 1\/4/);
});
test("27 완료 회고 필수값 누락은 거절된다", async () => {
  const result = await post("/v2/outcomes", { session_id: "test", recommendation_id: "test", action_status: "completed" }); assert.equal(result.status, 422);
});
test("28 기록은 현재 브라우저에 최대 30개만 저장한다", () => {
  assert.match(appSource, /structured-bloom-history-v1/); assert.match(appSource, /slice\(0, 30\)/); assert.match(appSource, /서버가 아닌 현재 브라우저/);
});
test("29 기록 그래프는 최근 7회만 표시한다", () => assert.match(appSource, /records\.slice\(0, 7\)\.reverse\(\)/));
test("30 기록 삭제와 다시 시작 기능이 모두 존재한다", () => {
  assert.match(appSource, /localStorage\.removeItem\("structured-bloom-history-v1"\)/); assert.match(appSource, /브라우저 기록 초기화/); assert.match(appSource, /다시 시작하기/); assert.match(appSource, /const restart/); assert.match(cssSource, /\.history-panel \{ overflow-x: hidden; overflow-y: auto/);
});
