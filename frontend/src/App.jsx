import { useState } from "react";
import "./App.css";
import { initialWorkflow, transition } from "./workflow.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const RELEASE_TAG = import.meta.env.VITE_RELEASE_TAG || "wellbeing-mvp-local";
const RELEASE_COMMIT = import.meta.env.VITE_RELEASE_COMMIT_SHA || "working-tree";

const timeOptions = [5, 10, 20, 30];
const goalOptions = [
  ["quiet_rest", "잠깐 쉬기"],
  ["clear_head", "머리 비우기"],
  ["focus_restart", "다시 집중하기"],
  ["move_body", "몸 움직이기"],
  ["sort_feelings", "감정 정리하기"],
];
const themeByGoal = {
  quiet_rest: "theme-rest",
  clear_head: "theme-clear",
  focus_restart: "theme-focus",
  move_body: "theme-move",
  sort_feelings: "theme-feelings",
};

async function post(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error("요청을 처리하지 못했어요. 입력을 유지했으니 다시 시도해 주세요.");
  }
  return response.json();
}

function Flower() {
  return (
    <div className="soft-flower" aria-hidden="true">
      <span className="petal petal-1" />
      <span className="petal petal-2" />
      <span className="petal petal-3" />
      <span className="stem" />
      <span className="leaf leaf-1" />
      <span className="leaf leaf-2" />
    </div>
  );
}

function Scale({ label, value, onChange }) {
  return (
    <fieldset className="scale">
      <legend>{label} <strong>{value}/4</strong></legend>
      <input aria-label={label} type="range" min="0" max="4" value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </fieldset>
  );
}

