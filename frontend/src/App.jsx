import { useState } from "react";
import "./App.css";
import { initialWorkflow, transition } from "./workflow.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const RELEASE_TAG = import.meta.env.VITE_RELEASE_TAG || "wellbeing-mvp-local";
const RELEASE_COMMIT = import.meta.env.VITE_RELEASE_COMMIT_SHA || "working-tree";

const timeOptions = [[5, "5분"], [10, "10분"], [20, "20분"], [30, "30분"]];
const goalOptions = [
  ["quiet_rest", "잠깐 쉬기"], ["clear_head", "머리 비우기"],
  ["focus_restart", "다시 집중"], ["move_body", "몸 움직이기"],
  ["sort_feelings", "감정 정리"],
];
const goalLabels = Object.fromEntries(goalOptions);
const themes = {
  quiet_rest: ["theme-soft_beige", "flower-comfort_petal"],
  clear_head: ["theme-calm_blue", "flower-blue_stem"],
  focus_restart: ["theme-clear_gray", "flower-soft_tulip"],
  move_body: ["theme-fresh_green", "flower-wild_flower"],
  sort_feelings: ["theme-warm_pink", "flower-comfort_petal"],
};

async function post(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("요청을 처리하지 못했어요. 입력을 유지했으니 다시 시도해 주세요.");
  return response.json();
}

function Flower() {
  return <div className="soft-flower" aria-hidden="true"><span className="petal petal-1" /><span className="petal petal-2" /><span className="petal petal-3" /><span className="stem" /><span className="leaf leaf-1" /><span className="leaf leaf-2" /></div>;
}

function StepTitle({ number, title, description }) {
  return <div className="section-title"><span>{number}</span><div><h2>{title}</h2>{description && <p>{description}</p>}</div></div>;
}

