export const initialWorkflow = Object.freeze({ step: "checkin", safetyState: "normal" });

export function transition(state, event) {
  if (event.type === "SUMMARY_RECEIVED" && event.safetyState === "urgent") {
    return { step: "safety", safetyState: "urgent" };
  }
  if (state.safetyState === "urgent" || state.step === "safety") {
    return state;
  }
  const next = {
    checkin: { SUMMARY_RECEIVED: "summary" },
    summary: { SUMMARY_CONFIRMED: "recommendations" },
    recommendations: { ACTION_SELECTED: "action" },
    action: { ACTION_COMPLETED: "reflection" },
    reflection: { OUTCOME_RECORDED: "complete" },
  }[state.step]?.[event.type];
  return next ? { ...state, step: next } : state;
}
