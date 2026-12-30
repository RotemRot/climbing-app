import { shiftDown, shiftUp } from './grades';
import type { AssistLevel, Edge, ExerciseState, HangParams, Params, Phase, ProblemsParams, Rating, StrengthParams } from './types';

export type StepDir = 'up' | 'small' | 'down';
export interface StepCtx { phase: Phase; bodyWeightKg: number; usualGrade: number; initial: Params }

const EDGES: Edge[] = [25, 20, 18, 15];
/** Phase 1 volume stops at V5, or at the user's usual grade when that is higher. */
const phase1Cap = (usualGrade: number) => Math.max(5, usualGrade);

/** Volume sets cap at 15; small sets (limit) at +2; 4x4 progresses by grade only. */
const problemCap = (i: ProblemsParams) => (i.rounds ? i.count : i.count >= 10 ? 15 : i.count + 2);

function stepProblems(p: ProblemsParams, dir: StepDir, { phase, usualGrade }: StepCtx, i: ProblemsParams): ProblemsParams {
  const cap = problemCap(i);
  if (dir === 'down') {
    if (p.count > i.count) return { ...p, count: Math.max(i.count, p.count - 2) };
    if (p.gradeLow <= i.gradeLow && p.gradeHigh <= i.gradeHigh) return p;
    const [gradeLow, gradeHigh] = shiftDown(p.gradeLow, p.gradeHigh);
    return { ...p, gradeLow: Math.max(gradeLow, i.gradeLow), gradeHigh: Math.max(gradeHigh, i.gradeHigh) };
  }
  if (p.count < cap) return { ...p, count: Math.min(cap, p.count + (dir === 'small' ? 1 : 2)) };
  const [gradeLow, gradeHigh] = shiftUp(p.gradeLow, p.gradeHigh);
  if (phase === 1 && gradeHigh > phase1Cap(usualGrade)) return p;
  return { ...p, count: i.count, gradeLow, gradeHigh };
}

function stepHang(p: HangParams, dir: StepDir, bw: number, i: HangParams): HangParams {
  if (p.assist !== null) {
    const floor = i.assist ?? 1;
    const assist = dir === 'down' ? Math.max(floor, p.assist - 1) : Math.min(4, p.assist + 1);
    return { ...p, assist: assist as AssistLevel };
  }
  const capKg = Math.floor((bw * 0.1) / 2) * 2; // largest 2kg step still below BW+10%
  const e = EDGES.indexOf(p.edgeMm);
  if (dir !== 'down') {
    const addedKg = p.addedKg + 2;
    if (bw + addedKg >= bw * 1.1 && e < EDGES.length - 1) return { ...p, edgeMm: EDGES[e + 1], addedKg: 0 };
    return { ...p, addedKg };
  }
  const atFloor = EDGES.indexOf(i.edgeMm) >= e && p.addedKg <= i.addedKg;
  if (atFloor) return p;
  if (p.addedKg >= 2) return { ...p, addedKg: p.addedKg - 2 };
  return { ...p, edgeMm: EDGES[e - 1], addedKg: capKg };
}

function stepStrength(p: StrengthParams, dir: StepDir, i: StrengthParams): StrengthParams {
  const maxReps = i.reps + 3;
  if (dir !== 'down') return p.reps < maxReps ? { ...p, reps: p.reps + 1 } : { ...p, reps: i.reps, addedKg: p.addedKg + 2.5 };
  if (p.reps > i.reps) return { ...p, reps: p.reps - 1 };
  return p.addedKg - 2.5 >= i.addedKg ? { ...p, addedKg: p.addedKg - 2.5 } : p;
}

/** One progression step (spec 8.4). A step back never goes below `initial`. */
export function step(p: Params, dir: StepDir, ctx: StepCtx): Params {
  const i = ctx.initial;
  switch (p.kind) {
    case 'problems': return stepProblems(p, dir, ctx, i as ProblemsParams);
    case 'hang': return stepHang(p, dir, ctx.bodyWeightKg, i as HangParams);
    case 'strength': return stepStrength(p, dir, i as StrengthParams);
    case 'timed': {
      const floor = (i as typeof p).minutes;
      // at least one minute per step, or short blocks never move
      return { kind: 'timed', minutes: dir === 'down' ? Math.max(floor, Math.min(p.minutes - 1, Math.round(p.minutes / 1.1))) : Math.max(p.minutes + 1, Math.round(p.minutes * 1.1)) };
    }
  }
}

const same = (a: Params, b: Params) => JSON.stringify(a) === JSON.stringify(b);

/** Applies one rating with the 8.4 streak rules. */
export function rate(
  es: ExerciseState,
  rating: Rating,
  ctx: Omit<StepCtx, 'initial'>,
): { state: ExerciseState; dir: 'up' | 'same' | 'down' } {
  const sctx = { ...ctx, initial: es.initial };
  const prev = es.streak?.rating === rating ? es.streak.count : 0;
  let move: StepDir | null = null;
  if (rating === 'easy') move = 'up';
  else if (rating === 'fail') move = 'down';
  else if (prev >= 1) move = rating === 'right' ? 'small' : 'down';

  if (!move) return { state: { ...es, streak: { rating, count: prev + 1 } }, dir: 'same' };
  const params = step(es.params, move, sctx);
  const dir = same(params, es.params) ? 'same' : move === 'down' ? 'down' : 'up';
  return { state: { ...es, params, streak: null }, dir };
}
