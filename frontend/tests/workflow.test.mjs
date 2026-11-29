import test from "node:test";
import assert from "node:assert/strict";
import { initialWorkflow, transition } from "../src/workflow.js";

test("normal flow requires every confirmation and reflection step", () => {
  let state = initialWorkflow;
  state = transition(state, { type: "SUMMARY_RECEIVED", safetyState: "normal" });
  assert.equal(state.step, "summary");
  state = transition(state, { type: "SUMMARY_CONFIRMED" });
  assert.equal(state.step, "recommendations");
  state = transition(state, { type: "ACTION_SELECTED" });
  assert.equal(state.step, "action");
  state = transition(state, { type: "ACTION_COMPLETED" });
  assert.equal(state.step, "reflection");
  state = transition(state, { type: "OUTCOME_RECORDED" });
  assert.equal(state.step, "complete");
});

test("urgent safety route cannot advance to recommendations", () => {
  let state = transition(initialWorkflow, { type: "SUMMARY_RECEIVED", safetyState: "urgent" });
  assert.deepEqual(state, { step: "safety", safetyState: "urgent" });
  state = transition(state, { type: "SUMMARY_CONFIRMED" });
  assert.deepEqual(state, { step: "safety", safetyState: "urgent" });
});
