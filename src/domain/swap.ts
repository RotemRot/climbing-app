import { EXERCISES } from './exercises';
import type { BodyArea, Exercise, FingerLoad, Goal, Phase, PlanState, Profile, SessionLog } from './types';

const LOAD_RANK: Record<FingerLoad, number> = { none: 0, low: 1, high: 2 };

/** Body areas to avoid now: active pain plus permanent injuries from the profile. */
export function blockedAreas(state: PlanState, profile: Profile): BodyArea[] {
  const pain = state.pain.sessionsLeft > 0 || state.pain.askAgain ? state.pain.areas : [];
  return [...new Set([...pain, ...profile.injuries])];
}

/** ignoreFingerPain: resolve the template first, then `lighten` swaps high blocks (keeps main a main block). */
export interface AltOpts { maxFingerLoad?: FingerLoad; exclude?: string[]; ignoreFingerPain?: boolean }

/** Is this exercise usable today? Finger pain caps fingerLoad; other areas exclude by `stresses` (spec 8.5). */
export function isUsable(ex: Exercise | undefined, phase: Phase, state: PlanState, profile: Profile, opts: AltOpts = {}): ex is Exercise {
  if (!ex || !ex.phases.includes(phase) || state.removed.includes(ex.id) || opts.exclude?.includes(ex.id)) return false;
  if (!ex.equipment.every((q) => profile.equipment.includes(q))) return false;
  const areas = blockedAreas(state, profile);
  const maxLoad = areas.includes('fingers') && !opts.ignoreFingerPain ? 'low' : opts.maxFingerLoad ?? 'high';
  if (LOAD_RANK[ex.fingerLoad] > LOAD_RANK[maxLoad]) return false;
  return !ex.stresses.some((a) => a !== 'fingers' && areas.includes(a));
}

export function alternativesFor(goal: Goal, phase: Phase, state: PlanState, profile: Profile, opts: AltOpts = {}): Exercise[] {
  return EXERCISES.filter((e) => e.goal === goal && isUsable(e, phase, state, profile, opts));
}

/** 'today' only edits the active session (done by the UI); 'always' replaces it in every template (spec 8.7). */
export function swapExercise(state: PlanState, fromId: string, toId: string, scope: 'today' | 'always'): PlanState {
  if (scope === 'today') return state;
  const permanentSwaps = Object.fromEntries(Object.entries(state.permanentSwaps).map(([k, v]) => [k, v === fromId ? toId : v]));
  permanentSwaps[fromId] = toId;
  return { ...state, permanentSwaps };
}

export function removeExercise(state: PlanState, id: string): PlanState {
  const permanentSwaps = Object.fromEntries(Object.entries(state.permanentSwaps).filter(([, v]) => v !== id));
  return { ...state, permanentSwaps, removed: [...new Set([...state.removed, id])] };
}

export const restoreExercise = (state: PlanState, id: string): PlanState => ({ ...state, removed: state.removed.filter((r) => r !== id) });

export function swapCount30d(history: SessionLog[], id: string, now: number): number {
  return history
    .filter((s) => now - s.endedAt < 30 * 86_400_000)
    .reduce((n, s) => n + s.blocks.filter((b) => b.swappedFrom === id).length, 0);
}
