import { useEffect, useRef, useState } from "react";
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
const emotionOptions = ["지침", "불안", "답답함", "복잡함", "무기력", "서운함", "초조함", "차분함"];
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

function readHistory() {
  try {
    return JSON.parse(localStorage.getItem("structured-bloom-history-v1") || "[]");
  } catch {
    return [];
  }
}

function HistoryView({ records, onClear }) {
  const recent = records.slice(0, 7).reverse();
  const header = <div className="history-header">
    <StepTitle number="H" title={records.length ? "나의 작은 변화 기록" : "아직 기록이 없어요"} description={records.length ? "최근 7회의 실행 전후 부담과 도움 정도를 한눈에 볼 수 있어요." : "작은 행동을 실행하고 기록을 마치면 여기에 변화가 쌓입니다."} />
    <button type="button" className="clear-history" onClick={onClear} disabled={!records.length}>브라우저 기록 초기화</button>
  </div>;
  if (!records.length) {
    return <section className="history-panel empty-history">{header}</section>;
  }
  return <section className="history-panel">
    {header}
    <div className="history-legend"><span><i className="before-dot" />실행 전 부담</span><span><i className="after-dot" />실행 후 부담</span></div>
    <div className="history-chart" aria-label="최근 실행 전후 부담 그래프">
      {recent.map((record) => <div className="history-column" key={record.id}>
        <div className="bar-area"><span className="history-bar before" style={{ height: `${Math.max(8, record.burdenBefore * 25)}%` }} title={`실행 전 ${record.burdenBefore}/4`} /><span className="history-bar after" style={{ height: `${Math.max(8, record.burdenAfter * 25)}%` }} title={`실행 후 ${record.burdenAfter}/4`} /></div>
        <small>{new Date(record.createdAt).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })}</small>
      </div>)}
    </div>
    <div className="history-list">{records.map((record) => <article key={record.id}><div><p className="history-date">{new Date(record.createdAt).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p><h3>{record.actionTitle}</h3><p>{record.goalLabel} · 도움 {record.helpfulness}/4</p></div><strong>{record.burdenBefore} → {record.burdenAfter}</strong></article>)}</div>
    <p className="local-note">기록은 서버가 아닌 현재 브라우저에만 저장됩니다.</p>
  </section>;
}

