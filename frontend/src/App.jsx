import { useState } from "react";
import "./App.css";
import { initialWorkflow, transition } from "./workflow.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const RELEASE_TAG = import.meta.env.VITE_RELEASE_TAG || "wellbeing-mvp-local";
const RELEASE_COMMIT = import.meta.env.VITE_RELEASE_COMMIT_SHA || "working-tree";
const emotions = ["피곤함", "복잡함", "답답함", "차분함", "의욕 있음"];
const goals = [
  ["quiet_rest", "쉬기"], ["clear_head", "머리 비우기"],
  ["focus_restart", "다시 집중"], ["move_body", "몸 움직이기"],
  ["sort_feelings", "감정 정리"],
];

async function post(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("요청을 처리하지 못했어요. 입력을 유지했으니 다시 시도해 주세요.");
  return response.json();
}

function Scale({ label, value, max, onChange }) {
  return (
    <fieldset className="scale">
      <legend>{label}: {value}/{max}</legend>
      <input aria-label={label} type="range" min="0" max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </fieldset>
  );
}

export default function App() {
  const [flow, setFlow] = useState(initialWorkflow);
  const [form, setForm] = useState({
    emotion_labels: ["피곤함"], emotion_free_text: "", unsure_emotion: false,
    optional_text: "", energy: 2, burden: 2, desired_change: "quiet_rest",
    available_minutes: 10, constraints: [], unsafe_now: false,
  });
  const [summary, setSummary] = useState(null);
  const [summaryText, setSummaryText] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reflection, setReflection] = useState({ burden_after: 2, helpfulness: 2, next_need: "finish" });
  const [observation, setObservation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const toggleEmotion = (label) => update(
    "emotion_labels",
    form.emotion_labels.includes(label)
      ? form.emotion_labels.filter((item) => item !== label)
      : [...form.emotion_labels, label].slice(0, 3),
  );

  const submitCheckin = async () => {
    setBusy(true); setError("");
    try {
      const data = await post("/v2/check-ins/summary", { ...form, emotion_free_text: form.emotion_free_text || null, optional_text: form.optional_text || null });
      setSummary(data); setSummaryText(data.summary || "");
      setFlow((state) => transition(state, { type: "SUMMARY_RECEIVED", safetyState: data.safety_state }));
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const confirmSummary = async (verdict) => {
    setBusy(true); setError("");
    try {
      const data = await post("/v2/recommendations", {
        session_id: summary.session_id, summary: summaryText,
        user_verdict: verdict, emotion_labels: form.emotion_labels,
        energy: form.energy, burden_before: form.burden,
        desired_change: form.desired_change, available_minutes: form.available_minutes,
        constraints: form.constraints,
      });
      setRecommendations(data.recommendations);
      setFlow((state) => transition(state, { type: "SUMMARY_CONFIRMED" }));
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const choose = (item) => { setSelected(item); setFlow((state) => transition(state, { type: "ACTION_SELECTED" })); };
  const completeAction = () => setFlow((state) => transition(state, { type: "ACTION_COMPLETED" }));
  const submitOutcome = async () => {
    setBusy(true); setError("");
    try {
      const data = await post("/v2/outcomes", {
        session_id: summary.session_id, recommendation_id: selected.id,
        action_status: "completed", ...reflection,
      });
      setObservation(data.observation);
      setFlow((state) => transition(state, { type: "OUTCOME_RECORDED" }));
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">내 상태 체크인 · AI 정리 보조 · 작은 행동</p>
        <h1>Structured Bloom</h1>
        <p>내가 고른 상태를 바탕으로 지금 가능한 작은 행동을 제안합니다.</p>
        <p className="notice">일상 웰빙을 위한 선택 도구이며 의료적 진단·치료·상담을 제공하지 않습니다.</p>
      </header>
      {error && <p role="alert" className="error">{error}</p>}

      {flow.step === "checkin" && <section className="panel">
        <h2>1. 지금 상태를 직접 알려주세요</h2>
        <fieldset><legend>감정 단어 (최대 3개)</legend><div className="chips">
          {emotions.map((item) => <button type="button" aria-pressed={form.emotion_labels.includes(item)} key={item} onClick={() => toggleEmotion(item)}>{item}</button>)}
        </div></fieldset>
        <label>직접 입력<input value={form.emotion_free_text} maxLength="80" onChange={(e) => update("emotion_free_text", e.target.value)} /></label>
        <label className="check"><input type="checkbox" checked={form.unsure_emotion} onChange={(e) => update("unsure_emotion", e.target.checked)} /> 감정을 잘 모르겠어요</label>
        <Scale label="에너지" value={form.energy} max={5} onChange={(value) => update("energy", Math.max(1, value))} />
        <Scale label="현재 부담" value={form.burden} max={4} onChange={(value) => update("burden", value)} />
        <label>원하는 변화<select value={form.desired_change} onChange={(e) => update("desired_change", e.target.value)}>{goals.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>가용 시간<select value={form.available_minutes} onChange={(e) => update("available_minutes", Number(e.target.value))}>{[5, 10, 20, 30].map((n) => <option key={n} value={n}>{n}분</option>)}</select></label>
        <label>선택 설명<textarea value={form.optional_text} maxLength="800" onChange={(e) => update("optional_text", e.target.value)} placeholder="원한다면 지금 상황을 덧붙여 주세요." /></label>
        <label className="check safety-check"><input type="checkbox" checked={form.unsafe_now} onChange={(e) => update("unsafe_now", e.target.checked)} /> 지금 안전하지 않다고 느껴요</label>
        <button className="primary" disabled={busy} onClick={submitCheckin}>{busy ? "확인 중…" : "내 입력으로 요약 만들기"}</button>
      </section>}

      {flow.step === "safety" && <section className="panel safety" role="alert">
        <h2>지금은 일반 활동 제안을 멈춥니다</h2><p>{summary.safety_message}</p>
        <div className="contacts"><a href="tel:112">긴급 신고 112</a><a href="tel:119">응급 119</a><a href="tel:109">자살예방 상담전화 109</a></div>
      </section>}

      {flow.step === "summary" && <section className="panel">
        <h2>2. 제가 이렇게 이해했어요</h2><p>AI의 가설입니다. 사용자 입력이 원본이며 직접 고칠 수 있어요.</p>
        <label>요약 확인·수정<textarea value={summaryText} maxLength="500" onChange={(e) => setSummaryText(e.target.value)} /></label>
        <div className="actions"><button disabled={busy} onClick={() => confirmSummary("confirmed")}>맞아요</button><button disabled={busy} onClick={() => confirmSummary("edited")}>수정한 내용으로 계속</button><button disabled={busy} onClick={() => confirmSummary("unsure")}>잘 모르겠어요</button></div>
      </section>}

      {flow.step === "recommendations" && <section className="panel">
        <h2>3. 작은 행동 하나를 골라보세요</h2><div className="cards">
          {recommendations.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.estimated_minutes}분 · 예상 부담 {item.estimated_burden}/4</p><p><strong>첫 행동:</strong> {item.first_action}</p><p>{item.rationale}</p><button onClick={() => choose(item)}>이 행동 선택</button></article>)}
        </div>
      </section>}

      {flow.step === "action" && <section className="panel"><h2>4. 선택한 행동</h2><h3>{selected.title}</h3><p className="first">{selected.first_action}</p><ol>{selected.steps.map((step) => <li key={step}>{step}</li>)}</ol><button className="primary" onClick={completeAction}>실행 기록 남기기</button></section>}

      {flow.step === "reflection" && <section className="panel"><h2>5. 실행 직후 기록</h2><Scale label="지금 부담" value={reflection.burden_after} max={4} onChange={(value) => setReflection((v) => ({ ...v, burden_after: value }))} /><Scale label="도움 정도" value={reflection.helpfulness} max={4} onChange={(value) => setReflection((v) => ({ ...v, helpfulness: value }))} /><label>지금 필요한 다음 단계<select value={reflection.next_need} onChange={(e) => setReflection((v) => ({ ...v, next_need: e.target.value }))}><option value="finish">여기서 마치기</option><option value="another_action">다른 행동</option><option value="rest">더 쉬기</option><option value="support">주변 도움 찾기</option></select></label><button className="primary" disabled={busy} onClick={submitOutcome}>기록 완료</button></section>}

      {flow.step === "complete" && <section className="panel complete"><h2>기록을 마쳤어요</h2><p>{observation}</p></section>}
      <footer className="release-meta" aria-label="릴리스 정보">
        {RELEASE_TAG} · {RELEASE_COMMIT.slice(0, 12)}
      </footer>
    </main>
  );
}