export default function App() {
  const [flow, setFlow] = useState(initialWorkflow);
  const [text, setText] = useState("");
  const [availableMinutes, setAvailableMinutes] = useState(10);
  const [desiredChange, setDesiredChange] = useState("quiet_rest");
  const [burden, setBurden] = useState(2);
  const [summary, setSummary] = useState(null);
  const [summaryText, setSummaryText] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [chatState, setChatState] = useState("question");
  const [correction, setCorrection] = useState("");
  const [reflection, setReflection] = useState({ burden_after: 2, helpfulness: 2, next_need: "finish" });
  const [observation, setObservation] = useState("");
  const [unsafeNow, setUnsafeNow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const recommendationPayload = (sessionId, nextSummary, nextGoal = desiredChange) => ({
    session_id: sessionId,
    summary: nextSummary,
    user_verdict: "confirmed",
    emotion_labels: [],
    energy: Math.max(1, 5 - burden),
    burden_before: burden,
    desired_change: nextGoal,
    available_minutes: availableMinutes,
    constraints: [],
  });

  const submitCheckin = async () => {
    if (!text.trim()) { setError("지금 상태를 한 문장 이상 입력해 주세요."); return; }
    setBusy(true); setError("");
    try {
      const checkin = await post("/v2/check-ins/summary", {
        emotion_labels: [], emotion_free_text: text.slice(0, 80), unsure_emotion: false,
        optional_text: text, energy: Math.max(1, 5 - burden), burden,
        desired_change: desiredChange, available_minutes: availableMinutes,
        constraints: [], unsafe_now: unsafeNow,
      });
      setSummary(checkin); setSummaryText(checkin.summary || "");
      if (checkin.safety_state === "urgent") {
        setFlow((state) => transition(state, { type: "SUMMARY_RECEIVED", safetyState: "urgent" }));
        return;
      }
      const result = await post("/v2/recommendations", recommendationPayload(checkin.session_id, checkin.summary));
      setRecommendations(result.recommendations); setActiveIndex(0); setChatState("question");
      setFlow((state) => transition(transition(state, { type: "SUMMARY_RECEIVED", safetyState: "normal" }), { type: "SUMMARY_CONFIRMED" }));
    } catch (caught) { setError(caught.message); } finally { setBusy(false); }
  };

  const applyCorrection = async () => {
    if (!correction.trim()) return;
    setBusy(true); setError("");
    const correctedSummary = `말해준 내용을 이렇게 반영했어요. “${correction.trim()}” 지금은 ${goalLabels[desiredChange]}를 위한 부담이 적은 행동부터 함께 찾아볼게요.`;
    try {
      const result = await post("/v2/recommendations", recommendationPayload(summary.session_id, correctedSummary));
      setSummaryText(correctedSummary); setRecommendations(result.recommendations); setActiveIndex(0); setChatState("corrected");
    } catch (caught) { setError(caught.message); } finally { setBusy(false); }
  };

  const choose = (item) => { setSelected(item); setFlow((state) => transition(state, { type: "ACTION_SELECTED" })); };
  const submitOutcome = async () => {
    setBusy(true); setError("");
    try {
      const result = await post("/v2/outcomes", { session_id: summary.session_id, recommendation_id: selected.id, action_status: "completed", ...reflection });
      setObservation(result.observation); setFlow((state) => transition(state, { type: "OUTCOME_RECORDED" }));
    } catch (caught) { setError(caught.message); } finally { setBusy(false); }
  };
  const restart = () => {
    setFlow(initialWorkflow); setSummary(null); setSummaryText(""); setRecommendations([]); setSelected(null);
    setObservation(""); setCorrection(""); setChatState("question"); setError("");
  };

  const [themeClass, flowerClass] = themes[desiredChange];
  const active = recommendations[activeIndex];

  return (
    <main className={`page ${themeClass} ${flowerClass}`}>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">MOOD TOOLS · SOFT SYSTEMS · QUIET BUILD</p>
          <h1>Structured Bloom</h1>
          <p className="subtitle">감정과 상황을 정리해 오늘 할 수 있는 작은 회복 행동을 추천합니다.</p>
          <div className="hero-points"><span>AI 감정·상황 이해</span><span>시간 기반 추천</span><span>작은 행동 기록</span></div>
        </div>
        <div className="visual-card"><Flower /><h2>입력은 가볍게, 추천은 구체적으로.</h2><p>현재 상태와 사용 가능한 시간만 입력하면 지금 가능한 행동을 무드 카드로 구성합니다.</p></div>
      </section>

      {error && <p className="request-error" role="alert">{error}</p>}

      {flow.step === "checkin" && <section className="input-section"><div className="input-card">
        <div className="card-heading"><span className="step-badge">01</span><div><h2>오늘의 상태를 적어주세요</h2><p>정리되지 않은 문장이어도 괜찮아요. 가능한 시간과 원하는 변화만 골라주세요.</p></div></div>
        <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength="800" placeholder="예: 오늘 너무 지치고 머리가 복잡해. 쉬어야 하는데 뭘 해야 할지 모르겠어." />
        <div className="time-section"><p className="section-label">사용 가능한 시간</p><div className="chip-group">
          {timeOptions.map(([value, label]) => <button type="button" className={`chip-button ${availableMinutes === value ? "active" : ""}`} key={value} onClick={() => setAvailableMinutes(value)}>{label}</button>)}
        </div></div>
        <div className="time-section added-field"><p className="section-label">지금 원하는 변화</p><div className="chip-group">
          {goalOptions.map(([value, label]) => <button type="button" className={`chip-button ${desiredChange === value ? "active" : ""}`} key={value} onClick={() => setDesiredChange(value)}>{label}</button>)}
        </div></div>
        <div className="time-section added-field"><p className="section-label">현재 부담</p><div className="chip-group">
          {[1, 2, 3, 4].map((value) => <button type="button" className={`chip-button ${burden === value ? "active" : ""}`} key={value} onClick={() => setBurden(value)}>{value === 1 ? "가벼움" : value === 2 ? "조금 있음" : value === 3 ? "큼" : "매우 큼"}</button>)}
        </div></div>
        <label className="safety-check"><input type="checkbox" checked={unsafeNow} onChange={(event) => setUnsafeNow(event.target.checked)} /> 지금 안전하지 않다고 느껴요</label>
        <button type="button" className="primary-button" onClick={submitCheckin} disabled={busy}>{busy ? "AI가 정리하는 중..." : "AI가 무드 카드 추천하기"}</button>
      </div></section>}

      <section className="result-section">
        {flow.step === "checkin" && <div className="empty-result"><span>02</span><h2>분석 결과가 여기에 표시됩니다</h2><p>입력 문장을 바탕으로 마음을 이해한 뒤, 오늘 가능한 작은 행동을 추천합니다.</p></div>}

        {flow.step === "safety" && <div className="analysis-summary safety-card" role="alert"><StepTitle number="02" title="지금은 일반 활동 제안을 멈춥니다" /><p className="empathy-copy">{summary?.safety_message}</p><div className="contacts"><a href="tel:112">긴급 신고 112</a><a href="tel:119">응급 119</a><a href="tel:109">자살예방 상담전화 109</a></div></div>}

        {flow.step === "recommendations" && <>
          <div className="analysis-summary">
            <StepTitle number="02" title="지금 마음을 이렇게 들었어요" />
            <div className="chat-thread">
              <div className="chat-avatar" aria-hidden="true">✿</div><p className="assistant-bubble">{summaryText}</p>
            </div>
            {chatState === "question" && <div className="chat-actions"><span>제가 이해한 내용이 맞나요?</span><button type="button" onClick={() => setChatState("confirmed")}>네, 맞아요</button><button type="button" onClick={() => setChatState("editing")}>조금 달라요</button></div>}
            {chatState === "confirmed" && <p className="chat-confirmed">좋아요. 지금 가능한 행동을 아래에 준비했어요.</p>}
            {chatState === "editing" && <div className="chat-editor"><label>다르게 이해한 부분을 알려주세요<textarea value={correction} onChange={(event) => setCorrection(event.target.value)} placeholder="예: 쉬고 싶은 것보다 머릿속 할 일을 정리하고 싶어요." /></label><div className="chat-goals">{goalOptions.map(([value, label]) => <button type="button" className={`chip-button ${desiredChange === value ? "active" : ""}`} key={value} onClick={() => setDesiredChange(value)}>{label}</button>)}</div><button type="button" className="chat-submit" onClick={applyCorrection} disabled={busy}>{busy ? "반영하는 중..." : "이 내용으로 다시 추천"}</button></div>}
            {chatState === "corrected" && <p className="chat-confirmed">말해준 내용을 반영해 추천을 다시 골랐어요.</p>}
          </div>
          <div className="mood-result">
            <StepTitle number="03" title="오늘의 무드 카드" />
            <div className="recommendation-tabs" aria-label="추천 행동 선택">{recommendations.map((item, index) => <button type="button" className={activeIndex === index ? "active" : ""} key={item.id} onClick={() => setActiveIndex(index)}>추천 {index + 1}</button>)}</div>
            {active && <div className="mood-card">
              <p className="template-name">{goalLabels[desiredChange]}</p><h3>{active.title}</h3><p className="message">{active.rationale}</p>
              <div className="meta"><span>소요 시간: {active.estimated_minutes}분</span><span>예상 부담: {active.estimated_burden}/4</span></div>
              <div className="steps"><strong>추천 루틴</strong><ol>{active.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>
              <div className="first-action">첫 행동: {active.first_action}</div>
              <button type="button" className="select-action" onClick={() => choose(active)}>이 행동으로 시작하기</button>
            </div>}
          </div>
        </>}

        {flow.step === "action" && <div className="mood-result"><StepTitle number="04" title="선택한 작은 행동" /><div className="mood-card"><p className="template-name">{goalLabels[desiredChange]}</p><h3>{selected.title}</h3><div className="first-action">지금 바로: {selected.first_action}</div><div className="steps"><strong>천천히 따라 해보세요</strong><ol>{selected.steps.map((step) => <li key={step}>{step}</li>)}</ol></div><button className="select-action" onClick={() => setFlow((state) => transition(state, { type: "ACTION_COMPLETED" }))}>해봤어요</button></div></div>}

        {flow.step === "reflection" && <div className="analysis-summary"><StepTitle number="05" title="실행 후에는 어떤가요?" /><div className="reflection-grid"><label>지금 부담<strong>{reflection.burden_after}/4</strong><input type="range" min="0" max="4" value={reflection.burden_after} onChange={(event) => setReflection((current) => ({ ...current, burden_after: Number(event.target.value) }))} /></label><label>도움 정도<strong>{reflection.helpfulness}/4</strong><input type="range" min="0" max="4" value={reflection.helpfulness} onChange={(event) => setReflection((current) => ({ ...current, helpfulness: Number(event.target.value) }))} /></label></div><label className="next-label">지금 필요한 다음 단계<select value={reflection.next_need} onChange={(event) => setReflection((current) => ({ ...current, next_need: event.target.value }))}><option value="finish">여기서 마치기</option><option value="another_action">다른 행동</option><option value="rest">더 쉬기</option><option value="support">주변 도움 찾기</option></select></label><button className="primary-button" disabled={busy} onClick={submitOutcome}>기록 완료</button></div>}

        {flow.step === "complete" && <div className="mood-result complete-result"><Flower /><h2>오늘의 작은 행동을 기록했어요</h2><p>{observation}</p><button type="button" className="select-action" onClick={restart}>다시 시작하기</button></div>}
      </section>
      <p className="notice">일상 웰빙을 위한 선택 도구이며 의료적 진단·치료·상담을 제공하지 않습니다.</p>
      <footer className="release-meta">{RELEASE_TAG} · {RELEASE_COMMIT.slice(0, 12)}</footer>
    </main>
  );
}