export default function App() {
  const [flow, setFlow] = useState(initialWorkflow);
  const [view, setView] = useState("today");
  const [historyRecords, setHistoryRecords] = useState(readHistory);
  const [text, setText] = useState("");
  const [emotionLabels, setEmotionLabels] = useState([]);
  const [unsureEmotion, setUnsureEmotion] = useState(false);
  const [availableMinutes, setAvailableMinutes] = useState(10);
  const [desiredChange, setDesiredChange] = useState("quiet_rest");
  const [burden, setBurden] = useState(2);
  const [summary, setSummary] = useState(null);
  const [summaryText, setSummaryText] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const swipeStartX = useRef(null);
  const [selected, setSelected] = useState(null);
  const [actionStep, setActionStep] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [timerRunning, setTimerRunning] = useState(false);
  const [easierMode, setEasierMode] = useState(false);
  const audioContextRef = useRef(null);
  const [chatState, setChatState] = useState("question");
  const [correction, setCorrection] = useState("");
  const [reflection, setReflection] = useState({ burden_after: 2, helpfulness: 2, next_need: "finish" });
  const [observation, setObservation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const recommendationPayload = (sessionId, nextSummary, nextGoal = desiredChange) => ({
    session_id: sessionId,
    summary: nextSummary,
    user_verdict: "confirmed",
    emotion_labels: emotionLabels,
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
        emotion_labels: emotionLabels, emotion_free_text: text.slice(0, 80), unsure_emotion: unsureEmotion,
        optional_text: text, energy: Math.max(1, 5 - burden), burden,
        desired_change: desiredChange, available_minutes: availableMinutes,
        constraints: [], unsafe_now: false,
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
    const goalParticle = desiredChange === "focus_restart" ? "을" : "를";
    const correctedSummary = `말해준 내용을 이렇게 반영했어요. “${correction.trim()}” 지금은 ${goalLabels[desiredChange]}${goalParticle} 위한 부담이 적은 행동부터 함께 찾아볼게요.`;
    try {
      const result = await post("/v2/recommendations", recommendationPayload(summary.session_id, correctedSummary));
      setSummaryText(correctedSummary); setRecommendations(result.recommendations); setActiveIndex(0); setChatState("corrected");
    } catch (caught) { setError(caught.message); } finally { setBusy(false); }
  };

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return undefined;
    const timer = window.setInterval(() => {
      if (secondsLeft > 1) {
        setSecondsLeft(secondsLeft - 1);
        return;
      }
      setSecondsLeft(0);
      setTimerRunning(false);
      const context = audioContextRef.current;
      if (context) {
        [0, 0.18].forEach((delay, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          oscillator.frequency.value = index === 0 ? 660 : 880;
          gain.gain.setValueAtTime(0.0001, context.currentTime + delay);
          gain.gain.exponentialRampToValueAtTime(0.18, context.currentTime + delay + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + delay + 0.16);
          oscillator.connect(gain).connect(context.destination);
          oscillator.start(context.currentTime + delay);
          oscillator.stop(context.currentTime + delay + 0.18);
        });
      }
      navigator.vibrate?.([120, 80, 120]);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning, secondsLeft]);

  const prepareTimerSound = () => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioContextRef.current) audioContextRef.current = new AudioContextClass();
    audioContextRef.current.resume();
  };

  const choose = (item) => {
    setSelected(item); setActionStep(0); setSecondsLeft(20); setTimerRunning(false); setEasierMode(false);
    setFlow((state) => transition(state, { type: "ACTION_SELECTED" }));
  };
  const advanceAction = () => {
    if (actionStep < selected.steps.length - 1) {
      setActionStep((step) => step + 1); setSecondsLeft(20); setTimerRunning(false); setEasierMode(false);
      return;
    }
    setFlow((state) => transition(state, { type: "ACTION_COMPLETED" }));
  };
  const showRecommendation = (index) => setActiveIndex(Math.max(0, Math.min(recommendations.length - 1, index)));
  const moveRecommendation = (direction) => showRecommendation(activeIndex + direction);
  const finishSwipe = (event) => {
    if (swipeStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - swipeStartX.current;
    if (Math.abs(distance) >= 45) moveRecommendation(distance < 0 ? 1 : -1);
    swipeStartX.current = null;
  };
  const submitOutcome = async () => {
    setBusy(true); setError("");
    try {
      const result = await post("/v2/outcomes", { session_id: summary.session_id, recommendation_id: selected.id, action_status: "completed", ...reflection });
      const record = {
        id: `${Date.now()}-${selected.id}`,
        createdAt: new Date().toISOString(),
        goal: desiredChange,
        goalLabel: goalLabels[desiredChange],
        actionTitle: selected.title,
        burdenBefore: burden,
        burdenAfter: reflection.burden_after,
        helpfulness: reflection.helpfulness,
      };
      const nextHistory = [record, ...historyRecords].slice(0, 30);
      localStorage.setItem("structured-bloom-history-v1", JSON.stringify(nextHistory));
      setHistoryRecords(nextHistory);
      setObservation(result.observation); setFlow((state) => transition(state, { type: "OUTCOME_RECORDED" }));
    } catch (caught) { setError(caught.message); } finally { setBusy(false); }
  };
  const restart = () => {
    setFlow(initialWorkflow); setSummary(null); setSummaryText(""); setRecommendations([]); setSelected(null);
    setObservation(""); setCorrection(""); setChatState("question"); setActionStep(0); setSecondsLeft(20); setTimerRunning(false); setEasierMode(false); setEmotionLabels([]); setUnsureEmotion(false); setError("");
  };
  const toggleEmotion = (label) => {
    setUnsureEmotion(false);
    setEmotionLabels((current) => current.includes(label) ? current.filter((item) => item !== label) : current.length < 3 ? [...current, label] : current);
  };

  const [themeClass, flowerClass] = themes[desiredChange];
  const clearHistory = () => {
    if (!window.confirm("이 브라우저에 저장된 기록을 모두 지울까요?")) return;
    localStorage.removeItem("structured-bloom-history-v1");
    setHistoryRecords([]);
  };

  return (
    <main className={`page ${themeClass} ${flowerClass}`}>
      <div className="experience-deck" aria-label="Structured Bloom 모바일 화면">
      <section className="intro-screen">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">MOOD TOOLS · SOFT SYSTEMS · QUIET BUILD</p>
          <h1>Structured Bloom</h1>
          <p className="subtitle">감정과 상황을 정리해 오늘 할 수 있는 작은 회복 행동을 추천합니다.</p>
          <div className="hero-points"><span>AI 감정·상황 이해</span><span>시간 기반 추천</span><span>작은 행동 기록</span></div>
        </div>
        <div className="visual-card"><div className="visual-card-content"><Flower /><h2>입력은 가볍게, 추천은 구체적으로.</h2><p>현재 상태와 사용 가능한 시간만 입력하면 지금 가능한 행동을 무드 카드로 구성합니다.</p></div></div>
      </section>

      <nav className="page-nav" aria-label="서비스 화면"><button type="button" className={view === "today" ? "active" : ""} onClick={() => setView("today")}>오늘의 추천</button><button type="button" className={view === "history" ? "active" : ""} onClick={() => setView("history")}>나의 기록 <span>{historyRecords.length}</span></button></nav>
      </section>

      {error && <p className="request-error" role="alert">{error}</p>}

      {view === "history" && <HistoryView records={historyRecords} onClear={clearHistory} />}

      {view === "today" && flow.step === "checkin" && <section className="input-section"><div className="input-card">
        <div className="card-heading"><span className="step-badge">01</span><div><h2>오늘의 상태를 적어주세요</h2><p>정리되지 않은 문장이어도 괜찮아요. 가능한 시간과 원하는 변화만 골라주세요.</p></div></div>
        <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength="800" placeholder="예: 오늘 너무 지치고 머리가 복잡해. 쉬어야 하는데 뭘 해야 할지 모르겠어." />
        <div className="time-section added-field emotion-section"><p className="section-label">지금 마음에 가까운 표현 <small>최대 3개</small></p><div className="chip-group">
          {emotionOptions.map((label) => <button type="button" className={`chip-button ${emotionLabels.includes(label) ? "active" : ""}`} aria-pressed={emotionLabels.includes(label)} key={label} onClick={() => toggleEmotion(label)}>{label}</button>)}
          <button type="button" className={`chip-button ${unsureEmotion ? "active" : ""}`} aria-pressed={unsureEmotion} onClick={() => { setUnsureEmotion((value) => !value); setEmotionLabels([]); }}>잘 모르겠어요</button>
        </div><p className="field-help">정답을 고르는 단계가 아니에요. 지금 가장 가까운 표현만 골라도 충분해요.</p></div>
        <div className="time-section"><p className="section-label">사용 가능한 시간</p><div className="chip-group">
          {timeOptions.map(([value, label]) => <button type="button" className={`chip-button ${availableMinutes === value ? "active" : ""}`} key={value} onClick={() => setAvailableMinutes(value)}>{label}</button>)}
        </div></div>
        <div className="time-section added-field goal-section"><p className="section-label">지금 원하는 변화</p><div className="chip-group">
          {goalOptions.map(([value, label]) => <button type="button" className={`chip-button ${desiredChange === value ? "active" : ""}`} key={value} onClick={() => setDesiredChange(value)}>{label}</button>)}
        </div></div>
        <div className="time-section added-field burden-section"><p className="section-label">현재 부담</p><div className="chip-group">
          {[1, 2, 3, 4].map((value) => <button type="button" className={`chip-button ${burden === value ? "active" : ""}`} key={value} onClick={() => setBurden(value)}>{value === 1 ? "가벼움" : value === 2 ? "조금 있음" : value === 3 ? "큼" : "매우 큼"}</button>)}
        </div></div>
        <button type="button" className="primary-button" onClick={submitCheckin} disabled={busy}>{busy ? "AI가 정리하는 중..." : "AI가 무드 카드 추천하기"}</button>
      </div></section>}

      {view === "today" && <section className="result-section">
        {flow.step === "checkin" && <div className="empty-result"><span>02</span><h2>분석 결과가 여기에 표시됩니다</h2><p>입력 문장을 바탕으로 마음을 이해한 뒤, 오늘 가능한 작은 행동을 추천합니다.</p></div>}

        {flow.step === "safety" && <div className="analysis-summary safety-card" role="alert"><StepTitle number="02" title="지금은 일반 활동 제안을 멈춥니다" /><p className="empathy-copy">{summary?.safety_message}</p><div className="contacts"><a href="tel:112">긴급 신고 112</a><a href="tel:119">응급 119</a><a href="tel:109">자살예방 상담전화 109</a></div></div>}

        {flow.step === "recommendations" && <>
          <div className="analysis-summary">
            <StepTitle number="02" title="지금 마음을 이렇게 들었어요" />
            <div className="chat-thread">
              <div className="chat-avatar" aria-hidden="true">✿</div><p className="assistant-bubble">{summaryText}</p>
            </div>
            {chatState === "question" && <div className="chat-actions"><span>제가 이해한 내용이 맞나요?</span><button type="button" onClick={() => setChatState("confirmed")}>네, 맞아요</button><button type="button" onClick={() => setChatState("editing")}>조금 달라요</button></div>}
            {chatState === "confirmed" && <p className="chat-confirmed">좋아요. 지금 가능한 행동을 다음 장에 준비했어요.</p>}
            {chatState === "editing" && <div className="chat-editor"><label htmlFor="correction">다르게 이해한 부분을 알려주세요</label><textarea id="correction" value={correction} onChange={(event) => setCorrection(event.target.value)} placeholder="예: 쉬고 싶은 것보다 머릿속 할 일을 정리하고 싶어요." /><div className="chat-goals">{goalOptions.map(([value, label]) => <button type="button" className={`chip-button ${desiredChange === value ? "active" : ""}`} key={value} onClick={() => setDesiredChange(value)}>{label}</button>)}</div><button type="button" className="chat-submit" onClick={applyCorrection} disabled={busy}>{busy ? "반영하는 중..." : "이 내용으로 다시 추천"}</button></div>}
            {chatState === "corrected" && <p className="chat-confirmed">말해준 내용을 반영해 추천을 다시 골랐어요.</p>}
          </div>
          <div className="mood-result">
            <StepTitle number="03" title="오늘의 무드 카드" description="먼저 마음을 가라앉히고, 그다음 지금 원하는 방향으로 이어갑니다." />
            <div className="recommendation-tabs" aria-label="추천 행동 선택">{recommendations.map((item, index) => <button type="button" className={activeIndex === index ? "active" : ""} aria-pressed={activeIndex === index} key={item.id} onClick={() => showRecommendation(index)}>추천 {index + 1}</button>)}</div>
            <div className="recommendation-carousel" onTouchStart={(event) => { swipeStartX.current = event.touches[0].clientX; }} onTouchEnd={finishSwipe} aria-label="추천 카드를 좌우로 넘겨 선택">
              {recommendations.map((item, index) => <div className={`mood-card ${activeIndex === index ? "active-card" : ""}`} key={item.id}>
                <p className="template-name">추천 {index + 1} · {goalLabels[desiredChange]}</p><h3>{item.title}</h3><p className="message">{item.rationale}</p>
                <div className="meta"><span>소요 시간: {item.estimated_minutes}분</span><span>예상 부담: {item.estimated_burden}/4</span></div>
                <div className="steps"><strong>추천 루틴</strong><ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>
                <div className="first-action">첫 행동: {item.first_action}</div>
                <button type="button" className="select-action" onClick={() => choose(item)}>이 행동으로 시작하기</button>
              </div>)}
            </div>
            <div className="carousel-controls" aria-label="추천 카드 이동"><button type="button" onClick={() => moveRecommendation(-1)} disabled={activeIndex === 0}>← 이전</button><span>{activeIndex + 1} / {recommendations.length}</span><button type="button" onClick={() => moveRecommendation(1)} disabled={activeIndex === recommendations.length - 1}>다음 →</button></div>
          </div>
        </>}

        {flow.step === "action" && <div className="mood-result action-guide"><StepTitle number="04" title="한 단계씩 같이 해볼게요" description={`${selected.title} · ${actionStep + 1}/${selected.steps.length}`} /><div className="mood-card action-step-card"><div className="action-progress" style={{ gridTemplateColumns: `repeat(${selected.steps.length}, 1fr)` }} aria-label={`전체 ${selected.steps.length}단계 중 ${actionStep + 1}단계`}>{selected.steps.map((step, index) => <span className={index <= actionStep ? "done" : ""} key={step} />)}</div><p className="action-step-label">{actionStep + 1}단계</p><h3>{selected.steps[actionStep]}</h3><p className="action-instruction">{easierMode ? `시간을 10초로 줄였어요. 짧게 해본 뒤 완료하거나 다음 단계로 넘어가세요.` : actionStep === 0 ? `먼저 ${selected.first_action}. 20초 동안 이 행동에만 머물러 보세요.` : `서두르지 말고 20초 동안 천천히 이어가 보세요.`}</p><div className="action-timer" aria-live="polite"><strong>{secondsLeft}초</strong><div className="timer-buttons"><button type="button" onClick={() => { prepareTimerSound(); if (secondsLeft === 0) setSecondsLeft(easierMode ? 10 : 20); setTimerRunning((running) => !running); }}>{timerRunning ? "잠시 멈춤" : secondsLeft === 0 ? "다시 시작" : "타이머 시작"}</button><button type="button" className="shorten-timer" onClick={() => { setEasierMode(true); setSecondsLeft(10); setTimerRunning(false); }}>10초로 줄이기</button></div></div><div className="action-guide-buttons"><button type="button" className="skip-action" onClick={advanceAction}>이 단계 건너뛰기</button><button type="button" className="select-action" onClick={advanceAction}>{actionStep === selected.steps.length - 1 ? "전체 실행 완료" : "완료하고 다음"}</button></div></div></div>}

        {flow.step === "reflection" && <div className="analysis-summary"><StepTitle number="05" title="실행 후에는 어떤가요?" /><div className="reflection-grid"><label>지금 부담<strong>{reflection.burden_after}/4</strong><input type="range" min="0" max="4" value={reflection.burden_after} onChange={(event) => setReflection((current) => ({ ...current, burden_after: Number(event.target.value) }))} /></label><label>도움 정도<strong>{reflection.helpfulness}/4</strong><input type="range" min="0" max="4" value={reflection.helpfulness} onChange={(event) => setReflection((current) => ({ ...current, helpfulness: Number(event.target.value) }))} /></label></div><label className="next-label">지금 필요한 다음 단계<select value={reflection.next_need} onChange={(event) => setReflection((current) => ({ ...current, next_need: event.target.value }))}><option value="finish">여기서 마치기</option><option value="another_action">다른 행동</option><option value="rest">더 쉬기</option><option value="support">주변 도움 찾기</option></select></label><button className="primary-button" disabled={busy} onClick={submitOutcome}>기록 완료</button></div>}

        {flow.step === "complete" && <div className="mood-result complete-result"><Flower /><h2>오늘의 작은 행동을 기록했어요</h2><p>{observation}</p><button type="button" className="select-action" onClick={restart}>다시 시작하기</button></div>}
      </section>}
      </div>
      <p className="notice">일상 웰빙을 위한 선택 도구이며 의료적 진단·치료·상담을 제공하지 않습니다.</p>
      <footer className="release-meta">{RELEASE_TAG} · {RELEASE_COMMIT.slice(0, 12)}</footer>
    </main>
  );
}
