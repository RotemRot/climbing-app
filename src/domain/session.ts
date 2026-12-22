import { defaultParams } from './defaults';
import { exerciseById, GOAL_NAMES } from './exercises';
import { shiftDown, shiftUp } from './grades';
import { alternativesFor, blockedAreas, isUsable, type AltOpts } from './swap';
import { PHASE_ROTATION, TEMPLATES } from './templates';
import type { Params, PlannedSession, PlanState, Profile, Readiness, SessionBlock, SessionLog, Template, TemplateBlock } from './types';

const HOUR = 3600_000;
const FINGER_GAP_MS = 48 * HOUR;

export function createInitialPlanState(_profile: Profile, now: number): PlanState {
  return {
    phase: 1, phaseStartedAt: now, rotation: 0, queue: [...PHASE_ROTATION[1]],
    exercises: {}, permanentSwaps: {}, removed: [],
    pain: { areas: [], sessionsLeft: 0, askAgain: false },
    lastDeloadAt: null, deloadUntil: null, suggestion: null, dismissedUntil: null,
  };
}

const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0);
/** Calendar days between two timestamps in local time. */
export const daysBetween = (from: number, to: number) => Math.round((startOfDay(to) - startOfDay(from)) / (24 * HOUR));

export function suggestReadiness(history: SessionLog[], _state: PlanState, now: number): { readiness: Readiness; reason?: string } {
  const last = history.at(-1);
  if (!last) return { readiness: 'ok' };
  if (daysBetween(last.endedAt, now) >= 7) return { readiness: 'tired', reason: 'עברו 7 ימים ויותר מהאימון האחרון' };
  if (last.rpe >= 9) return { readiness: 'tired', reason: 'האימון הקודם היה קשה מאוד' };
  return { readiness: 'ok' };
}

const OPTIONAL = new Set(['core', 'legs', 'push', 'accessory']);
const total = (bs: SessionBlock[]) => bs.reduce((n, b) => n + b.minutes, 0);
const isHigh = (b: SessionBlock) => exerciseById(b.exerciseId)?.fingerLoad === 'high';

interface Ctx { state: PlanState; profile: Profile; notes: string[] }

/** Base params for an exercise: saved progression, or profile defaults. */
export function prescribedFor(id: string, state: PlanState, profile: Profile, minutes: number): Params {
  const ex = exerciseById(id)!;
  const saved = state.exercises[id]?.params;
  return saved && saved.kind === ex.kind ? saved : defaultParams(ex, profile, state.phase, minutes);
}

function toBlock(slot: string, exId: string, minutes: number, ctx: Ctx): SessionBlock {
  return { slot, exerciseId: exId, minutes, prescribed: prescribedFor(exId, ctx.state, ctx.profile, minutes) };
}

/** Exercise for a template slot: permanent swap → preferred → first usable alternative. */
function resolve(tb: TemplateBlock, ctx: Ctx, opts: AltOpts): SessionBlock | null {
  const { state, profile } = ctx;
  const candidates = [state.permanentSwaps[tb.preferred], tb.preferred].filter(Boolean) as string[];
  const id = candidates.find((c) => isUsable(exerciseById(c), state.phase, state, profile, opts))
    ?? alternativesFor(tb.goal, state.phase, state, profile, opts)[0]?.id;
  if (!id) return null;
  return toBlock(tb.slot, id, tb.minutes, ctx);
}

/** A high-finger block becomes a low one with the same goal; a main block with none becomes volume (spec 8.3, 8.5.1). */
function lighten(b: SessionBlock, ctx: Ctx, goalFallback = true): SessionBlock | null {
  const ex = exerciseById(b.exerciseId)!;
  const opts: AltOpts = { maxFingerLoad: 'low' };
  const same = alternativesFor(ex.goal, ctx.state.phase, ctx.state, ctx.profile, opts)[0];
  if (same) return toBlock(b.slot, same.id, b.minutes, ctx);
  if (goalFallback && b.slot === 'main') {
    const vol = alternativesFor('volume_technique', ctx.state.phase, ctx.state, ctx.profile, opts)[0];
    if (vol) return toBlock(b.slot, vol.id, b.minutes, ctx);
  }
  ctx.notes.push(`אין חלופה קלה ל-${ex.name} — הבלוק הוסר`);
  return null;
}

function blocksOf(t: Template, ctx: Ctx): SessionBlock[] {
  const out: SessionBlock[] = [];
  for (const tb of t.blocks) {
    const b = resolve(tb, ctx, { ignoreFingerPain: true });
    if (b) out.push(b);
    else ctx.notes.push(`אין תרגיל זמין ל-${GOAL_NAMES[tb.goal]} — הבלוק הוסר`);
  }
  return out;
}

const scale = (p: Params, f: number): Params => {
  const r = (n: number) => Math.max(1, Math.round(n * f));
  switch (p.kind) {
    case 'problems': return { ...p, count: r(p.count) };
    case 'hang': return { ...p, reps: r(p.reps) };
    case 'strength': return { ...p, sets: r(p.sets) };
    case 'timed': return { ...p, minutes: r(p.minutes) };
  }
};
const band = ([gradeLow, gradeHigh]: [number, number]) => ({ gradeLow, gradeHigh });
const tired = (p: Params): Params => {
  const s = scale(p, 0.8);
  return s.kind === 'problems' ? { ...s, ...band(shiftDown(s.gradeLow, s.gradeHigh)) } : s;
};

/**
 * An exercise's prescription for today, for blocks swapped or added mid-session: deload and tired
 * scale it as buildNextSession does. Timed targets are left alone: the slot's minutes already are today's.
 */
