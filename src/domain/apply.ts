import { defaultParams } from './defaults';
import { exerciseById } from './exercises';
import { changedPart, paramSummary, RATING_LABELS } from './format';
import { rate, step } from './progression';
import { PHASE_ROTATION } from './templates';
import type { Change, ExerciseState, Params, PlanState, Profile, Rating, SessionBlock, SessionLog } from './types';

/** Only the fields the user changed: a tired, deload or bonus-reps target must not become the base with them. */
const editedBase = (b: SessionBlock, base: Params): Params =>
  b.planned && base.kind === b.prescribed.kind
    ? { ...base, ...Object.fromEntries(Object.entries(b.prescribed).filter(([k, v]) => v !== b.planned![k as keyof Params])) }
    : b.prescribed;

/**
 * Applies a finished session to the plan: per-exercise progression from ratings (8.4),
 * the low-RPE rule (8.5), pain window, and queue rotation. Every change carries a Hebrew reason (8.8).
 */
export function applySessionLog(
  state: PlanState,
  log: Omit<SessionLog, 'changes'>,
  profile: Profile,
  _now: number,
  history: SessionLog[],
): { state: PlanState; changes: Change[] } {
  const exercises = { ...state.exercises };
  const changes: Change[] = [];
  const ctx = { phase: state.phase, bodyWeightKg: profile.bodyWeightKg, usualGrade: profile.usualGrade };

  const current = (id: string, minutes: number): ExerciseState | null => {
    const ex = exerciseById(id);
    if (!ex) return null;
    const saved = exercises[id];
    if (saved && saved.params.kind === ex.kind) return saved;
    const p = defaultParams(ex, profile, state.phase, minutes);
    return { params: p, initial: p, streak: null };
  };

  for (const b of log.blocks) {
    if (b.skipped || b.bonus) continue;
    const ex = exerciseById(b.exerciseId);
    let es = current(b.exerciseId, b.minutes);
    if (!ex || !es) continue;
    if (b.edited) {
      const p = editedBase(b, es.params);
      es = { params: p, initial: p, streak: null };
      changes.push({ exerciseId: ex.id, dir: 'same', text: `${ex.name}: יעד חדש ${paramSummary(p)}`, reason: 'עריכה ידנית' });
    }
    if (b.rating) {
      const r = rate(es, b.rating, ctx);
      const why = `סימנת "${RATING_LABELS[b.rating]}"`;
      if (r.dir === 'same') {
        if (!b.edited) changes.push({ exerciseId: ex.id, dir: 'same', text: `${ex.name}: נשאר ${paramSummary(es.params)}`, reason: why });
      } else {
        const [now, was] = changedPart(es.params, r.state.params);
        changes.push({ exerciseId: ex.id, dir: r.dir, text: `${ex.name}: ${r.dir === 'up' ? 'עולים' : 'יורדים'} ל-${now}`, reason: `היה ${was} · ${why}` });
      }
      es = r.state;
    }
    if (b.edited || b.rating) exercises[ex.id] = es;
  }

  // Two easy sessions in a row (RPE ≤ 4): one extra step on the main block.
  const main = log.blocks.find((b) => b.slot === 'main' && !b.skipped);
  const prevRpe = history.at(-1)?.rpe;
  if (main && log.rpe <= 4 && prevRpe !== undefined && prevRpe <= 4) {
    const ex = exerciseById(main.exerciseId);
    const es = current(main.exerciseId, main.minutes);
    if (ex && es) {
      const params = step(es.params, 'up', { ...ctx, initial: es.initial });
      const [now, was] = changedPart(es.params, params);
      exercises[ex.id] = { ...es, params };
      changes.push({ exerciseId: ex.id, dir: 'up', text: `${ex.name}: עולים ל-${now}`, reason: `היה ${was} · שני אימונים קלים ברצף` });
    }
  }

  const pain = log.pain.length
    ? { areas: log.pain, sessionsLeft: 2, askAgain: true }
    : { ...state.pain, sessionsLeft: Math.max(0, state.pain.sessionsLeft - 1) };

  const queue = [...state.queue];
  const done = queue.indexOf(log.templateId);
  queue.splice(done >= 0 ? done : 0, 1);
  const rot = PHASE_ROTATION[state.phase];
  let rotation = state.rotation;
  while (queue.length < 3) queue.push(rot[rotation++ % rot.length]);

  return { state: { ...state, exercises, pain, queue, rotation }, changes };
}

/** What the next session's target would be after this rating, for the live hint under the rating buttons. */
export function nextTimePreview(state: PlanState, profile: Profile, b: SessionBlock, rating: Rating): string {
  const ex = exerciseById(b.exerciseId);
  if (!ex) return '';
  const saved = state.exercises[ex.id];
  const current = saved && saved.params.kind === ex.kind ? saved.params : defaultParams(ex, profile, state.phase, b.minutes);
  const base = b.edited ? editedBase(b, current) : current;
  const es: ExerciseState = b.edited || !saved ? { params: base, initial: base, streak: null } : saved;
  const r = rate(es, rating, { phase: state.phase, bodyWeightKg: profile.bodyWeightKg, usualGrade: profile.usualGrade });
  return r.dir === 'same' ? 'בפעם הבאה: אותו יעד' : `בפעם הבאה: ${changedPart(es.params, r.state.params)[0]}`;
}
