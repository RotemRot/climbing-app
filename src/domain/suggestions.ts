import { exerciseById } from './exercises';
import { PHASE_ROTATION } from './templates';
import type { PlanState, SessionLog, Suggestion } from './types';

const DAY = 86_400_000;

/** The phase clock starts at its first workout, not when the plan was made: weeks without training don't count. */
export const phaseStart = (state: PlanState, history: SessionLog[]): number | null =>
  history.find((s) => s.phase === state.phase && s.endedAt >= state.phaseStartedAt)?.startedAt ?? null;

function phaseSuggestion(state: PlanState, history: SessionLog[], now: number): Suggestion | null {
  const daysIn = (now - (phaseStart(state, history) ?? now)) / DAY;
  const inPhase = history.filter((s) => s.phase === state.phase && s.endedAt >= state.phaseStartedAt);
  if (state.phase === 1) {
    if (daysIn >= 42) return { type: 'phase', to: 2, reason: 'עברו 6 שבועות בשלב 1' };
    const ratings = inPhase.flatMap((s) => s.blocks.filter((b) => b.slot === 'main' && !b.skipped && b.rating).map((b) => b.rating)).slice(-4);
    const volumeReached = Object.entries(state.exercises).some(
      ([id, es]) => exerciseById(id)?.goal === 'volume_technique' && es.params.kind === 'problems' && es.params.gradeLow >= 4,
    );
    const hang = state.exercises.min_hang?.params;
    const painFree = state.pain.sessionsLeft === 0 && !state.pain.askAgain;
    const ok =
      daysIn >= 21 &&
      ratings.filter((r) => r === 'easy' || r === 'right').length >= 3 &&
      volumeReached && hang?.kind === 'hang' && hang.assist === 4 && painFree;
    return ok ? { type: 'phase', to: 2, reason: 'עמדת בכל התנאים למעבר לשלב 2' } : null;
  }
  if (state.phase === 2) {
    if (daysIn >= 42) return { type: 'phase', to: 3, reason: 'עברו 6 שבועות בשלב 2' };
    const limit = inPhase
      .map((s) => s.blocks.find((b) => b.slot === 'main' && !b.skipped && exerciseById(b.exerciseId)?.goal === 'limit_power'))
      .filter((b) => b !== undefined)
      .slice(-3)
      .map((b) => JSON.stringify(b.prescribed));
    return limit.length === 3 && new Set(limit).size === 1 ? { type: 'phase', to: 3, reason: 'אין התקדמות בלימיט ב-3 אימונים' } : null;
  }
  return daysIn >= 28 ? { type: 'phase', to: 2, reason: 'עברו 4 שבועות בשלב 3' } : null;
}

/** Deload first (spec precedence), then phase transitions (8.6). Never applied automatically. */
export function evaluateSuggestion(state: PlanState, history: SessionLog[], now: number): Suggestion | null {
  if (state.dismissedUntil !== null && now < state.dismissedUntil) return null;
  if (state.deloadUntil !== null && now < state.deloadUntil) return null;
  const since = state.lastDeloadAt ?? history[0]?.startedAt;
  if (since !== undefined && now - since >= 28 * DAY) return { type: 'deload', reason: '4 שבועות בלי שבוע הורדת עומס' };
  const last4 = history.slice(-4);
  if (last4.length === 4 && last4.reduce((n, s) => n + s.rpe, 0) / 4 >= 8) return { type: 'deload', reason: 'הקושי הממוצע גבוה' };
  return phaseSuggestion(state, history, now);
}

export function acceptSuggestion(state: PlanState, s: Suggestion, now: number): PlanState {
  if (s.type === 'deload') return { ...state, deloadUntil: now + 7 * DAY, lastDeloadAt: now, suggestion: null };
  const phase = s.to!;
  return { ...state, phase, phaseStartedAt: now, rotation: 0, queue: [...PHASE_ROTATION[phase]], suggestion: null };
}

export const dismissSuggestion = (state: PlanState, now: number): PlanState => ({ ...state, dismissedUntil: now + 7 * DAY, suggestion: null });