export default function App() {
  const [flow, setFlow] = useState(initialWorkflow);
  const [text, setText] = useState("");
  const [availableMinutes, setAvailableMinutes] = useState(10);
  const [desiredChange, setDesiredChange] = useState("quiet_rest");
  const [burden, setBurden] = useState(2);
  const [summary, setSummary] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reflection, setReflection] = useState({ burden_after: 2, helpfulness: 2, next_need: "finish" });
  const [observation, setObservation] = useState("");
  const [unsafeNow, setUnsafeNow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submitCheckin = async () => {
    if (!text.trim()) {
      setError("지금 상태를 한 문장 이상 입력해 주세요.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const checkin = await post("/v2/check-ins/summary", {
        emotion_labels: [],
        emotion_free_text: text.slice(0, 80),
        unsure_emotion: false,
        optional_text: text,
        energy: Math.max(1, 5 - burden),
        burden,
        desired_change: desiredChange,
        available_minutes: availableMinutes,
        constraints: [],
        unsafe_now: unsafeNow,
      });
      setSummary(checkin);
      if (checkin.safety_state === "urgent") {
        setFlow((state) => transition(state, { type: "SUMMARY_RECEIVED", safetyState: "urgent" }));
        return;
      }
      const result = await post("/v2/recommendations", {
        session_id: checkin.session_id,
        summary: checkin.summary,
        user_verdict: "confirmed",
        emotion_labels: [],
        energy: Math.max(1, 5 - burden),
        burden_before: burden,
        desired_change: desiredChange,
        available_minutes: availableMinutes,
        constraints: [],
      });
      setRecommendations(result.recommendations);
      setFlow((state) => transition(
        transition(state, { type: "SUMMARY_RECEIVED", safetyState: "normal" }),
        { type: "SUMMARY_CONFIRMED" },
      ));
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const choose = (item) => {
    setSelected(item);
    setFlow((state) => transition(state, { type: "ACTION_SELECTED" }));
  };

  const submitOutcome = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await post("/v2/outcomes", {
        session_id: summary.session_id,
        recommendation_id: selected.id,
        action_status: "completed",
        ...reflection,
      });
      setObservation(result.observation);
      setFlow((state) => transition(state, { type: "OUTCOME_RECORDED" }));
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setFlow(initialWorkflow);
    setSummary(null);
    setRecommendations([]);
    setSelected(null);
    setObservation("");
    setError("");
  };

  const themeClass = themeByGoal[desiredChange] || "theme-rest";
  const beforeResult = flow.step === "checkin";

  return (
    <main className={`page ${themeClass}`}>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">MOOD TOOLS · SOFT SYSTEMS · QUIET BUILD</p>
          <h1>Structured Bloom</h1>
          <p className="subtitle">감정과 상황을 정리해 오늘 할 수 있는 작은 회복 행동을 추천합니다.</p>
          <div className="hero-points"><span>상태 이해</span><span>시간 기반 추천</span><span>작은 행동 기록</span></div>
        </div>
        <div className="visual-card">
          <Flower />
          <h2>입력은 가볍게, 추천은 구체적으로.</h2>
          <p>지금 상태와 가능한 시간만 알려주면 부담이 적은 첫 행동을 함께 찾습니다.</p>
        </div>
      </section>

      {error && <p role="alert" className="request-error">{error}</p>}

      {flow.step === "checkin" && (
        <section className="input-card">
          <div className="section-title"><span>01</span><div><h2>오늘의 상태를 적어주세요</h2><p>정리되지 않은 문장이어도 괜찮아요.</p></div></div>
          <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength="800" placeholder="예: 오늘 할 일이 많아 지쳤고, 잠깐 머리를 비우고 싶어." />
          <div className="field-group"><p className="section-label">사용 가능한 시간</p><div className="chip-group">
            {timeOptions.map((minutes) => <button type="button" className={availableMinutes === minutes ? "active" : ""} key={minutes} onClick={() => setAvailableMinutes(minutes)}>{minutes}분</button>)}
          </div></div>
          <div className="field-group"><p className="section-label">지금 원하는 변화</p><div className="chip-group">
            {goalOptions.map(([value, label]) => <button type="button" className={desiredChange === value ? "active" : ""} key={value} onClick={() => setDesiredChange(value)}>{label}</button>)}
          </div></div>
          <Scale label="현재 부담" value={burden} onChange={setBurden} />
          <label className="safety-check"><input type="checkbox" checked={unsafeNow} onChange={(event) => setUnsafeNow(event.target.checked)} /> 지금 안전하지 않다고 느껴요</label>
          <button type="button" className="primary-button" disabled={busy} onClick={submitCheckin}>{busy ? "AI가 정리하는 중..." : "AI가 무드 카드 추천하기"}</button>
        </section>
      )}

      {beforeResult && (
        <section className="empty-result">
          <span>02</span><h2>분석 결과가 여기에 표시됩니다</h2>
          <p>입력 문장을 바탕으로 현재 상태를 이해하고 공감하는 문장으로 정리합니다.</p>
          <p>시간과 상태에 맞춰 바로 실행할 수 있는 작은 행동을 추천합니다.</p>
        </section>
      )}

      {flow.step === "safety" && (
        <section className="safety-card" role="alert">
          <span>02</span><h2>지금은 일반 활동 제안을 멈춥니다</h2><p>{summary?.safety_message}</p>
          <div className="contacts"><a href="tel:112">긴급 신고 112</a><a href="tel:119">응급 119</a><a href="tel:109">자살예방 상담전화 109</a></div>
        </section>
      )}

      {flow.step === "recommendations" && (
        <section className="result-stack">
          <div className="empathy-card">
            <div className="section-title"><span>02</span><div><h2>지금 마음이 이렇게 들렸어요</h2></div></div>
            <p className="empathy-copy">{summary?.summary}</p>
          </div>
          <div className="recommendation-section">
            <div className="section-title"><span>03</span><div><h2>지금 가능한 작은 행동</h2></div></div>
            <div className="recommendation-grid">
              {recommendations.map((item) => (
                <article key={item.id}>
                  <p className="card-meta">{item.estimated_minutes}분 · 예상 부담 {item.estimated_burden}/4</p>
                  <h3>{item.title}</h3><p>{item.rationale}</p>
                  <div className="first-action">첫 행동: {item.first_action}</div>
                  <button type="button" onClick={() => choose(item)}>이 행동 선택</button>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {flow.step === "action" && (
        <section className="action-card">
          <div className="section-title"><span>04</span><div><h2>{selected.title}</h2></div></div>
          <p className="first-action large">{selected.first_action}</p>
          <ol>{selected.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          <button className="primary-button" onClick={() => setFlow((state) => transition(state, { type: "ACTION_COMPLETED" }))}>해봤어요</button>
        </section>
      )}

      {flow.step === "reflection" && (
        <section className="reflection-card">
          <div className="section-title"><span>05</span><div><h2>실행 후의 변화를 남겨주세요</h2></div></div>
          <Scale label="지금 부담" value={reflection.burden_after} onChange={(value) => setReflection((current) => ({ ...current, burden_after: value }))} />
          <Scale label="도움 정도" value={reflection.helpfulness} onChange={(value) => setReflection((current) => ({ ...current, helpfulness: value }))} />
          <label className="select-label">지금 필요한 다음 단계<select value={reflection.next_need} onChange={(event) => setReflection((current) => ({ ...current, next_need: event.target.value }))}><option value="finish">여기서 마치기</option><option value="another_action">다른 행동</option><option value="rest">더 쉬기</option><option value="support">주변 도움 찾기</option></select></label>
          <button className="primary-button" disabled={busy} onClick={submitOutcome}>기록 완료</button>
        </section>
      )}

      {flow.step === "complete" && (
        <section className="complete-card"><Flower /><h2>오늘의 작은 행동을 기록했어요</h2><p>{observation}</p><button type="button" onClick={restart}>다시 시작하기</button></section>
      )}

      <p className="notice">일상 웰빙을 위한 선택 도구이며 의료적 진단·치료·상담을 제공하지 않습니다.</p>
      <footer className="release-meta">{RELEASE_TAG} · {RELEASE_COMMIT.slice(0, 12)}</footer>
    </main>
  );
}
