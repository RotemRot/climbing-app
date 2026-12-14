import { applySessionLog } from '../domain/apply';
import { evaluateSuggestion } from '../domain/suggestions';
import { elapsedMs } from '../domain/timer';
import type { AppData, BodyArea, Change, PlanState, SessionLog } from '../domain/types';

export interface FinishInput { rpe: number; pain: BodyArea[]; notesText: string }

/** Pure: the log and next plan state a finished session would produce. Used by the summary preview and by save. */
export function finishPreview(d: AppData, input: FinishInput, now: number): { log: SessionLog; plan: PlanState; changes: Change[] } {
  const a = d.active!;
  const plan = d.plan!;
  const base = {
    ...a.plan,
    id: String(a.startedAt),
    startedAt: a.startedAt,
    endedAt: now,
    pausedMs: now - a.startedAt - elapsedMs(a.startedAt, a.pauses, now),
    ...input,
    phase: plan.phase,
    deload: plan.deloadUntil !== null && now < plan.deloadUntil,
  };
  const { state, changes } = applySessionLog(plan, base, d.profile!, now, d.sessions);
  const log: SessionLog = { ...base, changes };
  return { log, changes, plan: { ...state, suggestion: evaluateSuggestion(state, [...d.sessions, log], now) } };
}