export function prescribedToday(id: string, state: PlanState, profile: Profile, minutes: number, readiness: Readiness, now: number): Params {
  let p = prescribedFor(id, state, profile, minutes);
  if (p.kind === 'timed') return p;
  if (state.deloadUntil !== null && now < state.deloadUntil) p = scale(p, 0.6);
  return readiness === 'tired' ? tired(p) : p;
}
const scaleBlock = (b: SessionBlock, f: number): SessionBlock => ({ ...b, minutes: Math.max(1, Math.round(b.minutes * f)), prescribed: scale(b.prescribed, f) });

function templateFor(id: string, ctx: Ctx, history: SessionLog[], now: number): { template: Template; name: string } {
  const t = TEMPLATES[id as keyof typeof TEMPLATES] ?? TEMPLATES[PHASE_ROTATION[ctx.state.phase][0]];
  if (t.id !== 'P2B') return { template: t, name: t.name };
  const peThisWeek = history.some(
    (s) => now - s.endedAt < 7 * 24 * HOUR && s.blocks.some((b) => b.slot === 'main' && !b.skipped && exerciseById(b.exerciseId)?.goal === 'power_endurance'),
  );
  return peThisWeek ? { template: t, name: t.name } : { template: { ...TEMPLATES.P3A, id: 'P2B', phase: 2 }, name: '4x4' };
}

/** Fresh, without a bonus block: one more rep per strength set, two more problems on the main climb. Fingers, core and 4x4 stay as they are. */
const moreReps = (b: SessionBlock): SessionBlock => {
  const p = b.prescribed;
  const { goal } = exerciseById(b.exerciseId)!;
  if (p.kind === 'strength' && goal !== 'finger_strength' && goal !== 'core') return { ...b, prescribed: { ...p, reps: p.reps + 1 } };
  if (p.kind === 'problems' && b.slot === 'main' && !p.rounds) return { ...b, prescribed: { ...p, count: p.count + 2 } };
  return b;
};

/**
 * Builds the next session. Precedence: pain > deload > readiness > progression.
 * Pain, deload and readiness change only this copy, never `state`.
 * When fresh, `extra` picks a bonus block or more reps; with no room for the block it is more reps.
 */
export function buildNextSession(state: PlanState, profile: Profile, history: SessionLog[], readiness: Readiness, now: number, extra: 'bonus' | 'reps' = 'bonus'): PlannedSession {
  const ctx: Ctx = { state, profile, notes: [] };
  const lastHigh = [...history].reverse().find((s) => s.blocks.some((b) => !b.skipped && isHigh(b)));
  const fingerGap = lastHigh !== undefined && now - lastHigh.endedAt < FINGER_GAP_MS;

  // Finger gap: prefer the next queued template without heavy finger work.
  const options = state.queue.map((id) => templateFor(id, ctx, history, now));
  if (options.length === 0) options.push(templateFor(PHASE_ROTATION[state.phase][0], ctx, history, now));
  let pick = options[0];
  let blocks = blocksOf(pick.template, ctx);
  if (fingerGap && blocks.some(isHigh)) {
    for (const o of options.slice(1)) {
      const probe: Ctx = { ...ctx, notes: [] };
      const bs = blocksOf(o.template, probe);
      if (!bs.some(isHigh)) {
        pick = o; blocks = bs; ctx.notes = probe.notes;
        break;
      }
    }
  }

  const deload = state.deloadUntil !== null && now < state.deloadUntil;
  const lowerFingers = fingerGap || readiness === 'tired' || blockedAreas(state, profile).includes('fingers');
  if (lowerFingers) blocks = blocks.flatMap((b) => (isHigh(b) ? lighten(b, ctx) ?? [] : [b]));

  if (deload) {
    blocks = blocks.flatMap((b) => {
      if (exerciseById(b.exerciseId)!.goal !== 'limit_power') return [b];
      const vol = alternativesFor('volume_technique', state.phase, state, profile)[0];
      return vol ? [toBlock(b.slot, vol.id, b.minutes, ctx)] : [];
    }).map((b) => scaleBlock(b, 0.6));
  }

  if (readiness === 'tired') {
    blocks = blocks.map((b) => ({ ...scaleBlock(b, 0.8), prescribed: tired(b.prescribed) }));
    // shorter session: drop the strength add-ons from the end until it fits
    for (let i = blocks.length - 1; i >= 0 && total(blocks) > 65; i--) {
      if (OPTIONAL.has(blocks[i].slot)) blocks = blocks.toSpliced(i, 1);
    }
  }

  if (readiness === 'fresh' && !deload && blockedAreas(state, profile).length === 0) {
    const main = blocks.find((b) => b.slot === 'main');
    // the bonus takes what is left up to the session maximum: 15 minutes, or at least 10
    const room = Math.min(15, profile.sessionMinutes[1] - total(blocks));
    if (extra === 'bonus' && main && room >= 10) {
      const p = main.prescribed;
      const prescribed: Params = p.kind === 'problems' ? { ...p, count: 2, ...band(shiftUp(p.gradeLow, p.gradeHigh)) } : p.kind === 'timed' ? { kind: 'timed', minutes: room } : p;
      blocks.push({ slot: 'bonus', exerciseId: main.exerciseId, minutes: room, prescribed, bonus: true });
    } else blocks = blocks.map(moreReps);
  }

  return {
    templateId: pick.template.id,
    name: pick.name,
    readiness,
    blocks,
    minutes: total(blocks),
    notes: ctx.notes,
  };
}
