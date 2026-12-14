import { applySessionLog } from '../domain/apply';
import { buildNextSession } from '../domain/session';
import { evaluateSuggestion } from '../domain/suggestions';
import { elapsedMs } from '../domain/timer';
import type { AppData, BodyArea, Change, PlanState, SessionLog, TemplateId } from '../domain/types';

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

/** A workout done but never recorded: the template as it would have been planned that day, nothing marked yet. Leaves the plan alone. */
export function missedLog(d: AppData, templateId: TemplateId, startedAt: number, minutes: number): SessionLog {
  const planned = buildNextSession({ ...d.plan!, queue: [templateId] }, d.profile!, d.sessions, 'ok', startedAt);
  return {
    ...planned,
    id: `m${startedAt}-${Date.now()}`,
    startedAt,
    endedAt: startedAt + minutes * 60_000,
    pausedMs: 0,
    rpe: 5,
    pain: [],
    notesText: '',
    changes: [],
    phase: d.plan!.phase,
    deload: false,
  };
}
